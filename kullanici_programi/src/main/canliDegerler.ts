import { isDeepStrictEqual } from 'node:util'
import { etkilenenOzetAlanlari, farkliAlanlar, tabloAlaniDegeri, tabloAlaniniDegistir, type BilgiDosyasiVerisi, type ProjeOzeti } from '@arge/veri'
import type { DegisiklikIstegi, HucreDegisikligi, HucreIstegi } from '../kopru'

// F2-61: Bu programda, bu oturumda yapılan değişiklikler. Ekranların bütün değişiklikleri otomatik kayıttan geçer ve orada
// buraya bildirilir; böylece hangi ekrandan yapılırsa yapılsın öteki ekranlar aynı yerden öğrenir. Değerlerin kendisi
// burada tutulmaz: güncel değer, otomatik kaydın tuttuğu değişiklikte ya da programın yazdığı son kayıttadır.
// - Projeler listesi: özetin henüz yansıtmadığı alanlar (canliOzet.ts).
// - Kendi değerimiz: ekranda eskimiş bir değer görünürken yapılan değişiklik, alandaki değeri bu program yazdıysa
//   başkasının değişikliği sayılmaz; soru çıkmaz, son değer kalır.
// - Yoldaki hücreler: Projeler tablosunda yapılan ve sırası beklendiği ya da ağdaki hali okunduğu için henüz kayda verilmemiş değişiklikler;
//   kart ve liste bu sırada da son değeri gösterir.
const GENEL = 'genel'
// Yeni özet ağ listesinde bir görünüp yeniden kaybolabilir (WebDAV listesi geç yenilenir): özete yansıdığı görülen alanlar, özet bu
// süre boyunca hep yansıtmışsa bırakılır.
export const YANSIMA_SURESI_MS = 60_000
export type YoldakiHucre = HucreDegisikligi & { gecersiz?: true } // gecersiz: alan sonra başka ekrandan değişti

export function degerAl(veri: unknown, yol: readonly string[]): unknown {
  let x = veri
  for (const k of yol) {
    if (typeof x !== 'object' || x === null || Array.isArray(x) || !Object.hasOwn(x, k)) return undefined
    x = (x as Record<string, unknown>)[k]
  }
  return x
}

export class CanliDegerler {
  private readonly yazilan = new Map<string, Map<string, unknown>>() // proje|bölüm → alanın yolu → bu programın yazdığı son değer
  private readonly ozetAlanlari = new Map<string, Set<keyof ProjeOzeti>>() // proje|bölüm → özete yansıması beklenen alanlar
  private readonly yansiyanlar = new Map<string, number>() // proje|bölüm → özete yansıdığı ilk görülen zaman
  private readonly yoldakiler = new Map<string, YoldakiHucre[]>()
  private tablodanVeriliyor = false
  dinleyici: () => void = () => undefined // değer değişti: ekranlara bildirilir

  // Otomatik kayda verilen değişiklik. Dal olarak yazılan değer (çakışma) ekranda gösterilmez.
  degisti({ kimlik, bolum, onceki, veri, dalda }: DegisiklikIstegi): void {
    if (dalda) return
    if (bolum === GENEL && !this.tablodanVeriliyor) for (const h of this.yoldakiler.get(kimlik) ?? []) if (!isDeepStrictEqual(tabloAlaniDegeri(onceki, h.alan), tabloAlaniDegeri(veri, h.alan))) h.gecersiz = true
    this.yazildi(kimlik, bolum, veri, farkliAlanlar(onceki, veri))
  }

  // Bu programın değer yazdığı alanlar: ekrandaki değişiklikler ve çakışma sorusunda seçilen değerler (veri: yeni hali).
  yazildi(kimlik: string, bolum: string, veri: unknown, yollar: readonly string[]): void {
    const k = `${kimlik}|${bolum}`
    this.yansiyanlar.delete(k)
    if (!this.yazilan.has(k)) this.yazilan.set(k, new Map())
    if (!this.ozetAlanlari.has(k)) this.ozetAlanlari.set(k, new Set())
    for (const yol of yollar) {
      this.yazilan.get(k)!.set(yol, degerAl(veri, yol.split('.')))
      for (const a of etkilenenOzetAlanlari(bolum, yol)) this.ozetAlanlari.get(k)!.add(a)
    }
    this.dinleyici()
  }

  // Verideki alanların hepsinin değerini bu program mı yazdı.
  bizimMi(kimlik: string, bolum: string, veri: unknown, yollar: readonly string[]): boolean {
    const y = this.yazilan.get(`${kimlik}|${bolum}`)
    return y !== undefined && yollar.every((yol) => y.has(yol) && isDeepStrictEqual(y.get(yol), degerAl(veri, yol.split('.'))))
  }

  ozeteYansiyacaklar(kimlik: string, bolum: string): ReadonlySet<keyof ProjeOzeti> | undefined {
    return this.ozetAlanlari.get(`${kimlik}|${bolum}`)
  }

  ozeteYansidi(kimlik: string, bolum: string, yansidi: boolean): void {
    const k = `${kimlik}|${bolum}`
    if (!yansidi) return void this.yansiyanlar.delete(k)
    const ilk = this.yansiyanlar.get(k)
    if (ilk === undefined) this.yansiyanlar.set(k, Date.now())
    else if (Date.now() - ilk >= YANSIMA_SURESI_MS) {
      this.yansiyanlar.delete(k)
      this.ozetAlanlari.delete(k)
    }
  }

  // Projeler tablosundaki değişikliğin kayda verilmesi; aynı alanın sırada bekleyen, daha yeni değişikliğini geçersiz kılmaz.
  tablodan<T>(ver: () => T): T {
    this.tablodanVeriliyor = true
    try {
      return ver()
    } finally {
      this.tablodanVeriliyor = false
    }
  }

  // is sürerken hücreler "yolda"dır.
  async yoldayken<T>({ kimlik, hucreler }: HucreIstegi, is: (yoldakiler: readonly YoldakiHucre[]) => Promise<T>): Promise<T> {
    const bunlar: YoldakiHucre[] = hucreler.map((h) => ({ ...h }))
    this.yoldakiler.set(kimlik, [...(this.yoldakiler.get(kimlik) ?? []), ...bunlar])
    try {
      return await is(bunlar)
    } finally {
      const kalan = this.yoldakiler.get(kimlik)!.filter((h) => !bunlar.includes(h))
      if (kalan.length > 0) this.yoldakiler.set(kimlik, kalan)
      else this.yoldakiler.delete(kimlik)
      this.dinleyici() // kayda verilmediyse (ör. çakışma) liste yoldaki değeri bırakır
    }
  }

  // Yoldaki hücrelerin son değerleri: alan → değer (listede görünen; özetteki alanların adları aynıdır).
  yoldakiDegerler(kimlik: string): Record<string, unknown> {
    return Object.fromEntries(this.gecerliYoldakiler(kimlik, GENEL).map((h) => [h.alan, h.yeni]))
  }

  // Bölümün verisi, yoldaki hücrelerle (kartta görünen).
  yoldakilerle(kimlik: string, bolum: string, veri: unknown): unknown {
    return this.yoldakileriKoy(veri, this.gecerliYoldakiler(kimlik, bolum), (h) => h.yeni)
  }

  // Kartta görünen veriden yoldaki hücreleri çıkarır. Kartta yapılan değişikliğin öncesi bu olmalıdır: yoksa yoldaki değer
  // "zaten vardı" sayılır ve kaydedilmez. Aynı alanın birden çok değişikliği sondan başa geri alınır.
  yoldakilersiz(kimlik: string, bolum: string, veri: unknown): unknown {
    return this.yoldakileriKoy(veri, this.gecerliYoldakiler(kimlik, bolum).reverse(), (h, simdiki) => (isDeepStrictEqual(simdiki, h.yeni) ? h.gorulen : simdiki))
  }

  private gecerliYoldakiler(kimlik: string, bolum: string): YoldakiHucre[] {
    return bolum === GENEL ? (this.yoldakiler.get(kimlik) ?? []).filter((h) => !h.gecersiz) : []
  }

  private yoldakileriKoy(veri: unknown, hucreler: readonly YoldakiHucre[], deger: (h: YoldakiHucre, simdiki: unknown) => unknown): unknown {
    return hucreler.reduce<unknown>((v, h) => tabloAlaniniDegistir(v as BilgiDosyasiVerisi, h.alan, deger(h, tabloAlaniDegeri(v, h.alan))) ?? v, veri)
  }
}
