import { BAKIM_MODU, bakimDurumu, type BakimModu } from './bakimModu'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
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
//   hata verir. Bekleyen dosyalarının içeriği JSON, uzantısı .dat'tır (teknik sabit; 1. ret, D1).
// - Bağlantı gelince bekleyenler eklenme sırasıyla ağa yazılır: her biri yeni bir adla (kayitYaz), kendi dayanağıyla.
//   Bölüm programdan yeni şemalıysa (F1-13) yazılmaz, bekler. Yazdıktan sonra bölümde çakışma olup olmadığına bakılır
//   ve sonuçta bildirilir (çakışmanın çözümü F1-06–F1-09 kurallarıyla programın işidir). Ağa yazılan kayıt yerelden
//   silinir.
// - Ağa hiçbir geçerli bekleyen kaydın eski adına dayanarak kayıt yazılmaz (1. ret, D4). Ağa geçen her bekleyen kaydın eski adı ile
//   ağdaki adı, bekleyen\ klasöründe kalıcı bir eşleşme dosyasına yazılır; bu yüzden eşleşme gönderimler arasında ve
//   program yeniden açıldığında da korunur. Dayanağı ağa geçmiş bir bekleyen adı olan kayıt, ağdaki adla yazılır;
//   dayanağı hâlâ bekleyen kayıt (gönderimde de, kayitYazVeyaBeklet'te de) beklemeye devam eder.
// - Bir kaydın hatası ötekileri durdurmaz (1. ret, D11): hatalı kayıt nedeniyle birlikte bekler. Aynı hedef klasöre
//   (projeye) giden sonraki kayıtlar o gönderimde denenmez, bekler; başka hedeflerin kayıtları gönderilir.
// - Ağa yazıldıktan sonra yerel dosya silinemeden program kapanırsa, aynı kayıt ağda zaten var olduğu için ikinci kez
//   yazılmaz (içerik aynıysa var olan ad kullanılır).
// - Aynı programda gönderimler sırayla çalışır; aynı anda iki gönderim aynı kaydı iki kez yazmaz.
// - Bozuk bekleyen dosyası (okunamayan ya da biçimi geçersiz) gönderilmez ve otomatik silinmez; ayrı listede döner.
//   Bozuk bir bekleyen dosyaya dayanan sonraki kayıt eski adla ağa yazılır ve çakışma olarak bildirilir; eşleşme dosyası
//   yerel diske yazılamazsa gönderim hata verip durur (ikisi de KARARLAR 21.12.2026 10:38 ile kabul edildi).

export interface BekleyenKayit {
  dosya: string // bekleyen\ içindeki dosya adı (sıra adın başındadır)
  hedef: string // kayıt klasörünün ortak kökten göreli yolu, "/" ile (ör. projeler/P-0001)
  ad: string // bekletilen kaydın adı: ağa yazılamadan önce verilen ad; sonraki kayıtlar bunu dayanak olarak kullanabilir
  kayit: Kayit
  eklendi: string // ISO 8601
}

// Ağa geçmiş bir bekleyen kaydın eski adı → ağdaki adı.
export interface BekleyenEslesmesi {
  hedef: string
  bekleyenAd: string
  agAdi: string
}

export type KayitYazmaSonucu =
  | { durum: 'yazıldı'; ad: string } // ağa yazıldı
  | { durum: 'bekliyor'; ad: string; hata: string } // ağa yazılmadı, bekleyen\ klasörüne yazıldı (hata: kod ya da DAYANAK_BEKLIYOR)
  | BakimModu // F1-22: bakım açık (bakimKoku verildiyse); ne ağa ne bekleyen\ klasörüne yazıldı

export interface BekleyenAyarlari extends KayitYazmaAyarlari {
  programSemasi?: number // testte değiştirilebilir (varsayılan VERI_SEMA_SURUMU)
  tarih?: Date // eklenme tarihi (testte)
}

const BEKLEYEN_KALIBI = /^bekleyen_.*\.dat$/
const ESLESME_ONEKI = 'eslesme_'
const hataKodu = (e: unknown): string | undefined => (e as NodeJS.ErrnoException).code
const anahtar = (hedef: string, ad: string): string => `${hedef}|${ad}`
// bekleyenEslesmeleri haritasının anahtarı (hedef ve bekleyen kaydın eski adı).
export const bekleyenEslesmeAnahtari = anahtar

function hedefParcalari(hedef: string): string[] {
  const parcalar = hedef.split('/')
  if (parcalar.length === 0 || parcalar.some((p) => p === '' || p === '.' || p === '..' || /[\\:]/.test(p))) throw new Error(`Geçersiz hedef: "${hedef}"`)
  return parcalar
}

let sayac = 0
function bekleyenDosyaAdi(tarih: Date): string {
  sayac = (sayac + 1) % 10000
  return `bekleyen_${String(tarih.getTime()).padStart(15, '0')}_${String(sayac).padStart(4, '0')}_${yeniRastgeleEk()}.dat`
}

async function klasorAdlari(klasor: string): Promise<string[]> {
  try {
    return await readdir(klasor)
  } catch (e) {
    if (hataKodu(e) === 'ENOENT') return []
    throw e
  }
}

// Kalıcı eşleşmeleri okur (hedef|bekleyen ad → ağdaki ad). Bozuk eşleşme dosyası atlanır.
export async function bekleyenEslesmeleri(bekleyenKlasoru: string): Promise<Map<string, string>> {
  const harita = new Map<string, string>()
  for (const dosya of (await klasorAdlari(bekleyenKlasoru)).filter((a) => a.startsWith(ESLESME_ONEKI) && a.endsWith('.dat'))) {
    try {
      const v = JSON.parse(await readFile(join(bekleyenKlasoru, dosya), 'utf8')) as Partial<BekleyenEslesmesi>
      if (typeof v.hedef === 'string' && typeof v.bekleyenAd === 'string' && typeof v.agAdi === 'string') harita.set(anahtar(v.hedef, v.bekleyenAd), v.agAdi)
    } catch {
      // bozuk eşleşme dosyası: atlanır
    }
  }
  return harita
}

async function eslesmeYaz(bekleyenKlasoru: string, e: BekleyenEslesmesi): Promise<void> {
  const dosya = `${ESLESME_ONEKI}${yeniRastgeleEk()}_${e.bekleyenAd}`
  await writeFile(join(bekleyenKlasoru, dosya), JSON.stringify(e), { encoding: 'utf8', flag: 'wx' })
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
  const bekleyenler: BekleyenKayit[] = []
  const bozuklar: string[] = []
  for (const dosya of (await klasorAdlari(bekleyenKlasoru)).filter((a) => BEKLEYEN_KALIBI.test(a)).sort()) {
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

async function bekleyeneYaz(bekleyenKlasoru: string, hedef: string, kayit: Kayit, ayar: BekleyenAyarlari): Promise<string> {
  const ad = kayitAdiUret(kayit.bolum, kayit.n)
  const tarih = ayar.tarih ?? new Date()
  await mkdir(bekleyenKlasoru, { recursive: true })
  await writeFile(join(bekleyenKlasoru, bekleyenDosyaAdi(tarih)), JSON.stringify({ hedef, ad, kayit, eklendi: tarih.toISOString() }), { encoding: 'utf8', flag: 'wx' })
  return ad
}

// Dayanakları kalıcı eşleşmeye göre ağdaki adlara çevirir; hâlâ bekleyen bir ada dayanıyorsa bekliyor: true.
function dayanakCevir(hedef: string, dayanak: string[], eslesmeler: Map<string, string>, bekleyenAdlar: Set<string>): { dayanak: string[]; bekliyor: boolean } {
  const cevrilmis = dayanak.map((d) => eslesmeler.get(anahtar(hedef, d)) ?? d)
  return { dayanak: cevrilmis, bekliyor: cevrilmis.some((d) => bekleyenAdlar.has(anahtar(hedef, d))) }
}

// Kaydı ağa yazar; ağa yazma bir dosya sistemi hatasıyla başarısız olursa bekleyen\ klasörüne yazar. Dayanağı ağa
// geçmiş bir bekleyen kaydın eski adıysa ağdaki adla yazılır; dayanağı hâlâ bekliyorsa kayıt ağa yazılmaz, bekler.
// bekleyen\ klasörüne de yazılamazsa hata fırlatılır (kayıt hiçbir yerde saklanamadı).
export async function kayitYazVeyaBeklet(kok: string, hedef: string, kayit: Kayit, bekleyenKlasoru: string, ayar: BekleyenAyarlari = {}): Promise<KayitYazmaSonucu> {
  const parcalar = hedefParcalari(hedef)
  kayitMetni(kayit) // biçim geçersizse burada hata verir; bekletilmez
  // F1-22: Bakım açıksa hiçbir yere yazılmaz. Bakım durumu bilinmiyorsa (bakım kaydı bir dosya ya da ağ hatası yüzünden
  // okunamadı) ağa yazılmaz, kayıt bekletilir (hata: bakım kaydını okurken alınan kod).
  let bakimBilinmiyor: string | null = null
  if (ayar.bakimKoku !== undefined) {
    const d = await bakimDurumu(ayar.bakimKoku)
    if (d.durum === 'açık') return BAKIM_MODU
    if (d.durum === 'bilinmiyor') bakimBilinmiyor = d.hata
  }
  // Önce bekleyen listesi, sonra eşleşmeler okunur (KARARLAR 21.12.2026 10:38). Gönderim bir kaydı ağa yazınca önce
  // eşleşmesini yazar, sonra bekleyen dosyasını siler. Bu sırayla okununca gönderim aradaki herhangi bir anda olursa da
  // eski ad ya bekleyen listesinde ya da eşleşmelerde görülür; kayıt ağda bulunmayan bir ada dayanarak yazılmaz.
  const bekleyenAdlar = new Set((await bekleyenleriListele(bekleyenKlasoru)).bekleyenler.map((b) => anahtar(b.hedef, b.ad)))
  const eslesmeler = await bekleyenEslesmeleri(bekleyenKlasoru)
  const c = dayanakCevir(hedef, kayit.dayanak, eslesmeler, bekleyenAdlar)
  const yazilacak: Kayit = { ...kayit, dayanak: c.dayanak }
  if (c.bekliyor) return { durum: 'bekliyor', ad: await bekleyeneYaz(bekleyenKlasoru, hedef, yazilacak, ayar), hata: 'DAYANAK_BEKLIYOR' }
  if (bakimBilinmiyor !== null) return { durum: 'bekliyor', ad: await bekleyeneYaz(bekleyenKlasoru, hedef, yazilacak, ayar), hata: bakimBilinmiyor }
  try {
    return { durum: 'yazıldı', ad: await kayitYaz(join(kok, ...parcalar), yazilacak, ayar) }
  } catch (e) {
    const kod = hataKodu(e)
    if (kod === undefined) throw e
    return { durum: 'bekliyor', ad: await bekleyeneYaz(bekleyenKlasoru, hedef, yazilacak, ayar), hata: kod }
  }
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
  bakimModu?: true // F1-22: bakım açık (bakimKoku verildiyse); hiçbir kayıt gönderilmedi
  bakimBilinmiyor?: string // F1-22: bakım kaydı okunamadı (hata kodu); hiçbir kayıt gönderilmedi
}

const gonderimZinciri = new Map<string, Promise<unknown>>()

// Bekleyen kayıtları ağa gönderir. Aynı programda aynı bekleyen\ klasörünün gönderimleri sırayla çalışır.
export function bekleyenleriGonder(kok: string, bekleyenKlasoru: string, ayar: BekleyenAyarlari = {}): Promise<GonderimSonucu> {
  const k = resolve(bekleyenKlasoru)
  const onceki = gonderimZinciri.get(k) ?? Promise.resolve()
  const bu = onceki.then(
    () => gonder(kok, bekleyenKlasoru, ayar),
    () => gonder(kok, bekleyenKlasoru, ayar)
  )
  const kuyrukta = bu.then(
    () => undefined,
    () => undefined
  )
  gonderimZinciri.set(k, kuyrukta)
  void kuyrukta.then(() => {
    if (gonderimZinciri.get(k) === kuyrukta) gonderimZinciri.delete(k)
  })
  return bu
}

async function gonder(kok: string, bekleyenKlasoru: string, ayar: BekleyenAyarlari): Promise<GonderimSonucu> {
  const { bekleyenler, bozuklar } = await bekleyenleriListele(bekleyenKlasoru)
  const eslesmeler = await bekleyenEslesmeleri(bekleyenKlasoru)
  const sonuc: GonderimSonucu = { gonderilenler: [], bekleyenler: [], guncellemeGerekiyor: [], bozuklar }
  // F1-22: Bakım açıksa ya da durumu bilinmiyorsa (bakım kaydı okunamadı) hiçbir kayıt gönderilmez, hepsi bekler.
  if (ayar.bakimKoku !== undefined) {
    const d = await bakimDurumu(ayar.bakimKoku)
    if (d.durum === 'açık') {
      for (const b of bekleyenler) sonuc.bekleyenler.push({ bekleyenAd: b.ad, hedef: b.hedef, neden: 'bakım modu' })
      return { ...sonuc, bakimModu: true }
    }
    if (d.durum === 'bilinmiyor') {
      for (const b of bekleyenler) sonuc.bekleyenler.push({ bekleyenAd: b.ad, hedef: b.hedef, neden: `bakım durumu bilinmiyor: ${d.hata}` })
      return { ...sonuc, bakimBilinmiyor: d.hata }
    }
  }
  const kalanAdlar = new Set(bekleyenler.map((b) => anahtar(b.hedef, b.ad)))
  const hataliHedefler = new Map<string, string>() // bu gönderimde ağ hatası alınan hedef → hata kodu
  for (const b of bekleyenler) {
    const hedefHatasi = hataliHedefler.get(b.hedef)
    if (hedefHatasi !== undefined) {
      sonuc.bekleyenler.push({ bekleyenAd: b.ad, hedef: b.hedef, neden: hedefHatasi })
      continue
    }
    const kalanlarBaskasi = new Set([...kalanAdlar].filter((a) => a !== anahtar(b.hedef, b.ad)))
    const c = dayanakCevir(b.hedef, b.kayit.dayanak, eslesmeler, kalanlarBaskasi)
    if (c.bekliyor) {
      sonuc.bekleyenler.push({ bekleyenAd: b.ad, hedef: b.hedef, neden: 'dayanağı hâlâ bekliyor' })
      continue
    }
    const kayit: Kayit = { ...b.kayit, dayanak: c.dayanak }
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
      hataliHedefler.set(b.hedef, kod) // bu projenin sonraki kayıtları bekler; öteki projeler gönderilir
      sonuc.bekleyenler.push({ bekleyenAd: b.ad, hedef: b.hedef, neden: kod })
      continue
    }
    // Ağa yazıldı. Önce kalıcı eşleşme yazılır, sonra bekleyen dosyası silinir: arada kapanırsa sonraki gönderim aynı
    // kaydı ağda bulur (zatenVardi) ve eşleşmeyi yeniden yazar.
    eslesmeler.set(anahtar(b.hedef, b.ad), agAdi)
    kalanAdlar.delete(anahtar(b.hedef, b.ad))
    await eslesmeYaz(bekleyenKlasoru, { hedef: b.hedef, bekleyenAd: b.ad, agAdi })
    let yereldenSilindi = true
    try {
      await rm(join(bekleyenKlasoru, b.dosya), { force: true })
    } catch {
      yereldenSilindi = false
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
