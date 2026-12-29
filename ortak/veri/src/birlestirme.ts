import { bakimDenetimi, type BakimModu } from './bakimModu'
import { isDeepStrictEqual } from 'node:util'
import { atalar, type BolumOkumaSonucu } from './bolumOkuma'
import { gorevNumaralari, gorevNumaralariniAyir, type GorevEklemeBilgisi } from './gorevNumarasi'
import { VERI_SEMA_SURUMU, type Kayit } from './kayitDosyasi'
import { kayitYaz, type KayitYazmaAyarlari } from './kayitYazma'
import { aciklamaGecmisiBirlestir, aciklamaMi, type DurumAciklamasi } from './durumAciklamasi'
import { copBilgisiMi, copBirlesimi } from './copKutusu'
import { ortakDayanak } from './ortakDayanak'
import { semaDenetimi, type GuncellemeGerekiyor } from './semaSurumu'

// F1-08: Otomatik birleştirme (TASARIM.md "Kilitsiz kayıt yöntemi" 5, "Faz 1 öncesi kararlar" 5 ve 6; DENETIM D3–D4).
// Çakışan iki kayıt (esas ve bir dal ucu) en yakın ortak dayanaklarına göre alan alan karşılaştırılır (üç yönlü).
// Alan: veri nesnesinin içindeki her yol (ör. "sorumlu.ad"); düz nesnelerin içine inilir, diziler (tablolar), düz
// değerler ve bileşik değerler (F2-16b) tek alan sayılır. Bir alanı yalnızca bir taraf değiştirdiyse o değişiklik alınır; iki taraf aynı değeri
// verdiyse o alınır. İki taraf aynı alanı farklı değiştirdiyse otomatik birleştirme yapılmaz.
// F1-09: Bu durumda "soru gerekiyor" sonucu her çakışan alan için iki değeri (esas ve dal) ve ortak değeri taşır;
// kayıt yazılmaz. Seçim verilince (secimleBirlestir) birleşik kayıt yazılır.
// F1-09a: Ortak değeri bilinmeyen alanlar ("Faz 1 öncesi kararlar" 6). Ortak değer şu durumlarda bilinmez:
// - Ortak dayanak yoktur (iki ayrı başlangıç ya da bozuk veya okunamayan ara kayıt yüzünden kopuk zincir).
// - Birden fazla en yakın ortak dayanak vardır (çapraz birleştirme) ve bunlar o alanda farklı değer taşır. Hepsi aynı
//   değeri taşıyorsa o değer ortak değerdir. En yüksek n'li dayanağı seçme yöntemi kullanılmaz.
// Ortak değeri bilinmeyen alanda iki taraf aynıysa o değer alınır; alan yalnızca bir tarafta varsa olan alınır; iki
// taraf farklıysa "soru gerekiyor" döner (ortakBilinmiyor: true). Bilinen bedel: bir tarafta silinmiş alan geri gelebilir.
// Birleşik kayıt iki dayanak taşır: [esas, dal ucu]. Bozuk kayda dokunulmaz.
// F2-16a: Satır ve alan listeleri (TASARIM.md "Kayıt kuralları" 6; BT-025). Satırlar, bölümler ve alanlar kalıcı
// kimlikle tutulur: kimlik → kayıt nesnesi ile ayrı bir sıra listesi (ör. satirSirasi ↔ satirlar; SIRA_LISTELERI).
// Nesnedeki kayıtlar kimlik kimlik birleşir (yukarıdaki alan kuralıyla). Sıra listesi tek alan sayılmaz:
// (1) iki tarafın eklediği kayıtlar eklendikleri yerde kalır (eklendikleri yerden önceki ilk ortak kaydın arkasında);
//     aynı yere eklenenler ekleme zamanına göre sıralanır; satır çoğaltma da eklemedir;
// (2) bir taraf sıralamayı değiştirdi, diğeri eklediyse ya da içerik değiştirdiyse ikisi birleşir;
// (3) bir taraf sildi, diğeri yalnızca taşıdıysa silme geçerli olur (silinen satır geçmişte durur);
// (4) bir taraf sildi, diğeri içeriği değiştirdiyse kaydın kendisi için "soru gerekiyor" döner (alan kuralı);
//     F2-16e: kayıt tutulursa ortak dayanaktaki yerine döner (yerineKoy); silinirse listeden çıkar;
// (5) iki taraf ortak kayıtları farklı sıraya dizdiyse "Satır sırası iki yerde değiştirildi" sorusu döner; iki sıra da
//     bütün eklemeleri taşır;
// (6) hiçbir kayıt kaybolmaz: seçimden sonra sıra listesi nesneyle eşitlenir (siraListeleriniDuzelt).
// Ortak değeri bilinmeyen sıra listesinde (F1-09a) listeler bu kuralla birleştirilemez: iki liste farklıysa soru döner;
// kayıtlar yine kaybolmaz.

const YOK = Symbol('yok') // alan bu tarafta yok (silinmiş ya da hiç eklenmemiş)
type Deger = unknown

function duzNesne(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype
}

const esit = (a: Deger, b: Deger): boolean => (a === YOK || b === YOK ? a === b : isDeepStrictEqual(a, b))

export interface AyniAlanCakismasi {
  alan: string // yol, noktayla birleştirilmiş (ör. "sorumlu.ad")
  yol: string[]
  ortakDeger: unknown // ortak dayanaktaki değer (yoksa ya da bilinmiyorsa undefined)
  esasDeger: unknown
  dalDeger: unknown
  ortakBilinmiyor?: true // ortak değer bilinmiyor (F1-09a)
  tur?: 'sira' // F2-16a: iki taraf aynı kayıtları farklı sıraya dizdi; esasDeger ve dalDeger iki sıradır
  soru?: string // F2-16a: kullanıcıya gösterilecek metin (SIRA_SORUSU)
  hucreler?: string[] // F3-28: alan bir tablo sütunuysa hücrelerinin yolları; iki değer sütunu hücreleriyle taşır (SUTUN_HUCRELERI)
}

// F2-16a: Sıra listeleri ve kayıt nesneleri. Değer null ise liste bir nesneyle eşleşmez; kayıtlar başka dosyalardadır
// (bolumSirasi: Bilgiler bölümlerinin sırası genel dosyasında, bölümler kendi dosyalarında). Eşleşme yalnızca liste
// metin dizisi, nesne düz nesne olduğunda kullanılır.
export const SIRA_LISTELERI: Readonly<Record<string, string | null>> = {
  satirSirasi: 'satirlar',
  alanSirasi: 'alanlar',
  tabloSirasi: 'tablolar',
  sutunSirasi: 'sutunlar',
  etkinMaddeSirasi: 'etkinMaddeler',
  menseiSirasi: 'menseiler',
  kategoriSirasi: 'kategoriler',
  grupSirasi: 'gruplar',
  gorevSirasi: 'gorevler',
  bolumSirasi: null
}

export const SIRA_SORUSU = 'Satır sırası iki yerde değiştirildi'

// F2-16b: Bileşik değerler birleştirmede tek alandır (KARARLAR.md 22.12.2026 07:04): "sayı+birim" ({sayi, birim}) ve
// sipariş durumu ({metin, elle}). İçlerine inilmez: yalnızca bir taraf değiştirdiyse o değer alınır, iki taraf farklı
// değiştirdiyse "soru gerekiyor" döner; kimsenin girmediği bir karışım oluşmaz. Tanıma, nesnenin anahtarlarıyla yapılır.
// F2-16c: Durum açıklaması kutusunun güncel hali ({metin, tarih}) de bileşik değerdir (KARARLAR.md 22.12.2026 08:16):
// birinin metni ötekinin tarihiyle birleşmez. Kutuya özel iki kural daha vardır:
// - İki taraf aynı metni yazdıysa soru yoktur, yeni olan tarih kalır.
// - "Önceki açıklamalar" (gecmis) tek alan sayılmaz: iki tarafın listeleri birleşir (aciklamaGecmisiBirlestir). Seçimden
//   sonra seçilmeyen açıklama da kutunun geçmişine eklenir (secileniYaz); hiçbir açıklama kaybolmaz.
// F3-23: Çöp kutusu bilgisi ({copte, tarih}) de bileşiktir; iki taraf farklıysa soru yoktur (copBirlesimi).
// F3-29: Dosya / bağlantı alanının değeri de bileşiktir: { dokuman } ya da { adres, ad }.
export const BILESIK_DEGERLER: readonly (readonly string[])[] = [
  ['birim', 'sayi'],
  ['elle', 'metin'],
  ['metin', 'tarih'],
  ['copte', 'tarih'],
  ['dokuman'],
  ['ad', 'adres']
]

export function bilesikDeger(x: unknown): boolean {
  if (!duzNesne(x)) return false
  const anahtarlar = Object.keys(x).sort()
  return BILESIK_DEGERLER.some((b) => b.length === anahtarlar.length && b.every((k, i) => k === anahtarlar[i]))
}

// F2-16e: Kimlikleri listede ortak sıradaki yerlerine koyar: ortak sırada kendinden önce gelen ve listede duran en yakın
// kimliğin hemen arkasına; öyle bir kimlik yoksa başa. Böylece aynı yere eklenmiş yeni kayıtlar arkada kalır. Listede
// zaten olan ya da ortak sırada olmayan kimliğe dokunulmaz. Girdiyi değiştirmez.
export function yerineKoy(ortakSira: readonly string[], liste: readonly string[], kimlikler: readonly string[]): string[] {
  const sonuc = [...liste]
  ortakSira.forEach((k, i) => {
    if (!kimlikler.includes(k) || sonuc.includes(k)) return
    const onceki = ortakSira.slice(0, i).reverse().find((x) => sonuc.includes(x))
    sonuc.splice(onceki === undefined ? 0 : sonuc.indexOf(onceki) + 1, 0, k)
  })
  return sonuc
}

// F2-16a: Bir kaydın ekleme zamanı (aynı yere eklenenlerin sırası için). taraf: kaydı ekleyen taraf; listeYolu: sıra
// listesinin yolu; nesneYolu: kayıt nesnesinin yolu (liste bir nesneyle eşleşmiyorsa null). Bilinmiyorsa undefined.
export type EklemeZamani = (taraf: 'esas' | 'dal', listeYolu: string[], nesneYolu: string[] | null, kimlik: string) => string | undefined

export interface UcYonluSonuc {
  birlesik: unknown // çakışma yoksa birleşik veri; varsa çakışan alanlarda esasın değeri durur
  cakismalar: AyniAlanCakismasi[]
}
// bitir (F3-28): çakışan alanlara seçilenler yazıldıktan sonra uygulanır; sütun hücreleri satırlarına döner.
type BitecekSonuc = UcYonluSonuc & { bitir: (secilmis: unknown) => unknown }

// F3-28: Sütun, hücreleriyle birlikte tek kayıttır (K9, K10; TASARIM.md "Kullanıcının kendi tablosu, sütunu ve dosya / bağlantı
// alanı"). Hücreler satırlarda durduğu için birleştirme, sütunu bir taraf sildiyse ya da yalnızca bir tarafta varsa onları geçici olarak
// sütunun kaydına toplar (SUTUN_HUCRELERI: satır → değer). Böylece kayıt silme–değiştirme kuralı sütuna da uygulanır: biri sütunu silerken
// öteki hücresine değer girdiyse sorulur; sütun tutulursa bütün hücreleriyle geri gelir, silinirse hücresi satırlarda kalmaz.
export const SUTUN_HUCRELERI = 'hucreler'
interface ToplananSutun {
  tablo: string[] // tablonun yolu
  sutun: string
}
type Kayitlar = Record<string, unknown>
const altNesne = (x: unknown, k: string): Kayitlar | undefined => (duzNesne(x) && Object.hasOwn(x, k) && duzNesne(x[k]) ? (x[k] as Kayitlar) : undefined)
const yoldaki = (veri: unknown, yol: readonly string[]): unknown => yol.reduce<unknown>((x, k) => (duzNesne(x) && Object.hasOwn(x, k) ? x[k] : undefined), veri)

// Yalnızca bir tarafta bulunan sütunlar (iki tarafta da duran tablolarda).
function tekTaraftakiSutunlar(esas: unknown, dal: unknown, yol: string[] = []): ToplananSutun[] {
  if (!duzNesne(esas) || !duzNesne(dal) || esas === dal) return []
  const [e, d] = [altNesne(esas, 'sutunlar'), altNesne(dal, 'sutunlar')]
  if (e !== undefined && d !== undefined) return [...new Set([...Object.keys(e), ...Object.keys(d)])].filter((s) => Object.hasOwn(e, s) !== Object.hasOwn(d, s)).map((sutun) => ({ tablo: yol, sutun }))
  return Object.keys(esas).flatMap((k) => (Object.hasOwn(dal, k) ? tekTaraftakiSutunlar(esas[k], dal[k], [...yol, k]) : []))
}

// Verinin, sütunun hücreleri kaydına toplanmış hali. satirda: hücresi satırında da kalan satırlar.
function sutunuTopla(veri: unknown, { tablo, sutun }: ToplananSutun, satirVar: (satir: string) => boolean, satirda: (satir: string) => boolean): unknown {
  const t = yoldaki(veri, tablo)
  const satirlar = altNesne(t, 'satirlar') ?? {}
  if (!duzNesne(t)) return veri
  const hucreler: Kayitlar = {}
  const yeniSatirlar = Object.fromEntries(
    Object.entries(satirlar).map(([k, s]) => {
      if (!duzNesne(s) || !Object.hasOwn(s, sutun)) return [k, s]
      if (satirVar(k) && s[sutun] !== null) hucreler[k] = s[sutun]
      if (satirda(k)) return [k, s]
      const { [sutun]: _, ...kalan } = s
      return [k, kalan]
    })
  )
  const kayit = altNesne(t.sutunlar, sutun)
  const sutunlar = kayit === undefined ? t.sutunlar : { ...(t.sutunlar as Kayitlar), [sutun]: { ...kayit, [SUTUN_HUCRELERI]: hucreler } }
  return alanaYaz(veri, tablo, { ...t, sutunlar, ...(Object.hasOwn(t, 'satirlar') ? { satirlar: yeniSatirlar } : {}) })
}

// Toplanan hücreler satırlarına döner; sütun yoksa satırlarda da kalmaz.
function sutunuDagit(veri: unknown, { tablo, sutun }: ToplananSutun): unknown {
  const t = yoldaki(veri, tablo)
  if (!duzNesne(t)) return veri
  const kayit = altNesne(t.sutunlar, sutun)
  const hucreler = altNesne(kayit, SUTUN_HUCRELERI) ?? {}
  const satirlar = Object.fromEntries(
    Object.entries(altNesne(t, 'satirlar') ?? {}).map(([k, s]) => {
      if (!duzNesne(s)) return [k, s]
      if (kayit !== undefined) return [k, Object.hasOwn(hucreler, k) && !Object.hasOwn(s, sutun) ? { ...s, [sutun]: hucreler[k] } : s]
      const { [sutun]: _, ...kalan } = s
      return [k, kalan]
    })
  )
  const { [SUTUN_HUCRELERI]: _, ...sade } = kayit ?? {}
  const sutunlar = kayit === undefined ? t.sutunlar : { ...(t.sutunlar as Kayitlar), [sutun]: sade }
  return alanaYaz(veri, tablo, { ...t, sutunlar, ...(Object.hasOwn(t, 'satirlar') ? { satirlar } : {}) })
}

// Yol bir tablo sütununu mu gösteriyor; sütunun hücreleriyle birlikte kaydı (değeri kimin yazdığı ve geçmiş için).
export const sutunKaydiMi = (yol: readonly string[]): boolean => yol.at(-2) === 'sutunlar' && yol.at(-4) === 'tablolar'
export function sutunHucreleriyle(veri: unknown, yol: readonly string[]): unknown {
  const s = { tablo: yol.slice(0, -2), sutun: yol.at(-1)! }
  return yoldaki(sutunuTopla(veri, s, () => true, () => false), yol)
}

// Üç yönlü birleştirme; ortak dayanak tek ve biliniyor (dosya işlemi yok).
export function ucYonluBirlestir(ortak: unknown, esas: unknown, dal: unknown): UcYonluSonuc {
  return adaylarlaBirlestir([ortak], esas, dal)
}

// F1-09a: Ortak dayanak adaylarıyla birleştirme. "ortaklar" en yakın ortak dayanakların verileridir; boş liste ortak
// dayanak yok demektir. Her alan için adaylar aynı değeri taşıyorsa ortak değer odur, değilse bilinmez.
export function adaylarlaBirlestir(ortaklar: unknown[], esas: unknown, dal: unknown, zaman?: EklemeZamani): UcYonluSonuc {
  const { birlesik, cakismalar, bitir } = sutunlarlaBirlestir(ortaklar, esas, dal, zaman)
  return { birlesik: bitir(birlesik), cakismalar }
}

function sutunlarlaBirlestir(ortaklar: unknown[], esas: unknown, dal: unknown, zaman?: EklemeZamani): BitecekSonuc {
  const sutunlar = tekTaraftakiSutunlar(esas, dal)
  if (sutunlar.length === 0) return { ...kayitlariBirlestir(ortaklar, esas, dal, zaman), bitir: (veri) => veri }
  for (const s of sutunlar) {
    const satirlari = (veri: unknown): Kayitlar => altNesne(yoldaki(veri, s.tablo), 'satirlar') ?? {}
    const sutunVar = (veri: unknown): boolean => altNesne(altNesne(yoldaki(veri, s.tablo), 'sutunlar'), s.sutun) !== undefined
    const [tutan, silen] = sutunVar(esas) ? [esas, dal] : [dal, esas]
    const hucre = (veri: unknown, k: string): unknown => (altNesne(satirlari(veri), k) ?? {})[s.sutun] ?? null
    // Tutan tarafın sildiği satır, sütunda değişiklik sayılmaz.
    const satirVar = (k: string): boolean => Object.hasOwn(satirlari(tutan), k)
    // Sütun öteki tarafta yokken (silinmiş ya da henüz eklenmemiş) o taraf satırı sildiyse ve bu taraf hücreyi değiştirdiyse hücre
    // satırda da kalır: satır değişmiş sayılır ve satır için sorulur (yeni sütuna girilen değer de; DEN-192).
    const satirda = (k: string): boolean => satirVar(k) && !Object.hasOwn(satirlari(silen), k) && ortaklar.some((o) => Object.hasOwn(satirlari(o), k) && !isDeepStrictEqual(hucre(o, k), hucre(tutan, k)))
    const topla = (veri: unknown): unknown => sutunuTopla(veri, s, satirVar, satirda)
    ;[ortaklar, esas, dal] = [ortaklar.map(topla), topla(esas), topla(dal)]
  }
  const { birlesik, cakismalar } = kayitlariBirlestir(ortaklar, esas, dal, zaman)
  for (const c of cakismalar) {
    const s = sutunlar.find((x) => [...x.tablo, 'sutunlar', x.sutun].join('.') === c.alan)
    if (s === undefined) continue
    const satirlar = new Set([c.ortakDeger, c.esasDeger, c.dalDeger].flatMap((d) => Object.keys(altNesne(d, SUTUN_HUCRELERI) ?? {})))
    c.hucreler = [...satirlar].sort().map((k) => [...s.tablo, 'satirlar', k, s.sutun].join('.'))
  }
  const bitir = (veri: unknown): unknown => sutunlar.reduce(sutunuDagit, veri)
  return { birlesik, cakismalar, bitir }
}

function kayitlariBirlestir(ortaklar: unknown[], esas: unknown, dal: unknown, zaman?: EklemeZamani): UcYonluSonuc {
  const cakismalar: AyniAlanCakismasi[] = []
  const disari = (x: Deger): unknown => (x === YOK ? undefined : x)

  // F2-16a: Sıra listesinin birleştirilmesi. Değerler yoksa (YOK) boş liste ve boş nesne sayılır.
  function listeyiBirlestir(osListe: Deger[], osNesne: Deger[] | null, eListe: Deger, eNesne: Deger, dListe: Deger, dNesne: Deger, yol: string[], nesneYolu: string[] | null): Deger {
    if (esit(eListe, dListe)) return eListe
    const liste = (x: Deger): string[] => (Array.isArray(x) ? x.filter((k): k is string => typeof k === 'string') : [])
    const nesne = (x: Deger): Record<string, unknown> => (duzNesne(x) ? x : {})
    // Bir tarafın kayıtları: liste bir nesneyle eşleşiyorsa nesnedeki kimlikler, eşleşmiyorsa listedekiler.
    const uyeler = (l: Deger, n: Deger | undefined): Set<string> => new Set(osNesne === null ? liste(l) : Object.keys(nesne(n)))
    // Listeyi kayıtlarla eşitler: olmayanlar çıkar, tekrarlar atılır, listede olmayan kayıtlar sona eklenir.
    const duzelt = (l: Deger, u: Set<string>): string[] => {
      const s = [...new Set(liste(l).filter((k) => u.has(k)))]
      return [...s, ...[...u].filter((k) => !s.includes(k)).sort()]
    }
    const bilinen =
      osListe.length > 0 && osListe.every((o) => esit(liste(o), liste(osListe[0]))) && (osNesne === null || osNesne.every((o) => esit(Object.keys(nesne(o)).sort(), Object.keys(nesne(osNesne[0])).sort())))
    if (!bilinen) {
      // F1-09a: ortak sıra bilinmiyor; iki liste farklıysa soru (kayıtlar nesne birleşiminden ve düzeltmeden korunur).
      if (eListe === YOK) return dListe
      if (dListe === YOK) return eListe
      cakismalar.push({ alan: yol.join('.'), yol, ortakDeger: undefined, esasDeger: disari(eListe), dalDeger: disari(dListe), ortakBilinmiyor: true, tur: 'sira', soru: SIRA_SORUSU })
      return eListe
    }
    const oU = uyeler(osListe[0], osNesne?.[0])
    const eU = uyeler(eListe, eNesne)
    const dU = uyeler(dListe, dNesne)
    const O = duzelt(osListe[0], oU)
    const E = duzelt(eListe, eU)
    const D = duzelt(dListe, dU)
    // Liste bir nesneyle eşleşmiyorsa (bolumSirasi) içerik başka dosyadadır, silinip silinmediği buradan bilinmez:
    // listeden çıkan kimlik tutulur (F2-16e; okuma, olmayan bölümü atlar).
    const degisti = (n: Deger, k: string): boolean => osNesne === null || !esit(nesne(n)[k], nesne(osNesne[0])[k])
    // Ortak kayıtlar: iki tarafta da duranlar. Bir tarafın sildiği, diğerinin içeriğini değiştirdiği kayıt (askıda)
    // soru bekler (nesne birleştirmesinde); listede ortak dayanaktaki yerinde durur (F2-16e). "Sil" seçilirse
    // siraListeleriniDuzelt listeden çıkarır.
    const ortak = new Set(O.filter((k) => eU.has(k) && dU.has(k)))
    const askida = O.filter((k) => (eU.has(k) && !dU.has(k) && degisti(eNesne, k)) || (dU.has(k) && !eU.has(k) && degisti(dNesne, k)))
    const eEk = new Set(E.filter((k) => !oU.has(k)))
    const dEk = new Set(D.filter((k) => !oU.has(k) && !eEk.has(k)))
    const Oo = O.filter((k) => ortak.has(k))
    const Eo = E.filter((k) => ortak.has(k))
    const Do = D.filter((k) => ortak.has(k))
    // Eklenenler: eklendikleri yerden önceki ilk ortak kaydın arkasına ('' = başa).
    const gruplar = (L: string[], ek: Set<string>): Map<string, string[]> => {
      const g = new Map<string, string[]>()
      let capa = ''
      for (const k of L) {
        if (ortak.has(k)) capa = k
        else if (ek.has(k)) g.set(capa, [...(g.get(capa) ?? []), k])
      }
      return g
    }
    const eG = gruplar(E, eEk)
    const dG = gruplar(D, dEk)
    const zamani = (taraf: 'esas' | 'dal', k: string): string => zaman?.(taraf, yol, nesneYolu, k) ?? ''
    // Aynı yere eklenenler: her tarafın kendi sırası korunur, iki taraf ekleme zamanına göre (eşitse esas önce) dizilir.
    const zamanaGore = (a: string[], b: string[]): string[] => {
      const s: string[] = []
      let i = 0
      let j = 0
      while (i < a.length || j < b.length) {
        if (j >= b.length || (i < a.length && zamani('esas', a[i]) <= zamani('dal', b[j]))) s.push(a[i++])
        else s.push(b[j++])
      }
      return s
    }
    const kur = (sira: string[]): string[] => {
      const ekler = (capa: string): string[] => zamanaGore(eG.get(capa) ?? [], dG.get(capa) ?? [])
      return yerineKoy(O, [...ekler(''), ...sira.flatMap((k) => [k, ...ekler(k)])], askida)
    }
    if (esit(Eo, Do)) return kur(Eo)
    if (esit(Eo, Oo)) return kur(Do)
    if (esit(Do, Oo)) return kur(Eo)
    cakismalar.push({ alan: yol.join('.'), yol, ortakDeger: O, esasDeger: kur(Eo), dalDeger: kur(Do), tur: 'sira', soru: SIRA_SORUSU })
    return kur(Eo)
  }

  const aciklamaListesi = (x: Deger): x is DurumAciklamasi[] => Array.isArray(x) && x.every(aciklamaMi)

  const yeniKutuMu = (x: Deger): x is Record<string, unknown> => duzNesne(x) && x.tur === 'aciklama' && Object.hasOwn(x, 'deger') && Array.isArray(x.gecmis)

  function birlestir(os: Deger[], e: Deger, d: Deger, yol: string[]): Deger {
    if (esit(e, d)) return e
    const bilinen = os.length > 0 && os.every((o) => esit(o, os[0]))
    const o = bilinen ? os[0] : YOK
    if (bilinen) {
      if (esit(o, e)) return d // yalnızca dal değiştirdi
      if (esit(o, d)) return e // yalnızca esas değiştirdi
    } else {
      if (e === YOK) return d // alan yalnızca dalda var
      if (d === YOK) return e // alan yalnızca esasta var
    }
    // F4-29: Kaydı ilk yazıda oluşan açıklama kutusunu iki taraf da oluşturduysa kutu, ortak kayıtta boş varmış gibi birleşir: yalnızca iki
    // yazı sorulur, seçilmeyen "Önceki açıklamalar"a girer.
    if (o === YOK && bilinen && yeniKutuMu(e) && yeniKutuMu(d)) return birlestir([{ ...e, deger: null, gecmis: [] }], e, d, yol)
    if (aciklamaMi(e) && aciklamaMi(d) && bilesikDeger(e) && bilesikDeger(d) && e.metin === d.metin) return e.tarih >= d.tarih ? e : d // F2-16c
    if (copBilgisiMi(e) && copBilgisiMi(d)) return copBirlesimi(e, d) // F3-23
    // F2-16d: Görev numarası soru olmaz. İki birleştirme aynı görevi farklı numaralamışsa küçük olan alınır; numara başka
    // bir görevle çakışırsa sonunda ayrılır (gorevNumaralariniAyir).
    if (yol.length === 3 && yol[0] === 'gorevler' && yol[2] === 'no' && typeof e === 'number' && typeof d === 'number') return Math.min(e, d)
    const ic = (x: Deger): x is Record<string, unknown> => duzNesne(x) && !bilesikDeger(x) // F2-16b: bileşik değerin içine inilmez
    if (ic(e) && ic(d) && (bilinen ? ic(o) : true)) {
      const anahtarlar = new Set([...Object.keys(e), ...Object.keys(d), ...os.flatMap((x) => (duzNesne(x) ? Object.keys(x) : []))])
      const al = (k: string) => (x: Deger): Deger => (duzNesne(x) && Object.hasOwn(x, k) ? x[k] : YOK)
      // F2-16a: Bu düzeydeki sıra listeleri ve eşleştikleri kayıt nesneleri.
      const listeMi = (x: Deger): boolean => x === YOK || (Array.isArray(x) && x.every((v) => typeof v === 'string'))
      const listeler = new Map<string, string | null>()
      for (const k of anahtarlar) {
        if (!Object.hasOwn(SIRA_LISTELERI, k)) continue
        const n = SIRA_LISTELERI[k]
        const hepsi = (f: (x: Deger) => Deger, kosul: (x: Deger) => boolean): boolean => [...os.map(f), f(e), f(d)].every(kosul)
        if (hepsi(al(k), listeMi) && (n === null || hepsi(al(n), (x) => x === YOK || duzNesne(x)))) listeler.set(k, n)
      }
      const nesneler = new Set([...listeler.values()].filter((n): n is string => n !== null))
      // Eşleşen kayıt nesnesi bir tarafta yoksa boş nesne sayılır (ör. yeni projede {}: iki taraf da satır ekledi).
      const nesneAl = (k: string) => (x: Deger): Deger => (duzNesne(x) ? (Object.hasOwn(x, k) ? x[k] : {}) : YOK)
      const sonuclar = new Map<string, Deger>()
      for (const k of anahtarlar) {
        if (listeler.has(k)) continue
        // F2-16c: açıklama kutusunun önceki halleri
        if (k === 'gecmis' && Object.hasOwn(e, 'deger') && aciklamaListesi(al(k)(e)) && aciklamaListesi(al(k)(d))) {
          sonuclar.set(k, aciklamaGecmisiBirlestir([al(k)(e) as DurumAciklamasi[], al(k)(d) as DurumAciklamasi[]]))
          continue
        }
        const f = nesneler.has(k) ? nesneAl(k) : al(k)
        const v = birlestir(os.map(f), f(e), f(d), [...yol, k])
        if (nesneler.has(k) && !Object.hasOwn(e, k) && !Object.hasOwn(d, k)) continue
        sonuclar.set(k, v)
      }
      for (const [k, n] of listeler) {
        const f = al(k)
        const g = n === null ? null : nesneAl(n)
        const v = listeyiBirlestir(os.map(f), g === null ? null : os.map(g), f(e), g === null ? undefined : g(e), f(d), g === null ? undefined : g(d), [...yol, k], n === null ? null : [...yol, n])
        sonuclar.set(k, v)
      }
      const sonuc: Record<string, unknown> = {}
      for (const k of anahtarlar) {
        const v = sonuclar.get(k)
        if (v !== undefined && v !== YOK) sonuc[k] = v
      }
      return sonuc
    }
    const cakisma: AyniAlanCakismasi = { alan: yol.join('.'), yol, ortakDeger: disari(o), esasDeger: disari(e), dalDeger: disari(d) }
    if (!bilinen) cakisma.ortakBilinmiyor = true
    cakismalar.push(cakisma)
    return e
  }

  return { birlesik: birlestir(ortaklar, esas, dal, []), cakismalar }
}

// İki verinin farklı olduğu alanlar (değişen alanlar listesi için).
export function farkliAlanlar(once: unknown, sonra: unknown): string[] {
  const alanlar: string[] = []
  function gez(a: Deger, b: Deger, yol: string[]): void {
    if (esit(a, b)) return
    if (duzNesne(a) && duzNesne(b) && !bilesikDeger(a) && !bilesikDeger(b)) {
      // F2-16b: bileşik değer değişen alanlar listesinde (ve geçmişte) tek alandır
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
        gez(Object.hasOwn(a, k) ? a[k] : YOK, Object.hasOwn(b, k) ? b[k] : YOK, [...yol, k])
      }
      return
    }
    alanlar.push(yol.join('.'))
  }
  gez(once, sonra, [])
  return alanlar.sort()
}

// F2-16a: Sıra listelerini kayıt nesneleriyle eşitler (birleştirme ve seçimden sonra): nesnede olmayan kimlik çıkar,
// tekrarlar atılır, listede olmayan kayıt sona eklenir (hiçbir kayıt kaybolmaz). Nesneyle eşleşmeyen listede yalnızca
// tekrarlar atılır. Girdiyi değiştirmez.
export function siraListeleriniDuzelt(veri: unknown): unknown {
  if (Array.isArray(veri)) return veri.map(siraListeleriniDuzelt)
  if (!duzNesne(veri)) return veri
  const sonuc: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(veri)) sonuc[k] = siraListeleriniDuzelt(v)
  for (const [k, n] of Object.entries(SIRA_LISTELERI)) {
    const l = sonuc[k]
    if (!Array.isArray(l) || !l.every((x) => typeof x === 'string')) continue
    if (n === null) {
      sonuc[k] = [...new Set(l as string[])]
      continue
    }
    const nesne = sonuc[n]
    if (!duzNesne(nesne)) continue
    const s = [...new Set((l as string[]).filter((x) => Object.hasOwn(nesne, x)))]
    sonuc[k] = [...s, ...Object.keys(nesne).filter((x) => !s.includes(x)).sort()]
  }
  return sonuc
}

// F2-16a: Bir kayıt ucunun atalarından (kendisi dahil) ekleme zamanları: kimliğin listede ya da nesnede göründüğü
// en düşük revizyonlu kaydın tarihi.
function eklemeZamaniBul(sonuc: BolumOkumaSonucu, uclar: { esas: string; dal: string }): EklemeZamani {
  const atalar = (ad: string): Kayit[] => {
    const gorulen = new Set<string>()
    const sira = [ad]
    const kayitlar: Kayit[] = []
    while (sira.length > 0) {
      const a = sira.pop()!
      if (gorulen.has(a)) continue
      gorulen.add(a)
      const k = sonuc.kayitlar.get(a)?.kayit
      if (k === undefined) continue
      kayitlar.push(k)
      sira.push(...k.dayanak)
    }
    return kayitlar
  }
  const ata = { esas: atalar(uclar.esas), dal: atalar(uclar.dal) }
  const degerAl = (veri: unknown, yol: string[]): unknown => yol.reduce<unknown>((x, k) => (duzNesne(x) && Object.hasOwn(x, k) ? x[k] : undefined), veri)
  return (taraf, listeYolu, nesneYolu, kimlik) => {
    let ilk: Kayit | undefined // en düşük revizyonlu (F2-16d: tarihe göre aranmaz, bilgisayarların saati farklı olabilir)
    for (const k of ata[taraf]) {
      const var_ = nesneYolu === null ? (degerAl(k.veri, listeYolu) as unknown[] | undefined)?.includes?.(kimlik) === true : (() => {
        const n = degerAl(k.veri, nesneYolu)
        return duzNesne(n) && Object.hasOwn(n, kimlik)
      })()
      if (var_ && (ilk === undefined || k.n < ilk.n || (k.n === ilk.n && k.tarih < ilk.tarih))) ilk = k
    }
    return ilk?.tarih
  }
}

// F2-16d: Görevler bölümünde görevlerin eklendiği kayıtlar: iki ucun ve atalarının içinde en düşük revizyonlusu (tarihe
// göre aranmaz: saati geri kalmış bir bilgisayarın birleşik kaydı, görevin eklendiği kayıttan eski görünebilir).
function gorevEklemeBilgisi(sonuc: BolumOkumaSonucu, ortaklar: unknown[], uclar: string[]): GorevEklemeBilgisi {
  const ilk = new Map<string, { zaman: string; n: number; no: number }>()
  for (const ad of new Set(uclar.flatMap((u) => [u, ...atalar(sonuc, u)]))) {
    const { tarih, n, veri } = sonuc.kayitlar.get(ad)!.kayit
    for (const [k, no] of gorevNumaralari(veri) ?? []) {
      const o = ilk.get(k)
      if (o === undefined || n < o.n || (n === o.n && (tarih < o.zaman || (tarih === o.zaman && no < o.no)))) ilk.set(k, { zaman: tarih, n, no })
    }
  }
  const ortakGorevler = ortaklar.map(gorevNumaralari)
  return {
    ortaktaVar: (k) => ortakGorevler.length > 0 && ortakGorevler.every((g) => g?.has(k) === true),
    zaman: (k) => ilk.get(k)?.zaman ?? '',
    ilkNo: (k) => ilk.get(k)?.no
  }
}

// F2-16c: Çakışan alana seçilen değeri yazar. Alan bir açıklama kutusunun güncel haliyse (yanında gecmis listesi varsa)
// seçilmeyen açıklama kutunun geçmişine eklenir.
function secileniYaz(veri: unknown, yol: string[], secilen: unknown, secilmeyen: unknown): unknown {
  const sonuc = alanaYaz(veri, yol, secilen)
  if (yol.at(-1) !== 'deger' || !(aciklamaMi(secilen) || aciklamaMi(secilmeyen))) return sonuc
  const kutu = yol.slice(0, -1).reduce<unknown>((x, k) => (duzNesne(x) ? x[k] : undefined), sonuc)
  if (!duzNesne(kutu) || !Array.isArray(kutu.gecmis) || !kutu.gecmis.every(aciklamaMi)) return sonuc
  return alanaYaz(sonuc, [...yol.slice(0, -1), 'gecmis'], aciklamaGecmisiBirlestir([kutu.gecmis, aciklamaMi(secilmeyen) ? [secilmeyen] : []], secilen))
}

// F2-24 (DEN-110): Aynı programın eski bir kayda (ortak) dayanarak yaptığı değişikliği (yeni), o kaydın üzerine aynı
// programın sonradan yazdığı ya da beklettiği kaydın (esas) üstüne uygular. Alan alan üç yönlü birleştirilir:
// yeni'nin değiştirmediği alanlarda esas'taki değişiklik kalır; ikisi aynı alanı farklı değiştirdiyse yeni'nin değeri
// alınır (aynı kullanıcının son değişikliği). Liste kuralları (F2-16a) aynen geçerlidir; sonunda sıra listeleri
// kayıtlarla eşitlenir. Başka bir bilgisayarın kaydı için kullanılmaz (orada çakışma ve soru kuralları geçerlidir).
export function ustuneBirlestir(ortak: unknown, esas: unknown, yeni: unknown): unknown {
  let { birlesik, cakismalar, bitir } = sutunlarlaBirlestir([ortak], esas, yeni)
  for (const c of cakismalar) birlesik = secileniYaz(birlesik, c.yol, c.dalDeger, c.esasDeger)
  birlesik = bitir(birlesik)
  const [ortakta, esasta] = [gorevNumaralari(ortak), gorevNumaralari(esas)]
  // F2-16d: eski ekrandan eklenen görev, bu arada kaydedilmiş görevden sonra eklenmiş sayılır
  birlesik = gorevNumaralariniAyir(birlesik, { ortaktaVar: (k) => ortakta?.has(k) === true, zaman: (k) => (esasta?.has(k) === true ? '0' : '1'), ilkNo: () => undefined })
  return siraListeleriniDuzelt(birlesik)
}

// F1-12: Kullanıcı seçimiyle yapılan birleştirmede seçilmeyen değerler (geçmişe yazılır).
export interface SecilmeyenDeger {
  alan: string
  ortakDeger: unknown // ortak dayanaktaki değer (bilinmiyorsa undefined)
  deger: unknown // seçilmeyen taraftaki değer
}

export type BirlestirmeSonucu =
  | { durum: 'birleştirildi'; ad: string; kayit: Kayit; secilmeyenler: SecilmeyenDeger[] }
  | { durum: 'soru gerekiyor'; cakismalar: AyniAlanCakismasi[] }
  | GuncellemeGerekiyor // F1-13: bölüm programdan yeni şemalı; hiçbir şey yazılmaz
  | BakimModu // F1-22: bakım açık; hiçbir şey yazılmaz

export interface BirlestirmeAyarlari extends KayitYazmaAyarlari {
  tarih?: Date
  programSemasi?: number // testte değiştirilebilir (varsayılan VERI_SEMA_SURUMU)
}

export type Secim = 'esas' | 'dal'
export type Secimler = Record<string, Secim> // alan → hangi tarafın değeri alınacak

// Verinin içinde yolu verilen alana değer yazar; değer undefined ise alanı siler (o tarafta alan silinmişti).
function alanaYaz(veri: unknown, yol: string[], deger: unknown): unknown {
  if (yol.length === 0) return deger
  const kopya: Record<string, unknown> = duzNesne(veri) ? { ...veri } : {}
  const [ilk, ...kalan] = yol
  const yeni = alanaYaz(kopya[ilk], kalan, deger)
  if (yeni === undefined) delete kopya[ilk]
  else kopya[ilk] = yeni
  return kopya
}

// F2-25 (MIM-54): Birleştirmeyi hazırlar, yazmaz: birleşik kaydı ve seçilmeyen değerleri döndürür (program kaydı kendi
// merkezi yazma işleviyle yazar). Çakışma varsa ve seçim verilmediyse "soru gerekiyor"; eksik, fazla ya da geçersiz
// seçimde hata verir. Bakım denetimi yapılmaz (yazan taraf yapar).
export type BirlestirmeHazirligi =
  | { durum: 'hazır'; kayit: Kayit; secilmeyenler: SecilmeyenDeger[] }
  | { durum: 'soru gerekiyor'; cakismalar: AyniAlanCakismasi[] }
  | GuncellemeGerekiyor

export function birlestirmeyiHazirla(sonuc: BolumOkumaSonucu, esasAd: string, dalAd: string, secimler: Secimler | null, ayar: Omit<BirlestirmeAyarlari, keyof KayitYazmaAyarlari> = {}): BirlestirmeHazirligi {
  const guncelleme = semaDenetimi(sonuc, ayar.programSemasi)
  if (guncelleme !== null) return guncelleme
  const { adaylar } = ortakDayanak(sonuc, esasAd, dalAd) // ad bölümde yoksa hata verir; aday yoksa ortak değer bilinmez
  const esas = sonuc.kayitlar.get(esasAd)!.kayit
  const dal = sonuc.kayitlar.get(dalAd)!.kayit
  const ortaklar = adaylar.map((a) => sonuc.kayitlar.get(a)!.kayit.veri)
  let { birlesik, cakismalar, bitir } = sutunlarlaBirlestir(ortaklar, esas.veri, dal.veri, eklemeZamaniBul(sonuc, { esas: esasAd, dal: dalAd }))
  const secilmeyenler: SecilmeyenDeger[] = []

  if (cakismalar.length > 0) {
    if (secimler === null) return { durum: 'soru gerekiyor', cakismalar }
    const beklenen = new Set(cakismalar.map((c) => c.alan))
    const eksik = [...beklenen].filter((a) => !Object.hasOwn(secimler, a))
    const fazla = Object.keys(secimler).filter((a) => !beklenen.has(a))
    if (eksik.length > 0) throw new Error(`Seçim eksik: ${eksik.join(', ')}`)
    if (fazla.length > 0) throw new Error(`Çakışmayan alan için seçim verildi: ${fazla.join(', ')}`)
    for (const c of cakismalar) {
      const secim = secimler[c.alan]
      if (secim !== 'esas' && secim !== 'dal') throw new Error(`Geçersiz seçim: ${c.alan} = ${String(secim)}`)
    }
    for (const c of cakismalar) {
      const secim = secimler[c.alan]
      const [secilen, secilmeyen] = secim === 'esas' ? [c.esasDeger, c.dalDeger] : [c.dalDeger, c.esasDeger]
      birlesik = secileniYaz(birlesik, c.yol, secilen, secilmeyen)
      secilmeyenler.push({ alan: c.alan, ortakDeger: c.ortakDeger, deger: secilmeyen })
    }
  }

  birlesik = bitir(birlesik) // F3-28: seçimden sonra (tutulan sütun hücreleriyle döner)
  birlesik = gorevNumaralariniAyir(birlesik, gorevEklemeBilgisi(sonuc, ortaklar, [esasAd, dalAd])) // F2-16d: seçimden sonra (tutulan görev de numarasını alır)
  birlesik = siraListeleriniDuzelt(birlesik) // F2-16a: seçimden sonra listeler kayıtlarla eşitlenir
  const enYuksekN = Math.max(...[...sonuc.kayitlar.values()].map((o) => o.kayit.n))
  const kayit: Kayit = {
    sema: VERI_SEMA_SURUMU,
    bolum: sonuc.bolum,
    n: enYuksekN + 1,
    dayanak: [esasAd, dalAd],
    tarih: (ayar.tarih ?? new Date()).toISOString(),
    veri: birlesik,
    degisenAlanlar: farkliAlanlar(esas.veri, birlesik) // esasa göre; dal ucundan gelen değişiklikler
  }
  return { durum: 'hazır', kayit, secilmeyenler }
}

// Ortak işlem: üç yönlü birleştirir; çakışmalar varsa ve seçim verilmediyse kayıt yazmadan "soru gerekiyor" döner.
async function birlestirVeYaz(
  klasor: string,
  sonuc: BolumOkumaSonucu,
  esasAd: string,
  dalAd: string,
  secimler: Secimler | null,
  ayar: BirlestirmeAyarlari
): Promise<BirlestirmeSonucu> {
  const bakim = await bakimDenetimi(ayar)
  if (bakim !== null) return bakim
  const h = birlestirmeyiHazirla(sonuc, esasAd, dalAd, secimler, ayar)
  if (h.durum !== 'hazır') return h
  const ad = await kayitYaz(klasor, h.kayit, ayar)
  return { durum: 'birleştirildi', ad, kayit: h.kayit, secilmeyenler: h.secilmeyenler }
}

// Esas ile dal ucunu birleştirir. Farklı alanlar değiştiyse birleşik kaydı yazar ve adını döndürür. Aynı alan
// çakışmasında iki değeri taşıyan "soru gerekiyor" sonucu döner ve hiçbir şey yazılmaz. Ortak dayanak yoksa ya da birden
// fazlaysa ortak değeri bilinmeyen alanlar F1-09a kuralıyla birleşir.
export async function otomatikBirlestir(
  klasor: string,
  sonuc: BolumOkumaSonucu,
  esasAd: string,
  dalAd: string,
  ayar: BirlestirmeAyarlari = {}
): Promise<BirlestirmeSonucu> {
  return birlestirVeYaz(klasor, sonuc, esasAd, dalAd, null, ayar)
}

// F1-09: Kullanıcının seçimiyle birleştirir. Her çakışan alan için "esas" ya da "dal" verilmelidir; eksik, fazla ya da
// geçersiz seçimde hiçbir şey yazılmadan hata verir. Çakışmayan alanlar otomatik birleştirmedeki gibi birleşir.
export async function secimleBirlestir(
  klasor: string,
  sonuc: BolumOkumaSonucu,
  esasAd: string,
  dalAd: string,
  secimler: Secimler,
  ayar: BirlestirmeAyarlari = {}
): Promise<BirlestirmeSonucu> {
  return birlestirVeYaz(klasor, sonuc, esasAd, dalAd, secimler, ayar)
}
