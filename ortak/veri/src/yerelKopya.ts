import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { hataKodu, silinirkenBekle } from './agIslemi'
import { bolumuOku, SILINMIS_DENEMESI, type BolumOkumaSonucu } from './bolumOkuma'
import { kayitAdiCoz, kayitIceriginiCoz, kayitMetni, type Kayit } from './kayitDosyasi'
import { bolumAdlari } from './projeOkuma'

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

// F5-33: Listede görünen dosya okunurken yoksa temizlenmiştir (bolumOkuma.ts'teki kural): liste yenilenir, eşitleme yinelenir. Yinelenirken o
// bölümün bilgisayarda bulunan dosyaları da ağda aranır: ağ listesi geç yenileniyorsa silinmiş eski kayıtlar bilgisayarda kalıp
// zinciri kopuk göstermesin (yanlış çakışma sorusu çıkardı). Yok bulunanların yerel kopyası, ağa ulaşıldığı görülünce silinir.

export interface EsitlemeSonucu {
  agdanOkunanlar: string[] // bu eşitlemede ağdan okunan dosyalar (yeni, eksik ya da yerelde bozuk olanlar)
  yereldeBozuklar: string[] // yerel kopyası bozuk bulunup ağdan yeniden okunanlar
  silinenler: string[] // ağda artık olmadığı için yerel kopyası silinenler
  agdanOkunamayanlar: string[] // ağda listelenip okunamayanlar (yerele yazılmadı)
}

export interface EsitlemeAyarlari {
  bolum?: string // yalnızca bu bölümün dosyaları (verilmezse klasördeki bütün kayıt dosyaları)
  secim?: (bolum: string) => boolean // F2-52: yalnızca bu bölümlerin dosyaları
  yeniYazilanlar?: Set<string> // F2-48: programın ağa yazdığı ama ağ listesinde henüz görünmeyen dosyalar; yereli silinmez, listede görününce kümeden çıkar
}

const kayitAdiMi = (ad: string, bolum?: string, secim?: (bolum: string) => boolean): boolean => {
  const c = kayitAdiCoz(ad)
  return c !== null && (bolum === undefined || c.bolum === bolum) && (secim === undefined || secim(c.bolum))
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
  return sirayla(yerelKlasor, async () => (await esitle(agKlasoru, yerelKlasor, ayar)).sonuc)
}

// agKlasorununAdlari: ağ klasörünün listesi az önce alındıysa verilir; yeniden alınmaz. adlar: ağ klasörünün son alınan listesi.
async function esitle(agKlasoru: string, yerelKlasor: string, ayar: EsitlemeAyarlari, agKlasorununAdlari?: readonly string[]): Promise<{ sonuc: EsitlemeSonucu; adlar: readonly string[] }> {
  let adlar = agKlasorununAdlari ?? (await readdir(agKlasoru))
  const sonuc: EsitlemeSonucu = { agdanOkunanlar: [], yereldeBozuklar: [], silinenler: [], agdanOkunamayanlar: [] }
  const supheli = new Set<string>() // silinmiş dosyası görülen bölümler: yereldekine bakılmadan ağdan okunur
  await yerelde(() => mkdir(yerelKlasor, { recursive: true }))
  const yereldenSil = async (ad: string): Promise<void> => {
    await yerelde(() => rm(join(yerelKlasor, ad), { force: true, recursive: true }))
    sonuc.silinenler.push(ad)
  }
  for (let deneme = 1; ; deneme++) {
    const agAdlari = adlar.filter((ad) => kayitAdiMi(ad, ayar.bolum, ayar.secim))
    const yerelAdlari = new Set((await yerelde(() => readdir(yerelKlasor))).filter((ad) => kayitAdiMi(ad, ayar.bolum, ayar.secim)))
    const agKumesi = new Set(agAdlari)

    for (const ad of [...yerelAdlari].sort()) {
      if (agKumesi.has(ad)) {
        ayar.yeniYazilanlar?.delete(ad)
        continue
      }
      if (ayar.yeniYazilanlar?.has(ad)) continue
      await yereldenSil(ad)
    }

    // F2-52: Dosyalar birbirinden bağımsızdır; ağdan birlikte okunur.
    const okunacaklar: string[] = []
    for (const ad of [...agAdlari].sort()) {
      if (sonuc.agdanOkunanlar.includes(ad) && !supheli.has(kayitAdiCoz(ad)!.bolum)) continue
      if (yerelAdlari.has(ad) && !supheli.has(kayitAdiCoz(ad)!.bolum)) {
        if (await yerelGecerliMi(join(yerelKlasor, ad), ad)) continue
        if (!sonuc.yereldeBozuklar.includes(ad)) sonuc.yereldeBozuklar.push(ad)
      }
      okunacaklar.push(ad)
    }
    const metinler = await Promise.all(okunacaklar.map((ad) => silinirkenBekle(() => readFile(join(agKlasoru, ad), 'utf8')).catch((e: unknown) => ({ hata: hataKodu(e) }))))
    const okunamayanlar: { ad: string; hata: string }[] = []
    for (const [i, ad] of okunacaklar.entries()) {
      const yerelYol = join(yerelKlasor, ad)
      const metin = metinler[i]
      if (typeof metin !== 'string') {
        okunamayanlar.push({ ad, ...metin })
        continue
      }
      if (!sonuc.agdanOkunanlar.includes(ad)) sonuc.agdanOkunanlar.push(ad)
      await yerelde(() => rm(yerelYol, { force: true, recursive: true })) // bozuk yerel kopya (ör. aynı adda klasör) yerine yazılır
      await yerelde(() => writeFile(yerelYol, metin, 'utf8'))
    }
    if (okunamayanlar.length === 0) return { sonuc, adlar }
    adlar = await readdir(agKlasoru) // ağ koptuysa hata: yerel kopyaya dokunulmaz
    const silinmis = okunamayanlar.filter((o) => o.hata === 'ENOENT' || !adlar.includes(o.ad))
    if (deneme < SILINMIS_DENEMESI && silinmis.length > 0) {
      for (const o of silinmis) supheli.add(kayitAdiCoz(o.ad)!.bolum)
      continue
    }
    for (const { ad, hata } of okunamayanlar) {
      if (hata !== 'ENOENT') {
        sonuc.agdanOkunamayanlar.push(ad)
        await yerelde(() => rm(join(yerelKlasor, ad), { force: true, recursive: true })) // bozuk yerel kopya kalmasın
      } else if (yerelAdlari.has(ad)) await yereldenSil(ad)
    }
    return { sonuc, adlar }
  }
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
// yeniYazilanlar (F2-61): programın bu klasöre yazdığı ve yerel kopyaya eklediği, ağ listesinde henüz görünmeyebilen
// dosyalar; okumada yer alırlar.
export function bolumuYereldenOku(agKlasoru: string, yerelKlasor: string, bolum: string, yeniYazilanlar?: Set<string>): Promise<YerelBolumOkumaSonucu> {
  return sirayla(yerelKlasor, async () => {
    try {
      return await esitlenmisBolum(agKlasoru, yerelKlasor, bolum, (await esitle(agKlasoru, yerelKlasor, { bolum, yeniYazilanlar })).sonuc)
    } catch (e) {
      if (!(e instanceof YerelKopyaHatasi)) throw e
      return { ...(await bolumuOku(agKlasoru, bolum)), esitleme: null, yerelKopyaHatasi: e.kod }
    }
  })
}

// Eşitlenmiş yerel klasörden bir bölüm. agAdlari: ağ klasörünün listesi (varsa yeniden alınmaz).
async function esitlenmisBolum(agKlasoru: string, yerelKlasor: string, bolum: string, esitleme: EsitlemeSonucu, agAdlari?: readonly string[]): Promise<YerelBolumOkumaSonucu> {
  const s = await yerelde(() => bolumuOku(yerelKlasor, bolum))
  // F1-20b: Yerelde bozuk görünen dosyalardan biri aslında okunamadıysa (ör. başka bir program o an kilitledi) kayıt
  // bozuk sayılmaz; bölüm doğrudan ağdan okunur. Ağdaki dosya da okunamazsa F1-16 kuralı geçerlidir.
  const okumaHatasi = await yerelOkumaHatasi(yerelKlasor, s.bozuklar)
  if (okumaHatasi !== null) return { ...(await bolumuOku(agKlasoru, bolum, agAdlari)), esitleme, yerelKopyaHatasi: okumaHatasi }
  const bozuklar = [...new Set([...s.bozuklar, ...esitleme.agdanOkunamayanlar.filter((ad) => kayitAdiMi(ad, bolum))])].sort()
  return { ...s, bozuklar, bozukDosyaVar: bozuklar.length > 0, esitleme }
}

// F2-52: Klasörün bütün bölümlerini yerel kopya üzerinden okur (bölüm → sonuç; ada göre sıralı). bolumuYereldenOku ile
// aynı kurallar geçerlidir; ağ klasörünün listesi bölüm başına değil bir kez alınır ve yeni dosyalar birlikte okunur.
// secim: yalnızca bu bölümler. Okuma sürerken ağ koptuysa (dosya okunamadı ve liste de artık alınamıyor) hata fırlatılır;
// okunamayan yeni dosya "bozuk" sanılmaz. yeniYazilanlar: bkz. bolumuYereldenOku.
export function klasoruYereldenOku(agKlasoru: string, yerelKlasor: string, secim: (bolum: string) => boolean = () => true, yeniYazilanlar?: Set<string>): Promise<Map<string, YerelBolumOkumaSonucu>> {
  return sirayla(yerelKlasor, async () => {
    let agAdlari: readonly string[] = await readdir(agKlasoru)
    const hepsi = async (oku: (bolum: string) => Promise<YerelBolumOkumaSonucu>): Promise<Map<string, YerelBolumOkumaSonucu>> => new Map(await Promise.all(bolumAdlari([...agAdlari, ...(yeniYazilanlar ?? [])]).filter(secim).map(async (b) => [b, await oku(b)] as const)))
    try {
      const { sonuc: esitleme, adlar } = await esitle(agKlasoru, yerelKlasor, { secim, yeniYazilanlar }, agAdlari)
      agAdlari = adlar
      return await hepsi((b) => esitlenmisBolum(agKlasoru, yerelKlasor, b, esitleme, agAdlari))
    } catch (e) {
      if (!(e instanceof YerelKopyaHatasi)) throw e
      return hepsi(async (b) => ({ ...(await bolumuOku(agKlasoru, b, agAdlari)), esitleme: null, yerelKopyaHatasi: e.kod }))
    }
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
