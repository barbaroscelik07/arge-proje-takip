import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { bolumuOku, type BolumOkumaSonucu } from './bolumOkuma'
import { kayitAdiCoz, kayitIceriginiCoz, kayitMetni, type Kayit } from './kayitDosyasi'

// F1-20: Yerel kopya ve değişiklik bulma (TASARIM.md "Faz 0 sonrası kararlar" 4 ve 7). Ağdan okunan kayıt dosyaları
// yerel bir klasörde saklanır. Sonraki okumada ağ klasörünün listesi alınır ve yalnızca adı yerelde olmayan (yeni)
// dosyalar ağdan okunur; değişme tarihine bakılmaz. Kayıt dosyaları yazıldıktan sonra hiç değişmediği ve adı
// değişmediği için (kilitsiz kayıt yöntemi) adı bilinen bir dosyayı yeniden okumaya gerek yoktur.
// - Yerel kopya bozuksa (dosya okunamıyor ya da geçerli bir kayıt değil) o dosya ağdan yeniden okunur; eksikse (yerelde
//   yok) ağdan okunur. Yerel klasör hiç yoksa bütün dosyalar ağdan okunur. Dosyalar birbirinden bağımsız ve
//   değişmez olduğu için bozuk ya da eksik dosyayı ağdan okumak, o dosyayı baştan okumakla aynı sonucu verir.
// - Ağ listesinde artık olmayan (ör. ağda temizlikle silinmiş) dosyaların yerel kopyası silinir; yerel kopya ağın
//   aynası kalır. Yerel kopya yalnızca hız içindir; asıl veri ağdaki dosyalardır. Ağdaki hiçbir dosyaya yazılmaz.
// - Ağdan okunamayan yeni bir dosya yerele yazılmaz; okuma sonucunda bozuk sayılır (F1-16) ve sonraki okumada yeniden
//   denenir.
// F1-20a (DEN-76):
// - Aynı program içinde aynı yerel klasörün eşitlemeleri ve okumaları sırayla yapılır (aynı bölümün okumaları da
//   dolayısıyla sırayla). Aynı anda çalışan iki okuma, birinin yarım yazdığı ya da sildiği bir yerel dosyayı görüp bir
//   kaydı eksik gösteremez.
// - Yerel kopya diske yazılamazsa (ör. disk dolu) bolumuYereldenOku hata vermez: bölüm doğrudan ağdan okunur.

export interface EsitlemeSonucu {
  agdanOkunanlar: string[] // bu eşitlemede ağdan okunan dosyalar (yeni, eksik ya da yerelde bozuk olanlar)
  yereldeBozuklar: string[] // yerel kopyası bozuk bulunup ağdan yeniden okunanlar
  silinenler: string[] // ağda artık olmadığı için yerel kopyası silinenler
  agdanOkunamayanlar: string[] // ağda listelenip okunamayanlar (yerele yazılmadı)
}

export interface EsitlemeAyarlari {
  bolum?: string // yalnızca bu bölümün dosyaları (verilmezse klasördeki bütün kayıt dosyaları)
  yeniYazilanlar?: Set<string> // F2-48: programın ağa yazdığı ama ağ listesinde henüz görünmeyen dosyalar; yereli silinmez, listede görününce kümeden çıkar
}

const kayitAdiMi = (ad: string, bolum?: string): boolean => {
  const c = kayitAdiCoz(ad)
  return c !== null && (bolum === undefined || c.bolum === bolum)
}

async function yerelGecerliMi(yol: string, ad: string): Promise<boolean> {
  try {
    return kayitIceriginiCoz(ad, await readFile(yol, 'utf8')) !== null
  } catch {
    return false
  }
}

// Yerel klasörde (yerel diskte) bir dosya işlemi başarısız oldu. kod: dosya sistemi hata kodu (ör. ENOSPC).
export class YerelKopyaHatasi extends Error {
  constructor(readonly kod: string) {
    super(`Yerel kopya yazılamadı: ${kod}`)
  }
}

const kuyruklar = new Map<string, Promise<unknown>>()

// Aynı yerel klasörün işlerini sıraya koyar.
function sirayla<T>(yerelKlasor: string, is: () => Promise<T>): Promise<T> {
  const anahtar = resolve(yerelKlasor)
  const onceki = kuyruklar.get(anahtar) ?? Promise.resolve()
  const bu = onceki.then(is, is)
  const kuyrukta = bu.then(
    () => undefined,
    () => undefined
  )
  kuyruklar.set(anahtar, kuyrukta)
  void kuyrukta.then(() => {
    if (kuyruklar.get(anahtar) === kuyrukta) kuyruklar.delete(anahtar)
  })
  return bu
}

async function yerelde<T>(is: () => Promise<T>): Promise<T> {
  try {
    return await is()
  } catch (e) {
    const kod = (e as NodeJS.ErrnoException).code
    if (kod === undefined) throw e
    throw new YerelKopyaHatasi(kod)
  }
}

// Ağ klasörünü yerel klasöre eşitler. Ağ klasörü listelenemezse hata fırlatılır (yerel kopyaya dokunulmaz). Yerel
// diskte bir işlem başarısız olursa YerelKopyaHatasi fırlatılır. Aynı yerel klasörün eşitlemeleri sırayla çalışır.
export function yerelKopyayiEsitle(agKlasoru: string, yerelKlasor: string, ayar: EsitlemeAyarlari = {}): Promise<EsitlemeSonucu> {
  return sirayla(yerelKlasor, () => esitle(agKlasoru, yerelKlasor, ayar))
}

async function esitle(agKlasoru: string, yerelKlasor: string, ayar: EsitlemeAyarlari): Promise<EsitlemeSonucu> {
  const agAdlari = (await readdir(agKlasoru)).filter((ad) => kayitAdiMi(ad, ayar.bolum))
  await yerelde(() => mkdir(yerelKlasor, { recursive: true }))
  const yerelAdlari = new Set((await yerelde(() => readdir(yerelKlasor))).filter((ad) => kayitAdiMi(ad, ayar.bolum)))
  const sonuc: EsitlemeSonucu = { agdanOkunanlar: [], yereldeBozuklar: [], silinenler: [], agdanOkunamayanlar: [] }
  const agKumesi = new Set(agAdlari)

  for (const ad of [...yerelAdlari].sort()) {
    if (agKumesi.has(ad)) {
      ayar.yeniYazilanlar?.delete(ad)
      continue
    }
    if (ayar.yeniYazilanlar?.has(ad)) continue
    await yerelde(() => rm(join(yerelKlasor, ad), { force: true, recursive: true }))
    sonuc.silinenler.push(ad)
  }

  for (const ad of [...agAdlari].sort()) {
    const yerelYol = join(yerelKlasor, ad)
    if (yerelAdlari.has(ad)) {
      if (await yerelGecerliMi(yerelYol, ad)) continue
      sonuc.yereldeBozuklar.push(ad)
    }
    let metin: string
    try {
      metin = await readFile(join(agKlasoru, ad), 'utf8')
    } catch {
      sonuc.agdanOkunamayanlar.push(ad)
      if (yerelAdlari.has(ad)) await yerelde(() => rm(yerelYol, { force: true, recursive: true })) // bozuk yerel kopya kalmasın
      continue
    }
    sonuc.agdanOkunanlar.push(ad)
    await yerelde(() => rm(yerelYol, { force: true, recursive: true })) // bozuk yerel kopya (ör. aynı adda klasör) yerine yazılır
    await yerelde(() => writeFile(yerelYol, metin, 'utf8'))
  }
  return sonuc
}

// F1-20b: bolumuOku'nun bozuk saydığı yerel dosyalar yeniden okunur. Dosya okunamıyorsa (kodu olan hata) ya da bu kez
// geçerli bir kayıt olarak okunuyorsa sorun dosyanın içeriği değil okumadır: hata kodu döner. Hepsi okunup içerikleri
// geçersizse (ağdaki dosya da bozuk demektir; yerel kopya ağdakinin aynısıdır) null döner.
async function yerelOkumaHatasi(yerelKlasor: string, bozuklar: string[]): Promise<string | null> {
  for (const ad of bozuklar) {
    let metin: string
    try {
      metin = await readFile(join(yerelKlasor, ad), 'utf8')
    } catch (e) {
      return (e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata'
    }
    if (kayitIceriginiCoz(ad, metin) !== null) return 'GECICI_OKUMA_HATASI'
  }
  return null
}

export interface YerelBolumOkumaSonucu extends BolumOkumaSonucu {
  esitleme: EsitlemeSonucu | null // yerel kopya kullanılamadıysa null
  yerelKopyaHatasi?: string // F1-20a: yerel kopya yazılamadı ya da okunamadı; bölüm doğrudan ağdan okundu (hata kodu)
}

// Bölümü yerel kopya üzerinden okur: önce eşitler (yalnızca o bölümün dosyaları), sonra yerel klasörden okur.
// Ağdan okunamayan dosyalar bölümün bozuk dosyalarına eklenir (F1-16). Aynı yerel klasörün okumaları sırayla çalışır.
// Yerel diskte bir işlem başarısız olursa (ör. disk dolu) ya da yerel bir kayıt dosyası okunamazsa (F1-20b) hata
// vermez: bölüm doğrudan ağdan okunur. Ağ klasörü okunamıyorsa hata fırlatılır.
export function bolumuYereldenOku(agKlasoru: string, yerelKlasor: string, bolum: string): Promise<YerelBolumOkumaSonucu> {
  return sirayla(yerelKlasor, async () => {
    let esitleme: EsitlemeSonucu
    let s: BolumOkumaSonucu
    try {
      esitleme = await esitle(agKlasoru, yerelKlasor, { bolum })
      s = await yerelde(() => bolumuOku(yerelKlasor, bolum))
    } catch (e) {
      if (!(e instanceof YerelKopyaHatasi)) throw e
      return { ...(await bolumuOku(agKlasoru, bolum)), esitleme: null, yerelKopyaHatasi: e.kod }
    }
    // F1-20b: Yerelde bozuk görünen dosyalardan biri aslında okunamadıysa (ör. başka bir program o an kilitledi) kayıt
    // bozuk sayılmaz; bölüm doğrudan ağdan okunur. Ağdaki dosya da okunamazsa F1-16 kuralı geçerlidir.
    const okumaHatasi = await yerelOkumaHatasi(yerelKlasor, s.bozuklar)
    if (okumaHatasi !== null) return { ...(await bolumuOku(agKlasoru, bolum)), esitleme, yerelKopyaHatasi: okumaHatasi }
    const bozuklar = [...new Set([...s.bozuklar, ...esitleme.agdanOkunamayanlar])].sort()
    return { ...s, bozuklar, bozukDosyaVar: bozuklar.length > 0, esitleme }
  })
}

// F2-24: Programın ağa az önce yazdığı kaydı yerel kopyaya ekler (ağ hemen koparsa sonraki kayıt bu kayda dayanabilsin
// ve yeniden açılışta yerel kopyada görünsün). Dosya ağdakiyle aynı içerikle, yalnızca yoksa yazılır (wx). Yerel diske
// yazılamazsa false döner; kayıt ağda olduğu için başka bir şey yapılmaz. Sonraki eşitleme yerel kopyayı yine ağın
// aynası yapar. Aynı yerel klasörün işleriyle sırayla çalışır.
export function yerelKopyayaEkle(yerelKlasor: string, ad: string, kayit: Kayit): Promise<boolean> {
  return sirayla(yerelKlasor, async () => {
    try {
      const metin = kayitMetni(kayit)
      await mkdir(yerelKlasor, { recursive: true })
      await writeFile(join(yerelKlasor, ad), metin, { encoding: 'utf8', flag: 'wx' })
      return true
    } catch {
      return false
    }
  })
}
