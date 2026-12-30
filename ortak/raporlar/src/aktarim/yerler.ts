import { DURUM_KUTUSU_ADLARI, ETKIN_MADDE_METINLERI, type DurumKutusu, type EtkinMaddeMetni } from '../../../veri/src/index.js'
import { ayniMiktar } from './durumAlanlari.js'
import { URETICI_BELIRTILMEMIS } from './genel.js'
import { adAnahtari } from './malzeme.js'
import type { AktarimMenseiKarti, AktarimNotu, AktarimProjesi } from './model.js'
import { miktarOku, tarihOku } from './yardimci.js'

// F4-32: Notların programdaki yeri (TASARIM "'Excel'den aktarılan notlar'ın yerlerine taşınması" 6–9). Etiketi belli
// notun yeri okunurken yazılır ("yer"); serbest satırların yeri burada bulunur. Kuşkuda not notlarda kalır.

const sozcukler = (metin: string): string[] => adAnahtari(metin).split(/[^\p{L}\d]+/u).filter((x) => x !== '')
// Ad, metnin içinde tam sözcüklerle ve aynı sırada geçiyor mu.
export function adiGeciyor(metin: string, ad: string): boolean {
  const [m, a] = [sozcukler(metin), sozcukler(ad)]
  return a.length > 0 && m.some((_, i) => a.every((s, j) => m[i + j] === s))
}

// ---------------------------------------------------------------- "GENEL NOTLAR / AÇIKLAMALAR" satırları

const GENEL_NOTLAR = /^GENEL NOTLAR/
const FARMAKOPE = /farmakop[ei]|monograf|analitik meto[td]/ // adAnahtari yazılışıyla
const FARMAKOPE_KISALTMASI = /(?<![\p{L}\d])(?:EP|USP|BP|JP|Ph\.?\s?Eur\.?)(?![\p{L}\d])/gu
// Kısaltmadan sonra patent numarası (en az altı rakam): "EP 1234567", "USP 6,123,456", "EP patent no: 1 234 567".
const NUMARA = /^[\s:.-]*(?:patent\p{L}*[\s:.-]*)?(?:no[\s:.-]*)?(\d(?:[\d., ]*\d)?)/iu
const MSDS = /(?<![\p{L}\d])MSDS(?![\p{L}\d])/u
// "SDS" çözünme ortamındaki yüzey etkin madde de olabilir ("%1 SDS içeren ortam"); öyle görünüyorsa sayılmaz.
const SDS = /(?<![\p{L}\d])SDS(?![\p{L}\d])/u
const SDS_ORTAMI = /%|dissol|disol|cozunme|ortam/ // adAnahtari yazılışıyla

function farmakopeMi(satir: string): boolean {
  if (FARMAKOPE.test(adAnahtari(satir))) return true
  return [...satir.matchAll(FARMAKOPE_KISALTMASI)].some((m) => (NUMARA.exec(satir.slice(m.index + m[0].length))?.[1]?.replace(/\D/g, '').length ?? 0) < 6)
}

// Satırın gideceği etkin madde metni; iki işaret birden varsa ya da hiçbiri yoksa null.
export function genelNotYeri(satir: string): EtkinMaddeMetni | null {
  const ad = adAnahtari(satir)
  const msds = MSDS.test(satir) || ad.includes('guvenlik bilgi formu') || (SDS.test(satir) && !SDS_ORTAMI.test(ad))
  const farmakope = farmakopeMi(satir)
  return farmakope === msds ? null : farmakope ? 'farmakope_analitik_metot' : 'aciklama'
}

// ---------------------------------------------------------------- programda zaten olan bilgi

const SINIFLAR: Readonly<Record<string, string>> = { 1: 'i', 2: 'ii', 3: 'iii', 4: 'iv' }
const sinif = (metin: string): string | null => {
  const s = /^(?:bcs )?(?:(?:sinif|class) )?(iii|ii|iv|i|[1-4])$/.exec(sozcukler(metin).join(' '))?.[1]
  return s === undefined ? null : (SINIFLAR[s] ?? s)
}

// Yalnızca BCS sınıfını söyleyen satır ("BCS Class 3 moleküldür."; başında etkin maddenin adı olabilir).
function bcsKayitli(satir: string, p: AktarimProjesi): boolean {
  const kayitli = p.etkinMadde.bcs === null ? null : sinif(p.etkinMadde.bcs)
  if (kayitli === null) return false
  let s = sozcukler(satir)
  const ad = sozcukler(p.etkinMadde.api ?? '')
  if (ad.length > 0 && ad.every((x, i) => s[i] === x)) s = s.slice(ad.length)
  if (s.at(-1) === 'molekuldur') s = s.slice(0, -1)
  return /bcs|sinif|class/.test(s.join(' ')) && sinif(s.join(' ')) === kayitli
}

// Üretici satırındaki lot yazısı: içindeki bütün lot numaraları, miktarlar ve tarihler o üreticinin kaydında olmalı ve
// geriye başka yazı kalmamalı.
function lotlariKayitli(metin: string, kart: AktarimMenseiKarti): boolean {
  let kalan = adAnahtari(metin)
  const lotlar = [...kart.lotlar].sort((a, b) => (b.lot?.length ?? 0) - (a.lot?.length ?? 0)).filter((l) => {
    const lot = adAnahtari(l.lot ?? '')
    const yer = lot === '' ? -1 : kalan.search(new RegExp(`(?<![\\p{L}\\d])${lot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, 'u'))
    if (yer < 0) return false
    kalan = `${kalan.slice(0, yer)} | ${kalan.slice(yer + lot.length)}`
    return true
  })
  if (lotlar.length === 0) return false
  const tarihler = [kart.gelisTarihi, ...lotlar.map((l) => l.gelisTarihi)]
  kalan = kalan.replace(/\d{1,2}[.,/-]\d{1,2}[.,/-]\d{4}/g, (t) => (tarihler.includes(tarihOku(t)) ? '' : t))
  kalan = kalan.replace(/\d+(?:[.,]\d+)?\s*(?:kg|mg|gram|gr|g)(?![\p{L}\d])/gu, (m) => (lotlar.some((l) => l.miktar !== null && ayniMiktar(l.miktar, miktarOku(m)!)) ? '' : m))
  return !/[\p{L}\d]/u.test(kalan)
}

const GOREV_DURUMU = /^Görev (\d+) · .* · Durum$/

function kayitliMi(n: AktarimNotu, p: AktarimProjesi): boolean {
  if (n.yer?.tur === 'degerlendirme') return lotlariKayitli(n.metin, uretici(p, n.yer.uretici)!)
  const no = adAnahtari(n.metin) === 'gecikti' ? GOREV_DURUMU.exec(n.baslik)?.[1] : undefined // gecikmeyi program hesaplar
  return no !== undefined && p.gorevler.some((g) => String(g.no) === no && g.planlananBitis !== null)
}

// ---------------------------------------------------------------- yerleştirme

// Aynı adlı birden çok kart varsa (ör. üreticisi boş iki satır) hangisi olduğu bilinemez: undefined.
function uretici(p: AktarimProjesi, ad: string): AktarimMenseiKarti | undefined {
  const l = p.menseiKartlari.filter((k) => adAnahtari(k.uretici ?? URETICI_BELIRTILMEMIS) === adAnahtari(ad))
  return l.length === 1 ? l[0] : undefined
}

// Kartın adı değişince ya da başka kartla birleşince üretici notları da yeni ada bağlanır; yeni ad null ise yerleri silinir.
export function ureticiNotlariniTasi(notlar: AktarimNotu[], eskiAdlar: readonly string[], yeniAd: string | null): void {
  const eski = new Set(eskiAdlar.map(adAnahtari))
  for (const n of notlar) {
    if (n.yer?.tur !== 'degerlendirme' || !eski.has(adAnahtari(n.yer.uretici))) continue
    if (yeniAd === null) delete n.yer
    else n.yer = { ...n.yer, uretici: yeniAd }
  }
}

// Tek satırlık alanda yazı, var olanın yanına eklenir; aynı yazı oradaysa eklenmez.
export const yaninaEkle = (var_: string | null, yazi: string): string => (var_ === null || var_.trim() === '' ? yazi : adiGeciyor(var_, yazi) ? var_ : `${var_} · ${yazi}`)

// Yazıda ikinci bir etkin madde olabilir mi: "+", "/" ya da " ve "nin iki yanında da en az 4 harfli sözcük ("1 mg/2 mL" değil).
export function ikinciEtkinMaddeOlabilir(ad: string): boolean {
  const parcalar = ad.split(/[+/]| ve /iu)
  return parcalar.filter((x) => /\p{L}{4,}/u.test(x)).length > 1
}

// Etkin maddenin tuz ya da baz adı ("Etken A" iken "Etken A fumarat") API formuna yazılır. Cevaplar ve programdaki bilgiler
// işlendikten sonra çağrılır: ad, geçerli etkin maddenin adını içermelidir; ondan ya da dosyadaki addan uzunsa tuz adıdır.
export function tuzAdlariniYaz(p: AktarimProjesi, dosyadakiApi: string | null): void {
  const e = p.etkinMadde
  const uzunluk = (ad: string | null) => (ad === null ? Infinity : sozcukler(ad).length)
  const cift = new Set<string>()
  p.notlar = p.notlar.flatMap((n) => {
    const ad = n.etkinMaddeAdi
    if (ad === undefined || e.api === null || !adiGeciyor(ad, e.api) || uzunluk(ad) <= Math.min(uzunluk(e.api), uzunluk(dosyadakiApi))) return [n]
    if (ikinciEtkinMaddeOlabilir(ad)) {
      if (n.programdaki) return [n]
      if (cift.has(adAnahtari(ad))) return []
      cift.add(adAnahtari(ad))
      return [{ baslik: "Excel'deki etkin madde adı", metin: ad, kaynak: n.kaynak }]
    }
    e.formu = yaninaEkle(e.formu, ad)
    return []
  })
}

// Birden çok etkin madde kartı olan projede not, adı geçen tek karta gider; hiçbiri ya da birden çoğu geçiyorsa yeri yoktur
// (TASARIM 8). Tek kart varsa ada bakılmaz. Dosyadaki etkin madde programda yoksa yeni kart açılacaktır (kimliği null).
function etkinMaddeBul(metin: string, p: AktarimProjesi): string | null | undefined {
  const kartlar: Array<{ kimlik: string | null; ad: string }> = [...(p.etkinMaddeler ?? [])]
  if (kartlar.length <= 1) return null
  const api = p.etkinMadde.api
  if (api !== null && !kartlar.some((k) => adAnahtari(k.ad) === adAnahtari(api))) kartlar.push({ kimlik: null, ad: api })
  const gecen = kartlar.filter((k) => adiGeciyor(metin, k.ad))
  return gecen.length === 1 ? gecen[0]!.kimlik : undefined
}

// Önizlemenin son halindeki notların yerini belirler: yeri olan not "yer" taşır, olmayan notlarda kalır, programda aynısı
// kayıtlı olan "zatenVar"a ayrılır.
export function notlariYerlestir(p: AktarimProjesi): AktarimProjesi {
  const notlar: AktarimNotu[] = []
  const zatenVar: AktarimNotu[] = []
  const tekKart = (p.etkinMaddeler?.length ?? 0) <= 1
  for (const n of p.notlar.flatMap((x) => (GENEL_NOTLAR.test(x.baslik) ? satirlaraAyir(x) : [x]))) {
    const yersiz = (): AktarimNotu => { const { yer: _, ...kalan } = n; return kalan }
    let y = n.yer
    if (y?.tur === 'etkinMadde') {
      const etkinMadde = etkinMaddeBul(n.metin, p)
      y = etkinMadde === undefined ? undefined : { ...y, etkinMadde }
    } else if (y?.tur === 'degerlendirme') {
      const kart = uretici(p, y.uretici)
      y = kart === undefined ? undefined : { ...y, uretici: kart.uretici ?? URETICI_BELIRTILMEMIS }
    }
    const son: AktarimNotu = y === undefined ? yersiz() : { ...n, yer: y }
    if (kayitliMi(son, p) || (GENEL_NOTLAR.test(n.baslik) && y === undefined && tekKart && bcsKayitli(n.metin, p))) zatenVar.push(son)
    else notlar.push(son)
  }
  return { ...p, notlar: yersizleriBirlestir(notlar, p.notlar), ...(zatenVar.length > 0 ? { zatenVar } : {}) }
}

// Genel not hücresi satır satır: her satırın yeri ayrı bulunur, satırın kendisi değişmez ve bölünmez.
function satirlaraAyir(n: AktarimNotu): AktarimNotu[] {
  const etiket = n.baslik.split(' · ').slice(1).join(' · ') // "Etiket | yazı" satırı
  const satirlar = n.metin.split(/\r?\n/).filter((x) => x.trim() !== '')
  return satirlar.map((satir, i) => {
    const yazi = i === 0 && etiket !== '' ? `${etiket}: ${satir}` : satir
    const alan = genelNotYeri(yazi)
    return { ...n, metin: satir, ...(alan === null ? {} : { yer: { tur: 'etkinMadde' as const, alan, etkinMadde: null, yazi } }) }
  })
}

// Hiçbir satırının yeri bulunmayan genel not, dosyadaki gibi tek not olarak kalır.
function yersizleriBirlestir(notlar: AktarimNotu[], ilk: AktarimNotu[]): AktarimNotu[] {
  let sonuc = notlar
  for (const n of ilk) {
    if (!GENEL_NOTLAR.test(n.baslik) || !n.metin.includes('\n')) continue
    const parcalar = satirlaraAyir(n).map((s) => sonuc.find((x) => x.yer === undefined && x.baslik === s.baslik && x.metin === s.metin))
    if (parcalar.includes(undefined)) continue
    sonuc = sonuc.flatMap((x) => (x === parcalar[0] ? [{ ...x, metin: n.metin }] : parcalar.includes(x) ? [] : [x]))
  }
  return sonuc
}

// ---------------------------------------------------------------- önizleme

// Yeri olan notların, "Aktarılacak bilgiler"de gidecekleri yerde görünen halleri. Aynı yere gidenler tek yazıdır.
export function yerlesenler(p: AktarimProjesi) {
  const topla = <T>(sec: (y: NonNullable<AktarimNotu['yer']>) => T | undefined, ayrac: string): Map<T, string> => {
    const sonuc = new Map<T, string>()
    for (const { yer } of p.notlar) {
      const k = yer === undefined ? undefined : sec(yer)
      if (k !== undefined) sonuc.set(k, sonuc.has(k) ? `${sonuc.get(k)!}${ayrac}${yer!.yazi}` : yer!.yazi)
    }
    return sonuc
  }
  const kutular = topla((y) => (y.tur === 'kutu' ? y.kutu : undefined), '\n')
  const metinler = topla((y) => (y.tur === 'etkinMadde' ? `${y.alan}|${y.etkinMadde ?? ''}` : undefined), '\n')
  const degerlendirmeler = topla((y) => (y.tur === 'degerlendirme' ? adAnahtari(y.uretici) : undefined), ' · ')
  return {
    kutular: (Object.keys(DURUM_KUTUSU_ADLARI) as DurumKutusu[]).flatMap((k) => (kutular.has(k) ? [{ ad: DURUM_KUTUSU_ADLARI[k], yazi: `Excel'den: ${kutular.get(k)!}` }] : [])),
    metinler: [...metinler].map(([anahtar, yazi]) => {
      const [alan, kimlik] = anahtar.split('|')
      const kart = p.etkinMaddeler?.find((k) => k.kimlik === kimlik)
      const ad = ETKIN_MADDE_METINLERI.find((m) => m.kimlik === alan)!.ad
      return { ad: kart === undefined || p.etkinMaddeler!.length === 1 ? ad : `${ad} (${kart.ad})`, yazi }
    }).sort((a, b) => a.ad.localeCompare(b.ad, 'tr')),
    degerlendirme: (k: AktarimMenseiKarti): string | null => degerlendirmeler.get(adAnahtari(k.uretici ?? URETICI_BELIRTILMEMIS)) ?? null,
    degerlendirmeVar: degerlendirmeler.size > 0
  }
}

// Üretici satırındaki hücrenin Değerlendirme'ye yazılacak yazısı: sütunun adı, yazının kendisinden anlaşılmıyorsa eklenir.
export const degerlendirmeYazisi = (sutun: string, metin: string): string => (/^\d+\. sütun$|^Durum \/ Açıklama$/.test(sutun) ? metin : `${sutun}: ${metin}`)
