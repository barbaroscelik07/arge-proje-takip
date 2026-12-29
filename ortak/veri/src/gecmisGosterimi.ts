import { isDeepStrictEqual } from 'node:util'
import { farkliAlanlar, SIRA_LISTELERI, sutunHucreleriyle, sutunKaydiMi, type SecilmeyenDeger } from './birlestirme'
import { COP_BOLUMU, copBilgisi } from './copKutusu'
import type { GecmisGirisi } from './gecmis'
import { degerYazisi, gorunenAlan, type GorunenAlan, type KartSekmesi } from './gorunenAd'

// F2-43a: Geçmiş girişinin ekranda görünecek hali (TASARIM.md "Dokümanlar ve Geçmiş sekmeleri" → Geçmiş sekmesi).
// Değişiklik yapılırken hazırlanıp girişle birlikte saklanır; böylece alan sonradan yeniden adlandırılsa ya da silinse de
// eski giriş, değişikliğin yapıldığı andaki adla görünür. Girişler (GecmisGirisi) kaydın değişen her alanı için ayrıdır ve
// olduğu gibi kalır; ekranda her değişiklik bir kez görünsün diye bir girişin gösterimi boş ([]) olabilir:
// - Satır eklenip silinince kendiliğinden değişen sıra listesi ayrıca gösterilmez. Yalnızca sıra değiştiyse tek satırdır.
// - Açıklama kutusunun "Önceki açıklamalar" listesi ayrıca gösterilmez; önceki açıklama zaten önceki değerdir.
// - Birleşik kayıtta, öteki dalın kendi kaydıyla geçmişe girmiş değişiklikler yinelenmez. Yanıtlanan soru tek satırdır.
export type GecmisTuru = 'değişti' | 'eklendi' | 'silindi' | 'çakışma çözüldü' | 'sıra değişti'

export interface GecmisGosterimi {
  tur: GecmisTuru
  sekme: KartSekmesi
  bolum: string | null
  satir: string | null // değişen alanın satırı ya da görevi; ekleme ve silmede null (özetin başında yazar)
  alan: string
  onceki: string // boş değer ''; çakışmada seçilmeyen değer
  yeni: string // çakışmada seçilen değer
}

export interface GosterimBaglami {
  bagli?: Record<string, unknown> // adı geçen öteki dosyaların verisi (BAGLI_DOSYALAR)
  dalVerisi?: unknown // birleşik kayıtta öteki dalın verisi
}

type Yol = string[]
type Nesne = Record<string, unknown>
const nesneMi = (v: unknown): v is Nesne => typeof v === 'object' && v !== null && !Array.isArray(v)
// Kimlik → kayıt nesneleri: bunların altındaki kayıt eklenir ve silinir.
const KAYIT_NESNELERI = new Set(['bilgiBolumleri', 'dokumanlar', ...Object.values(SIRA_LISTELERI).filter((x) => x !== null)])

export function yoldakiDeger(veri: unknown, yol: readonly string[]): unknown {
  return yol.reduce<unknown>((x, k) => (nesneMi(x) && Object.hasOwn(x, k) ? x[k] : undefined), veri)
}
// F3-28: Tablo sütunu hücreleriyle birlikte tek kayıttır: eklenmesi ve silinmesi tek satırdır, içindeki değerler özette yazar.
const kayitDegeri = (veri: unknown, yol: Yol): unknown => (sutunKaydiMi(yol) ? sutunHucreleriyle(veri, yol) : yoldakiDeger(veri, yol))
function sutunuylaDegisti(onceki: unknown, yeni: unknown, yol: Yol): boolean {
  if (yol.at(-3) !== 'satirlar') return false
  const sutun = [...yol.slice(0, -3), 'sutunlar', yol.at(-1)!]
  return (yoldakiDeger(onceki, sutun) === undefined) !== (yoldakiDeger(yeni, sutun) === undefined)
}
const altinda = (ust: Yol, yol: Yol): boolean => ust.length <= yol.length && ust.every((k, i) => k === yol[i])

// Kayıt nesnesinin kendisi eklendiyse ya da silindiyse (ör. boş dosyaya ilk satır) içindeki her kayıt ayrı yoldur.
function yollariAc(yol: Yol, onceki: unknown, yeni: unknown): Yol[] {
  const [a, b] = [yoldakiDeger(onceki, yol), yoldakiDeger(yeni, yol)]
  if (!KAYIT_NESNELERI.has(yol.at(-1)!) || KAYIT_NESNELERI.has(yol.at(-2) ?? '')) return [yol]
  if (a === undefined && nesneMi(b)) return Object.keys(b).map((k) => [...yol, k])
  if (b === undefined && nesneMi(a)) return Object.keys(a).map((k) => [...yol, k])
  return [yol]
}

const farklar = (a: unknown, b: unknown): Yol[] => farkliAlanlar(a, b).map((x) => x.split('.')).flatMap((y) => yollariAc(y, a, b))

// Ortak kayıtların sırası değişti mi (yalnızca eklenen ve silinenler sıra değişikliği sayılmaz).
function siraDegisti(a: unknown, b: unknown): boolean {
  if (!Array.isArray(a) || !Array.isArray(b)) return false
  return !isDeepStrictEqual(a.filter((k) => b.includes(k)), b.filter((k) => a.includes(k)))
}

// İki sıranın yalnızca değişen kısmı: baştaki ve sondaki aynı kayıtlar yazılmaz (ör. 32 görevden 4'ü).
function yeriDegisenler(a: string[], b: string[]): [string[], string[]] {
  let [x, y] = [a.filter((k) => b.includes(k)), b.filter((k) => a.includes(k))]
  while (x[0] === y[0]) [x, y] = [x.slice(1), y.slice(1)]
  while (x.at(-1) === y.at(-1)) [x, y] = [x.slice(0, -1), y.slice(0, -1)]
  return [x, y]
}

const SAYI_YA_DA_TARIH = /^[\d.,/ ]+$/
// Kaydın dolu alanlarının kısa özeti. Tek başına anlaşılmayan değerin (tarih, sayı, Var / Yok) önüne alanın adı yazılır.
function ozet(g: GorunenAlan, kayit: unknown): string {
  const etiketli = ['Bölüm', 'Etkin madde', 'Tablo', 'Sütun'].includes(g.alan) // alanları kullanıcı belirler
  return (g.parcalar?.(kayit) ?? [])
    .map(({ ad, yazi }) => {
      const y = yazi.replace(/\s*\n\s*/g, ', ')
      return ad !== 'Görev no' && (etiketli || SAYI_YA_DA_TARIH.test(y) || /^(Var|Yok)\b/.test(y)) ? `${ad}: ${y}` : y
    })
    .join(' · ')
}

function degerinYazisi(g: GorunenAlan, v: unknown): string {
  if (g.parcalar !== undefined) return v === undefined || v === null ? '(silindi)' : ozet(g, v)
  if (nesneMi(v) && 'metin' in v && 'tarih' in v) return degerYazisi(v.metin) // açıklama kutusu: girişin kendi tarihi var
  return g.yazi(v)
}

function gosterim(dosya: string, yol: Yol, onceki: unknown, yeni: unknown, bagli: Record<string, unknown>): GecmisGosterimi[] {
  const [a, b] = [kayitDegeri(onceki, yol), kayitDegeri(yeni, yol)]
  const son = yol.at(-1)!
  if (sutunuylaDegisti(onceki, yeni, yol)) return []
  // F4-29: kaydı ilk yazıda oluşan (ya da geri alınca kalkan) açıklama kutusu: eklenen bir alan değil, yazısı değişen kutudur
  if (yol.at(-2) === 'alanlar' && (a === undefined) !== (b === undefined) && nesneMi(a ?? b) && ((a ?? b) as Nesne).tur === 'aciklama') return gosterim(dosya, [...yol, 'deger'], onceki, yeni, bagli)
  const siraMi = Object.hasOwn(SIRA_LISTELERI, son)
  if (siraMi && !siraDegisti(a, b)) return []
  if (son === 'gecmis' && yoldakiDeger(yeni ?? onceki, [...yol.slice(0, -1), 'deger']) !== undefined) return []
  const g = gorunenAlan(dosya, yol, { ...bagli, [dosya]: yeni }, onceki)
  const yer = { sekme: g.sekme, bolum: g.bolum }
  const kayit = KAYIT_NESNELERI.has(yol.at(-2) ?? '') && (nesneMi(a) || nesneMi(b))
  if (kayit && a === undefined) return [{ tur: 'eklendi', ...yer, satir: null, alan: g.alan, onceki: '', yeni: ozet(g, b) || g.yazi(b) }]
  if (kayit && b === undefined) return [{ tur: 'silindi', ...yer, satir: null, alan: g.alan, onceki: ozet(g, a) || g.yazi(a), yeni: '' }]
  const [eski, sonraki] = siraMi ? yeriDegisenler(a as string[], b as string[]) : [a, b]
  const s: GecmisGosterimi = { tur: siraMi ? 'sıra değişti' : 'değişti', ...yer, satir: g.satir, alan: g.alan, onceki: degerinYazisi(g, eski), yeni: degerinYazisi(g, sonraki) }
  return s.onceki === '' && s.yeni === '' ? [] : [s]
}

// Bir kaydın değişen alanlarının gösterimleri (alan → satırlar) ve yanıtlanan soruların gösterimleri.
export function gecmisGosterimleri(
  dosya: string,
  degisenAlanlar: readonly string[],
  onceki: unknown,
  yeni: unknown,
  secilmeyenler: readonly SecilmeyenDeger[] = [],
  { bagli = {}, dalVerisi }: GosterimBaglami = {}
): { alanlar: Map<string, GecmisGosterimi[]>; sorular: Map<string, GecmisGosterimi[]> } {
  const sorulan = secilmeyenler.map((s) => s.alan.split('.'))
  const dalFarki = dalVerisi === undefined ? null : farklar(dalVerisi, yeni)
  const alaninki = (yol: Yol): GecmisGosterimi[] => {
    if (sorulan.some((s) => altinda(s, yol) || altinda(yol, s))) return []
    if (dalFarki === null) return gosterim(dosya, yol, onceki, yeni, bagli)
    if (Object.hasOwn(SIRA_LISTELERI, yol.at(-1)!) && !siraDegisti(yoldakiDeger(dalVerisi, yol), yoldakiDeger(yeni, yol))) return []
    if (dalFarki.some((d) => altinda(d, yol))) return gosterim(dosya, yol, onceki, yeni, bagli) // iki daldan da farklı
    // Kayıt öteki daldan geldi; birleştirme içinde bir şey değiştirdiyse (ör. görev numarası) yalnızca o gösterilir.
    return dalFarki.filter((d) => altinda(yol, d)).flatMap((d) => gosterim(dosya, d, dalVerisi, yeni, bagli))
  }
  const alanlar = new Map(degisenAlanlar.map((alan) => [alan, yollariAc(alan.split('.'), onceki, yeni).flatMap(alaninki)]))
  const sorular = new Map(
    secilmeyenler.map((s) => {
      const yol = s.alan.split('.')
      const g = gorunenAlan(dosya, yol, { ...bagli, [dosya]: yeni }, dalVerisi === undefined ? onceki : yoldakiDeger(onceki, yol) === undefined ? dalVerisi : onceki)
      return [s.alan, [{ tur: 'çakışma çözüldü' as const, sekme: g.sekme, bolum: g.bolum, satir: g.satir, alan: g.alan, onceki: degerinYazisi(g, s.deger), yeni: degerinYazisi(g, kayitDegeri(yeni, yol)) }]]
    })
  )
  return { alanlar, sorular }
}

// F3-23: İki kişi projeyi aynı anda çöp kutusuna taşıdıysa (ya da geri yüklediyse) bu tek işlemdir: arada karşıtı olmayan
// ikinci giriş gösterilmez.
function yinelenenTasimasiz(girisler: readonly GecmisGirisi[]): readonly GecmisGirisi[] {
  const cop = girisler.filter((g) => g.bolum === COP_BOLUMU && g.secilmeyen !== true).sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0))
  const yinelenen = new Set(cop.filter((g, i) => i > 0 && copBilgisi({ cop: g.yeni })?.copte === copBilgisi({ cop: cop[i - 1].yeni })?.copte))
  return yinelenen.size === 0 ? girisler : girisler.filter((g) => !yinelenen.has(g))
}

// Geçmiş sekmesinin satırı. Eski biçimde yazılmış girişte (gösterimi yok) yalnızca zaman ve değerler vardır; adı ve türü
// boştur, etiketsiz gösterilir.
export type GecmisSatiri = { kimlik: string; tarih: string } & (GecmisGosterimi | { tur: null; sekme: null; bolum: null; satir: null; alan: ''; onceki: string; yeni: string })

export function gecmisSatirlari(girisler: readonly GecmisGirisi[]): GecmisSatiri[] {
  return yinelenenTasimasiz(girisler).flatMap((g): GecmisSatiri[] => {
    if (Array.isArray(g.gosterim)) return g.gosterim.map((s, i) => ({ kimlik: `${g.kimlik}|${i}`, tarih: g.tarih, ...s }))
    return [{ kimlik: g.kimlik, tarih: g.tarih, tur: null, sekme: null, bolum: null, satir: null, alan: '', onceki: degerYazisi(g.onceki), yeni: degerYazisi(g.yeni) }]
  })
}
