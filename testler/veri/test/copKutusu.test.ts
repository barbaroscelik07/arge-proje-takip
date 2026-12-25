import { describe, expect, it } from 'vitest'
import { copBirlesimi, copBilgisi, copDurumu, copTarihi, farkliAlanlar, gecmisGirisleriUret, gecmisSatirlari, kayitAdiUret, ozetAlanlari, ucYonluBirlestir, ustuneBirlestir, VERI_SEMA_SURUMU, type BolumOkumaSonucu, type Kayit } from '../../../ortak/veri/src/index'

// F3-23: Çöp kutusu kaydının kuralları. Yazılması testler/kullanici_programi/test/copKutusu.test.ts'te.
const T = (dk: number): string => `2026-12-24T16:${String(dk).padStart(2, '0')}:00.000Z`
const copte = (dk: number) => ({ copte: true, tarih: T(dk) })
const degil = (dk: number) => ({ copte: false, tarih: T(dk) })
const v = (cop: unknown) => ({ cop })

describe('çöp kutusu kaydı (F3-23)', () => {
  it('Bitti: biri taşırken öteki geri yükledi: soru yok, geri yükleme geçerli (hangi tarafta ve saatte olursa olsun)', () => {
    for (const [a, b] of [[copte(5), degil(3)], [copte(3), degil(5)], [degil(5), copte(3)], [degil(3), copte(5)]]) {
      for (const ortak of [v(copte(1)), v(degil(1)), {}]) {
        expect(ucYonluBirlestir(ortak, v(a), v(b))).toEqual({ birlesik: v(a.copte ? b : a), cakismalar: [] })
      }
    }
  })

  it('Birlikte iki kez taşıma tek işlem: ilkinin zamanı kalıyor, geçmişte bir satır; araya geri yükleme girdiyse iki satır', () => {
    expect(ucYonluBirlestir({}, v(copte(5)), v(copte(3)))).toEqual({ birlesik: v(copte(3)), cakismalar: [] })
    expect(copBirlesimi(degil(3), degil(5))).toEqual(degil(3))
    const kayit = (n: number, onceki: unknown, cop: { copte: boolean; tarih: string }) => {
      const k: Kayit = { sema: VERI_SEMA_SURUMU, bolum: 'cop_kutusu', n, dayanak: [], tarih: cop.tarih, veri: v(cop), degisenAlanlar: farkliAlanlar(onceki, v(cop)) }
      return gecmisGirisleriUret(kayitAdiUret('cop_kutusu', n), k, onceki)
    }
    const girisler = [...kayit(1, {}, copte(5)), ...kayit(1, {}, copte(3)), ...kayit(2, v(copte(3)), degil(10)), ...kayit(3, v(degil(10)), copte(20))]
    expect(gecmisSatirlari(girisler).map((s) => [s.tarih, s.sekme, s.alan, s.onceki, s.yeni]).sort()).toEqual([
      [T(3), 'Proje', 'Çöp kutusu', '', 'Çöp kutusuna taşındı'],
      [T(10), 'Proje', 'Çöp kutusu', 'Çöp kutusuna taşındı', 'Geri yüklendi'],
      [T(20), 'Proje', 'Çöp kutusu', 'Geri yüklendi', 'Çöp kutusuna taşındı']
    ])
    expect(JSON.stringify(girisler)).not.toMatch(/ki[sş]i|bilgisayar/i)
  })

  it('Bir taraf değiştirmediyse ötekinin işlemi kalıyor; aynı programın sonraki işlemi öncekinin yerine geçiyor', () => {
    expect(ucYonluBirlestir(v(degil(1)), v(copte(5)), v(degil(1))).birlesik).toEqual(v(copte(5)))
    expect(ustuneBirlestir(v(degil(1)), v(degil(1)), v(copte(5)))).toEqual(v(copte(5)))
  })

  it('Birleşmemiş dal varken durum, birleşince ne olacaksa o; kaydı olmayan ya da bozuk bilgili proje çöpte değil', () => {
    const o = (ad: string, n: number, dayanak: string[], veri: unknown) => [ad, { ad, kayit: { sema: VERI_SEMA_SURUMU, bolum: 'cop_kutusu', n, dayanak, tarih: T(0), veri, degisenAlanlar: [] } }] as const
    const [a, b, c] = [kayitAdiUret('cop_kutusu', 1), kayitAdiUret('cop_kutusu', 3), kayitAdiUret('cop_kutusu', 2)]
    const kayitlar = new Map([o(a, 1, [], v(copte(1))), o(b, 3, [a], v(copte(7))), o(c, 2, [a], v(degil(5)))])
    const s = { bolum: 'cop_kutusu', esas: kayitlar.get(b)!, kayitlar, cocuklar: new Map([[a, [b, c]]]), kokler: [a], eksikDayanaklar: [], bozuklar: [], bozukDosyaVar: false } as unknown as BolumOkumaSonucu
    expect(copDurumu(s)).toEqual(degil(5))
    expect(copDurumu(undefined)).toBeNull()
    for (const x of [undefined, null, {}, v(null), v({ copte: true }), v({ copte: 'evet', tarih: T(1) })]) expect([copBilgisi(x), copTarihi(x)]).toEqual([null, null])
  })

  it('Özet çöp bilgisini taşıyor; geri yüklenen proje çöpte değil', () => {
    expect([v(copte(4)), v(degil(4)), {}].map((x) => ozetAlanlari({ cop_kutusu: x }, null).copte)).toEqual([T(4), null, null])
  })
})
