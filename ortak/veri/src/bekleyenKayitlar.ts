import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { bolumuOku } from './bolumOkuma'
import { cakismalariBul } from './cakismaBulma'
import { kayitAdiUret, kayitBicimHatasi, kayitMetni, yeniRastgeleEk, type Kayit } from './kayitDosyasi'
import { kayitYaz, type KayitYazmaAyarlari } from './kayitYazma'
import { semaDenetimi, type GuncellemeGerekiyor } from './semaSurumu'

// F1-21: Bekleyen kayıtlar (TASARIM.md "Senkronizasyon": ağ koparsa değişiklikler C:\ARGE_Takip\bekleyen\ klasöründe
// tutulur; bağlantı gelince aynı çakışma kontrolüyle kaydedilir).
// - Ağa yazma bir dosya sistemi hatasıyla (kodu olan hata: ör. EIO, ENOENT, EACCES, ETIMEDOUT) başarısız olursa kayıt
//   yerel bekleyen\ klasörüne, hedef klasörüyle birlikte bir dosya olarak yazılır. Biçimi geçersiz kayıt bekletilmez,
//   hata verir.
// - Bağlantı gelince bekleyenler eklenme sırasıyla ağa yazılır: her biri yeni bir adla (kayitYaz), kendi dayanağıyla;
//   dayanağı daha önce bekletilmiş bir kayıtsa o kaydın ağdaki yeni adı kullanılır. Bölüm programdan yeni şemalıysa
//   (F1-13) yazılmaz, bekler. Yazdıktan sonra bölümde çakışma olup olmadığına bakılır ve sonuçta bildirilir (çakışmanın
//   çözümü F1-06–F1-09 kurallarıyla programın işidir). Ağa yazılan kayıt yerelden silinir.
// - Ağa yazıldıktan sonra yerel dosya silinemeden program kapanırsa, aynı kayıt ağda zaten var olduğu için ikinci kez
//   yazılmaz (içerik aynıysa var olan ad kullanılır).
// - Bozuk bekleyen dosyası (okunamayan ya da biçimi geçersiz) gönderilmez ve otomatik silinmez; ayrı listede döner.

export interface BekleyenKayit {
  dosya: string // bekleyen\ içindeki dosya adı (sıra adın başındadır)
  hedef: string // kayıt klasörünün ortak kökten göreli yolu, "/" ile (ör. projeler/P-0001)
  ad: string // bekletilen kaydın adı: ağa yazılamadan önce verilen ad; sonraki kayıtlar bunu dayanak olarak kullanabilir
  kayit: Kayit
  eklendi: string // ISO 8601
}

export type KayitYazmaSonucu =
  | { durum: 'yazıldı'; ad: string } // ağa yazıldı
  | { durum: 'bekliyor'; ad: string; hata: string } // ağa yazılamadı, bekleyen\ klasörüne yazıldı (hata: yalnızca kod)

export interface BekleyenAyarlari extends KayitYazmaAyarlari {
  programSemasi?: number // testte değiştirilebilir (varsayılan VERI_SEMA_SURUMU)
  tarih?: Date // eklenme tarihi (testte)
}

const hataKodu = (e: unknown): string | undefined => (e as NodeJS.ErrnoException).code

function hedefParcalari(hedef: string): string[] {
  const parcalar = hedef.split('/')
  if (parcalar.length === 0 || parcalar.some((p) => p === '' || p === '.' || p === '..' || /[\\:]/.test(p))) throw new Error(`Geçersiz hedef: "${hedef}"`)
  return parcalar
}

let sayac = 0
function bekleyenDosyaAdi(tarih: Date): string {
  sayac = (sayac + 1) % 10000
  return `bekleyen_${String(tarih.getTime()).padStart(15, '0')}_${String(sayac).padStart(4, '0')}_${yeniRastgeleEk()}.json`
}

// Kaydı ağa yazar; ağa yazma bir dosya sistemi hatasıyla başarısız olursa bekleyen\ klasörüne yazar. bekleyen\ klasörüne
// de yazılamazsa hata fırlatılır (kayıt hiçbir yerde saklanamadı).
export async function kayitYazVeyaBeklet(kok: string, hedef: string, kayit: Kayit, bekleyenKlasoru: string, ayar: BekleyenAyarlari = {}): Promise<KayitYazmaSonucu> {
  const parcalar = hedefParcalari(hedef)
  kayitMetni(kayit) // biçim geçersizse burada hata verir; bekletilmez
  try {
    return { durum: 'yazıldı', ad: await kayitYaz(join(kok, ...parcalar), kayit, ayar) }
  } catch (e) {
    const kod = hataKodu(e)
    if (kod === undefined) throw e
    const ad = kayitAdiUret(kayit.bolum, kayit.n)
    const tarih = ayar.tarih ?? new Date()
    const icerik = { hedef, ad, kayit, eklendi: tarih.toISOString() }
    await mkdir(bekleyenKlasoru, { recursive: true })
    await writeFile(join(bekleyenKlasoru, bekleyenDosyaAdi(tarih)), JSON.stringify(icerik), { encoding: 'utf8', flag: 'wx' })
    return { durum: 'bekliyor', ad, hata: kod }
  }
}

function bekleyenGecerliMi(v: unknown): v is Omit<BekleyenKayit, 'dosya'> {
  if (typeof v !== 'object' || v === null) return false
  const b = v as Record<string, unknown>
  if (typeof b.hedef !== 'string' || typeof b.ad !== 'string' || typeof b.eklendi !== 'string') return false
  try {
    hedefParcalari(b.hedef)
  } catch {
    return false
  }
  return kayitBicimHatasi(b.kayit) === null
}

// Bekleyen kayıtları eklenme sırasıyla listeler. Klasör yoksa liste boştur.
export async function bekleyenleriListele(bekleyenKlasoru: string): Promise<{ bekleyenler: BekleyenKayit[]; bozuklar: string[] }> {
  let adlar: string[]
  try {
    adlar = await readdir(bekleyenKlasoru)
  } catch (e) {
    if (hataKodu(e) === 'ENOENT') return { bekleyenler: [], bozuklar: [] }
    throw e
  }
  const bekleyenler: BekleyenKayit[] = []
  const bozuklar: string[] = []
  for (const dosya of adlar.filter((a) => /^bekleyen_.*\.json$/.test(a)).sort()) {
    try {
      const v: unknown = JSON.parse(await readFile(join(bekleyenKlasoru, dosya), 'utf8'))
      if (bekleyenGecerliMi(v)) bekleyenler.push({ dosya, hedef: v.hedef, ad: v.ad, kayit: v.kayit, eklendi: v.eklendi })
      else bozuklar.push(dosya)
    } catch {
      bozuklar.push(dosya)
    }
  }
  return { bekleyenler, bozuklar }
}

export interface GonderilenKayit {
  bekleyenAd: string
  agAdi: string // ağdaki adı
  hedef: string
  cakismaVar: boolean | null // yazdıktan sonra bölümde birleştirilmemiş dal ucu var (okunamadıysa null)
  zatenVardi: boolean // aynı kayıt ağda zaten vardı (önceki gönderimde yazılıp yerelden silinememiş)
  yereldenSilindi: boolean // bekleyen dosyası silinemediyse false (sonraki gönderimde ikinci kez yazılmaz)
}

export interface GonderimSonucu {
  gonderilenler: GonderilenKayit[]
  bekleyenler: { bekleyenAd: string; hedef: string; neden: string }[] // hâlâ bekleyenler (neden: hata kodu ya da açıklama)
  guncellemeGerekiyor: GuncellemeGerekiyor[] // F1-13: bölüm programdan yeni şemalı olduğu için bekleyenler
  bozuklar: string[] // bozuk bekleyen dosyaları (gönderilmedi, silinmedi)
}

// Bekleyen kayıtları ağa gönderir. Bir ağ hatası olursa (bağlantı yine yok) gönderim orada durur; kalanlar bekler.
export async function bekleyenleriGonder(kok: string, bekleyenKlasoru: string, ayar: BekleyenAyarlari = {}): Promise<GonderimSonucu> {
  const { bekleyenler, bozuklar } = await bekleyenleriListele(bekleyenKlasoru)
  const sonuc: GonderimSonucu = { gonderilenler: [], bekleyenler: [], guncellemeGerekiyor: [], bozuklar }
  const agAdlari = new Map<string, string>() // bekleyen ad → ağdaki ad
  const kalanAdlar = new Set(bekleyenler.map((b) => b.ad))
  let durdu: string | null = null
  for (const b of bekleyenler) {
    if (durdu !== null) {
      sonuc.bekleyenler.push({ bekleyenAd: b.ad, hedef: b.hedef, neden: durdu })
      continue
    }
    const dayanak = b.kayit.dayanak.map((d) => agAdlari.get(d) ?? d)
    if (dayanak.some((d) => kalanAdlar.has(d) && d !== b.ad)) {
      sonuc.bekleyenler.push({ bekleyenAd: b.ad, hedef: b.hedef, neden: 'dayanağı hâlâ bekliyor' })
      continue
    }
    const kayit: Kayit = { ...b.kayit, dayanak }
    const klasor = join(kok, ...hedefParcalari(b.hedef))
    let agAdi: string
    let zatenVardi: boolean
    try {
      const s = await bolumuOku(klasor, kayit.bolum)
      const guncelleme = semaDenetimi(s, ayar.programSemasi)
      if (guncelleme !== null) {
        sonuc.guncellemeGerekiyor.push(guncelleme)
        sonuc.bekleyenler.push({ bekleyenAd: b.ad, hedef: b.hedef, neden: 'güncelleme gerekiyor' })
        continue
      }
      const varOlan = [...s.kayitlar.values()].find((o) => isDeepStrictEqual(o.kayit, kayit))
      agAdi = varOlan?.ad ?? (await kayitYaz(klasor, kayit, ayar))
      zatenVardi = varOlan !== undefined
    } catch (e) {
      const kod = hataKodu(e)
      if (kod === undefined) throw e
      durdu = kod
      sonuc.bekleyenler.push({ bekleyenAd: b.ad, hedef: b.hedef, neden: kod })
      continue
    }
    // Ağa yazıldı: bundan sonraki adımlar gönderimi geri almaz.
    agAdlari.set(b.ad, agAdi)
    kalanAdlar.delete(b.ad)
    let yereldenSilindi = true
    try {
      await rm(join(bekleyenKlasoru, b.dosya), { force: true })
    } catch {
      yereldenSilindi = false // sonraki gönderimde ağda aynı kayıt bulunur, ikinci kez yazılmaz
    }
    let cakismaVar: boolean | null = null
    try {
      cakismaVar = cakismalariBul(await bolumuOku(klasor, kayit.bolum)).dalUclari.length > 0
    } catch {
      // bilinmiyor: sonraki okumada görülür
    }
    sonuc.gonderilenler.push({ bekleyenAd: b.ad, agAdi, hedef: b.hedef, cakismaVar, zatenVardi, yereldenSilindi })
  }
  return sonuc
}
