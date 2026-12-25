import { describe, expect, it } from 'vitest'
import { gorevTarihHesaplari, gunEkle, gunFarki, type GorevDurumu, type GorevGirdileri } from '../../../ortak/veri/src/index'

// F2-17: Görev tarih hesapları.
const gorevler = (g: Record<string, GorevGirdileri & { durum?: GorevDurumu }>) => ({ gorevler: Object.fromEntries(Object.entries(g).map(([k, v], i) => [k, { no: i + 1, ad: `G${k}`, grup: 1, ...v }])) })

describe('görev tarih hesapları (F2-17)', () => {
  it('Bitti: örnek tarihlerle üç hesap doğru (planlanan bitiş, gerçekleşen süre, sapma)', () => {
    const h = gorevTarihHesaplari(
      gorevler({
        '5': { planlanan_baslangic: '2025-12-01', sure: 20, gerceklesen_baslangic: '2025-12-01', gerceklesen_bitis: '2025-12-20', durum: 'Tamamlandı' }, // zamanında
        '8': { planlanan_baslangic: '2026-01-26', sure: 10, gerceklesen_baslangic: '2026-01-28', gerceklesen_bitis: '2026-02-09', durum: 'Tamamlandı' }, // 2 gün geç başladı, 5 gün geç bitti
        '9': { planlanan_baslangic: '2026-02-27', sure: 3, gerceklesen_baslangic: '2026-02-27', gerceklesen_bitis: '2026-02-27', durum: 'Tamamlandı' } // 2 gün erken; şubat sonu
      })
    )
    expect(h['5']).toEqual({ planlananBaslangic: '2025-12-01', planlananBitis: '2025-12-20', planlananSure: 20, gerceklesenSure: 20, sapma: 0 })
    expect(h['8']).toEqual({ planlananBaslangic: '2026-01-26', planlananBitis: '2026-02-04', planlananSure: 10, gerceklesenSure: 13, sapma: 3 })
    expect(h['9']).toEqual({ planlananBaslangic: '2026-02-27', planlananBitis: '2026-03-01', planlananSure: 3, gerceklesenSure: 1, sapma: -2 })
  })

  it('Bitti: öncül zinciri: planlanan başlangıç öncülün planlanan bitişinden bir gün sonra; zincir boyunca hesaplanıyor', () => {
    const h = gorevTarihHesaplari(
      gorevler({
        a: { planlanan_baslangic: '2026-03-02', sure: 5 }, // bitiş 06.03
        b: { oncul: 'a', sure: 10 }, // 07.03 – 16.03
        c: { oncul: 'b', sure: 1 }, // 17.03 – 17.03
        d: { oncul: 'c' } // başlangıç 18.03, süre yok: bitiş yok
      })
    )
    expect([h.b.planlananBaslangic, h.b.planlananBitis]).toEqual(['2026-03-07', '2026-03-16'])
    expect([h.c.planlananBaslangic, h.c.planlananBitis]).toEqual(['2026-03-17', '2026-03-17'])
    expect([h.d.planlananBaslangic, h.d.planlananBitis]).toEqual(['2026-03-18', null])
  })

  it('Bitti: elle girilen tarih öncül hesabının önüne geçiyor; elle girilen bitiş zinciri sürdürüyor', () => {
    const h = gorevTarihHesaplari(
      gorevler({
        a: { planlanan_baslangic: '2026-03-02', sure: 5 },
        b: { oncul: 'a', planlanan_baslangic: '2026-04-01', sure: 2 }, // elle başlangıç: 07.03 değil
        c: { oncul: 'b', planlanan_bitis: '2026-05-10' }, // başlangıç 03.04 (b'nin bitişi 02.04 + 1); bitiş elle
        d: { oncul: 'c', sure: 3 } // c'nin elle bitişinden: 11.05 – 13.05
      })
    )
    expect([h.b.planlananBaslangic, h.b.planlananBitis]).toEqual(['2026-04-01', '2026-04-02'])
    expect([h.c.planlananBaslangic, h.c.planlananBitis]).toEqual(['2026-04-03', '2026-05-10'])
    expect([h.d.planlananBaslangic, h.d.planlananBitis]).toEqual(['2026-05-11', '2026-05-13'])
  })

  it('Eksik değerler: tarih ya da süre yoksa hesap yok; gerçekleşen bitiş yoksa sapma yok; geçersiz tarih ve süre yok sayılıyor', () => {
    const h = gorevTarihHesaplari(
      gorevler({
        a: {}, // şablondan gelen boş görev
        b: { planlanan_baslangic: '2026-03-02', sure: 5, gerceklesen_baslangic: '2026-03-02' }, // sürüyor
        c: { planlanan_baslangic: '2026-02-30', sure: 5 }, // geçersiz tarih
        d: { planlanan_baslangic: '2026-03-02', sure: 0 },
        e: { planlanan_baslangic: '2026-03-02', sure: 2.5 },
        f: { oncul: 'yok', sure: 3 } // öncül silinmiş
      })
    )
    expect(h.a).toEqual({ planlananBaslangic: null, planlananBitis: null, planlananSure: null, gerceklesenSure: null, sapma: null })
    expect(h.b).toEqual({ planlananBaslangic: '2026-03-02', planlananBitis: '2026-03-06', planlananSure: 5, gerceklesenSure: null, sapma: null })
    expect(h.c.planlananBitis).toBeNull()
    expect(h.d.planlananBitis).toBeNull()
    expect(h.e.planlananBitis).toBeNull()
    expect(h.f).toEqual({ planlananBaslangic: null, planlananBitis: null, planlananSure: 3, gerceklesenSure: null, sapma: null })
  })

  it('Öncül döngüsü (a → b → a) sonsuz döngüye girmiyor; döngüdeki görevler işaretleniyor, elle tarih döngüyü kırıyor', () => {
    const h = gorevTarihHesaplari(gorevler({ a: { oncul: 'b', sure: 2 }, b: { oncul: 'a', sure: 2 }, c: { oncul: 'a', sure: 1 } }))
    expect(h.a).toMatchObject({ planlananBaslangic: null, planlananBitis: null, oncuDongusu: true })
    expect(h.b.oncuDongusu).toBe(true)
    expect(h.c.planlananBaslangic).toBeNull()
    const k = gorevTarihHesaplari(gorevler({ a: { oncul: 'b', sure: 2 }, b: { oncul: 'a', planlanan_baslangic: '2026-06-01', sure: 2 } }))
    expect([k.a.planlananBaslangic, k.a.planlananBitis]).toEqual(['2026-06-03', '2026-06-04'])
    expect(k.a.oncuDongusu).toBeUndefined()
  })

  it('Bitti: planlanan süre (F3-20c): eski kayıtta tutmuyorsa tarihler esas; başlangıç bitişi geçmişse süre yok; başlangıç bilinmiyorsa yazılı süre', () => {
    const h = gorevTarihHesaplari(
      gorevler({
        a: { planlanan_baslangic: '2026-03-02', sure: 5, planlanan_bitis: '2026-03-11' }, // yazılı süre 5, tarihler 10 gün
        b: { oncul: 'a', planlanan_bitis: '2026-03-14' }, // 12.03 – 14.03: süre yalnızca gösterilir
        c: { oncul: 'a', planlanan_bitis: '2026-03-10', sure: 4 }, // başlangıç 12.03 bitişi geçmiş
        d: { sure: 7, planlanan_bitis: '2026-05-01' }, // başlangıç yok: yazılanlar durur
        e: { sure: 0 }
      })
    )
    expect(Object.values(h).map((x) => [x.planlananBaslangic, x.planlananBitis, x.planlananSure])).toEqual([
      ['2026-03-02', '2026-03-11', 10],
      ['2026-03-12', '2026-03-14', 3],
      ['2026-03-12', '2026-03-10', null],
      [null, '2026-05-01', 7],
      [null, null, null]
    ])
  })

  it('Bitti: sapma = gerçekleşen süre − planlanan süre (F3-20d); tamamlanmamış ya da tarihi eksik görevde yok', () => {
    const plan = { planlanan_baslangic: '2026-10-01', planlanan_bitis: '2026-10-31' } // 31 gün
    const gercek = { gerceklesen_baslangic: '2026-10-03', gerceklesen_bitis: '2026-11-07', durum: 'Tamamlandı' } as const // 36 gün
    const h = gorevTarihHesaplari(
      gorevler({
        a: { ...plan, ...gercek },
        b: { sure: 40, ...gercek }, // planlanan tarih yok, süre yazılı
        c: { ...plan, ...gercek, durum: 'Devam ediyor' },
        d: { ...plan, ...gercek, durum: 'Uygulanamaz' },
        e: { ...plan, ...gercek, gerceklesen_baslangic: null },
        f: { ...plan, ...gercek, gerceklesen_bitis: null },
        g: { ...plan, ...gercek, planlanan_baslangic: null },
        h: { ...plan, ...gercek, gerceklesen_bitis: '2026-10-02' }, // başlangıçtan önce
        i: { ...plan, ...gercek, planlanan_bitis: '2026-09-30' }
      })
    )
    expect(Object.values(h).map((x) => x.sapma)).toEqual([5, -4, null, null, null, null, null, null, null])
  })

  it('Gün yardımcıları: ay ve yıl geçişi, artık yıl', () => {
    expect(gunEkle('2026-12-31', 1)).toBe('2027-01-01')
    expect(gunEkle('2028-02-28', 1)).toBe('2028-02-29')
    expect(gunFarki('2026-03-01', '2026-02-27')).toBe(-2)
    expect(gunEkle('2026-13-01', 1)).toBeNull()
  })
})
