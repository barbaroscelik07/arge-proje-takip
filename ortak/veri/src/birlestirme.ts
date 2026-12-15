import { isDeepStrictEqual } from 'node:util'
import type { BolumOkumaSonucu } from './bolumOkuma'
import { VERI_SEMA_SURUMU, type Kayit } from './kayitDosyasi'
import { kayitYaz, type KayitYazmaAyarlari } from './kayitYazma'
import { ortakDayanak } from './ortakDayanak'

// F1-08: Otomatik birleştirme (TASARIM.md "Kilitsiz kayıt yöntemi" 5, "Faz 1 öncesi kararlar" 5; DENETIM D3–D4).
// Çakışan iki kayıt (esas ve bir dal ucu) en yakın ortak dayanaklarına göre alan alan karşılaştırılır (üç yönlü).
// Alan: veri nesnesinin içindeki her yol (ör. "sorumlu.ad"); düz nesnelerin içine inilir, diziler (tablolar) ve düz
// değerler tek alan sayılır. Bir alanı yalnızca bir taraf değiştirdiyse o değişiklik alınır; iki taraf aynı değeri
// verdiyse o alınır. İki taraf aynı alanı farklı değiştirdiyse otomatik birleştirme yapılmaz ("soru gerekiyor";
// iki değerin taşınması ve seçimin uygulanması F1-09'dadır). Ortak dayanak yoksa (zincir kopuk ya da çapraz
// birleştirme, F1-07) otomatik birleştirme yapılmaz. Birleşik kayıt iki dayanak taşır: [esas, dal ucu].

const YOK = Symbol('yok') // alan bu tarafta yok (silinmiş ya da hiç eklenmemiş)
type Deger = unknown

function duzNesne(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype
}

const esit = (a: Deger, b: Deger): boolean => (a === YOK || b === YOK ? a === b : isDeepStrictEqual(a, b))

export interface AyniAlanCakismasi {
  alan: string
  ortakDeger: unknown // ortak dayanaktaki değer (yoksa undefined)
  esasDeger: unknown
  dalDeger: unknown
}

export interface UcYonluSonuc {
  birlesik: unknown // çakışma yoksa birleşik veri; varsa çakışan alanlarda esasın değeri durur
  cakismalar: AyniAlanCakismasi[]
}

// Üç yönlü birleştirme (dosya işlemi yok).
export function ucYonluBirlestir(ortak: unknown, esas: unknown, dal: unknown): UcYonluSonuc {
  const cakismalar: AyniAlanCakismasi[] = []

  function birlestir(o: Deger, e: Deger, d: Deger, yol: string[]): Deger {
    if (esit(e, d)) return e
    if (esit(o, e)) return d // yalnızca dal değiştirdi
    if (esit(o, d)) return e // yalnızca esas değiştirdi
    if (duzNesne(o) && duzNesne(e) && duzNesne(d)) {
      const sonuc: Record<string, unknown> = {}
      const anahtarlar = new Set([...Object.keys(e), ...Object.keys(d), ...Object.keys(o)])
      for (const k of anahtarlar) {
        const al = (x: Record<string, unknown>): Deger => (Object.hasOwn(x, k) ? x[k] : YOK)
        const v = birlestir(al(o), al(e), al(d), [...yol, k])
        if (v !== YOK) sonuc[k] = v
      }
      return sonuc
    }
    const disari = (x: Deger): unknown => (x === YOK ? undefined : x)
    cakismalar.push({ alan: yol.join('.'), ortakDeger: disari(o), esasDeger: disari(e), dalDeger: disari(d) })
    return e
  }

  return { birlesik: birlestir(ortak, esas, dal, []), cakismalar }
}

// İki verinin farklı olduğu alanlar (değişen alanlar listesi için).
export function farkliAlanlar(once: unknown, sonra: unknown): string[] {
  const alanlar: string[] = []
  function gez(a: Deger, b: Deger, yol: string[]): void {
    if (esit(a, b)) return
    if (duzNesne(a) && duzNesne(b)) {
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

export type BirlestirmeSonucu =
  | { durum: 'birleştirildi'; ad: string; kayit: Kayit }
  | { durum: 'soru gerekiyor'; alanlar: string[] }
  | { durum: 'ortak dayanak yok'; adaylar: string[] }

export interface BirlestirmeAyarlari extends KayitYazmaAyarlari {
  tarih?: Date
}

// Esas ile dal ucunu birleştirir. Farklı alanlar değiştiyse birleşik kaydı yazar ve adını döndürür; aynı alan
// çakışması ya da ortak dayanak yoksa hiçbir şey yazmaz.
export async function otomatikBirlestir(
  klasor: string,
  sonuc: BolumOkumaSonucu,
  esasAd: string,
  dalAd: string,
  ayar: BirlestirmeAyarlari = {}
): Promise<BirlestirmeSonucu> {
  const { ortak, adaylar } = ortakDayanak(sonuc, esasAd, dalAd) // ad bölümde yoksa hata verir
  if (ortak === null) return { durum: 'ortak dayanak yok', adaylar }
  const esas = sonuc.kayitlar.get(esasAd)!.kayit
  const dal = sonuc.kayitlar.get(dalAd)!.kayit
  const { birlesik, cakismalar } = ucYonluBirlestir(sonuc.kayitlar.get(ortak)!.kayit.veri, esas.veri, dal.veri)
  if (cakismalar.length > 0) return { durum: 'soru gerekiyor', alanlar: cakismalar.map((c) => c.alan) }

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
  const ad = await kayitYaz(klasor, kayit, ayar)
  return { durum: 'birleştirildi', ad, kayit }
}
