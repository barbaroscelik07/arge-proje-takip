import { describe, it, expect } from 'vitest'
import { join } from 'node:path'
import {
  xlsxOku, okuTimeline, malzemeOku, kopyalariBirlestir,
  kategoriOner, siparisDurumu, type AktarimSiparis
} from '../../../ortak/raporlar/src/index.js'
import { timelineYaz, geciciKlasor } from './yardimci/uydur.js'

describe('F3-07 malzeme listeleri', () => {
  it('kategori addan önerilir; anlaşılmazsa null, "Diğer" yazılmaz', () => {
    expect(kategoriOner('Bilinmeyen Madde A impürite')).toBe('İmpürite')
    expect(kategoriOner('Uydurma Impurity F CRS')).toBe('İmpürite')
    expect(kategoriOner('IMPURITY B')).toBe('İmpürite')
    expect(kategoriOner('Marka 150 mm 4,6 mm 3 µm')).toBe('Kolon')
    expect(kategoriOner('Şırınga 30 mm')).toBeNull()
    expect(kategoriOner('Standart WS')).toBe('Referans standart')
    expect(kategoriOner('C18 kolon 150 mm')).toBe('Kolon')
    expect(kategoriOner('Madde X')).toBeNull()
  })

  it('sipariş durumu: geliş → Temin edildi; yalnızca sipariş → Sipariş edildi; yoksa null', () => {
    expect(siparisDurumu('2026-01-01', '2026-02-01')).toBe('Temin edildi')
    expect(siparisDurumu('2026-01-01', null)).toBe('Sipariş edildi')
    expect(siparisDurumu(null, null)).toBeNull()
  })

  it('iki kopya birleşir: boş alan dolar, farklı dolu alan soru olur ve daha dolu kopya önerilir', () => {
    const a: AktarimSiparis = { kategori: null, ad: 'Madde X', miktar: null, siparisTarihi: '2026-01-01', gelisTarihi: null, durum: 'Sipariş edildi', skt: null, aciklama: null }
    const b: AktarimSiparis = { kategori: null, ad: 'madde x', miktar: null, siparisTarihi: '2026-01-02', gelisTarihi: '2026-02-01', durum: 'Temin edildi', skt: null, aciklama: null }
    const s = kopyalariBirlestir([[a], [b]], [true, false])
    expect(s.siparisler).toHaveLength(1)
    expect(s.siparisler[0]!.gelisTarihi).toBe('2026-02-01')
    expect(s.siparisler[0]!.durum).toBe('Temin edildi')
    expect(s.sorular.map((q) => q.kod)).toEqual(['malzeme-kopya-farki:siparisTarihi:madde x#0'])
    expect(s.sorular[0]!.secenekler.map((x) => x.ad)).toEqual(['01.01.2026', '02.01.2026'])
  })

  it('farklı tarihte önerilen değer, tarih/miktar sütunu olan kopyadan gelir', () => {
    const a: AktarimSiparis = { kategori: null, ad: 'Madde Z', miktar: null, siparisTarihi: '2026-01-01', gelisTarihi: null, durum: 'Sipariş edildi', skt: null, aciklama: null }
    const b: AktarimSiparis = { kategori: null, ad: 'Madde Z', miktar: null, siparisTarihi: '2026-01-02', gelisTarihi: null, durum: 'Sipariş edildi', skt: null, aciklama: null }
    const s = kopyalariBirlestir([[a], [b]], [false, true])
    expect(s.siparisler[0]!.siparisTarihi).toBe('2026-01-02')
    expect(s.sorular[0]).toMatchObject({
      baslik: 'Tedarik · Madde Z · Sipariş tarihi', aciklama: "Timeline'daki iki malzeme listesinde farklı.", onerilen: 'liste2',
      secenekler: [{ kimlik: 'liste2', ad: '02.01.2026', aciklama: 'İkinci liste (miktar ve tarih sütunu olan)' }, { kimlik: 'liste1', ad: '01.01.2026', aciklama: 'Birinci liste' }]
    })
  })

  it('aynı listede yinelenen ad silinmez, uyarılır', () => {
    const x: AktarimSiparis = { kategori: null, ad: 'Madde Y', miktar: null, siparisTarihi: null, gelisTarihi: null, durum: null, skt: null, aciklama: null }
    const s = kopyalariBirlestir([[x, { ...x }]], [true])
    expect(s.siparisler).toHaveLength(2)
    expect(s.uyarilar.map((u) => u.kod)).toEqual(['malzeme-yinelenen-ad'])
  })

  it('uydurma Timeline: malzeme adı, miktar, tarih ve açıklama doğru sütundan gelir; iki kopya birleşir', async () => {
    const k = await geciciKlasor()
    try {
      const yol = join(k.yol, 'timeline.xlsx')
      await timelineYaz(yol)
      const m = malzemeOku(okuTimeline(await xlsxOku(yol)).bolumler)
      expect(m.miktarTarihSutunlu).toEqual([false, true])
      expect(m.listeler.map((l) => l.length)).toEqual([4, 4])
      expect(m.uyarilar.map((x) => x.kod)).toEqual(['malzeme-birim-yok'])
      const s = kopyalariBirlestir(m.listeler, m.miktarTarihSutunlu)
      expect(s.siparisler).toEqual([
        { kategori: 'İmpürite', ad: 'Uydurma Impurity A', miktar: { deger: 25, birim: 'mg' }, siparisTarihi: '2025-09-21', gelisTarihi: '2025-12-10', skt: null, durum: 'Temin edildi', aciklama: null },
        { kategori: 'Referans standart', ad: 'WS standart B', miktar: null, siparisTarihi: null, gelisTarihi: '2025-11-03', skt: null, durum: 'Temin edildi', aciklama: 'Yeni not' },
        { kategori: 'Kolon', ad: 'KOLON MARKASI', miktar: { deger: 1, birim: null }, siparisTarihi: null, gelisTarihi: null, skt: null, durum: null, aciklama: null },
        { kategori: 'Kolon', ad: 'Marka 150 mm 4,6 mm 3 µm', miktar: null, siparisTarihi: '2025-11-04', gelisTarihi: null, skt: null, durum: 'Sipariş edildi', aciklama: null }
      ])
      expect(s.sorular.map((q) => [q.secenekler.map((x) => x.ad), q.onerilen])).toEqual([[['Yeni not', 'Eski not'], 'liste2']])
    } finally {
      await k.temizle()
    }
  })

  it('Batch / SKT satırı lottur; üreticisi satırda ya da üstündeki satırdadır; boş lot satırının yalnızca üreticisi alınır', async () => {
    const k = await geciciKlasor()
    try {
      const yol = join(k.yol, 'timeline.xlsx')
      await timelineYaz(yol)
      const m = malzemeOku(okuTimeline(await xlsxOku(yol)).bolumler)
      expect(m.lotlar.map((l) => [l.uretici, l.lot, l.skt])).toEqual([['ÜRETİCİ A', 'LOT-UYDURMA-1', '2028-03'], ['Üretici C', 'LOT-UYDURMA-9', '2029-05']])
      expect(m.ureticiler).toEqual(['ÜRETİCİ A', 'Üretici C', 'ÜRETİCİ E'])
      // Kendi üreticisi olan lot satırının hemen üstündeki malzeme üretici başlığı sayılmaz.
      expect(m.listeler[0]!.at(-1)!.ad).toBe('Marka 150 mm 4,6 mm 3 µm')
    } finally {
      await k.temizle()
    }
  })
})
