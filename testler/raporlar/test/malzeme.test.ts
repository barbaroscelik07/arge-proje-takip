import { describe, it, expect } from 'vitest'
import { join } from 'node:path'
import {
  xlsxOku, okuTimeline, malzemeOku, referansUrunleriOku, kopyalariBirlestir,
  kategoriOner, siparisDurumu, type AktarimSiparis
} from '../../../ortak/raporlar/src/index.js'
import { timelineYaz, geciciKlasor } from './yardimci/uydur.js'

describe('F3-07 malzeme listeleri', () => {
  it('kategori addan önerilir; anlaşılmazsa null, "Diğer" yazılmaz', () => {
    expect(kategoriOner('Bilinmeyen Madde A impürite')).toBe('İmpürite')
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
    const a: AktarimSiparis = { kategori: null, ad: 'Madde X', miktar: null, siparisTarihi: '2026-01-01', gelisTarihi: null, durum: 'Sipariş edildi' }
    const b: AktarimSiparis = { kategori: 'Kolon', ad: 'madde x', miktar: null, siparisTarihi: '2026-01-02', gelisTarihi: '2026-02-01', durum: 'Temin edildi' }
    const s = kopyalariBirlestir([[a], [b]], [true, false])
    expect(s.siparisler).toHaveLength(1)
    expect(s.siparisler[0]!.kategori).toBe('Kolon')
    expect(s.siparisler[0]!.gelisTarihi).toBe('2026-02-01')
    expect(s.siparisler[0]!.durum).toBe('Temin edildi')
    expect(s.sorular.map((q) => q.kod)).toEqual(['malzeme-kopya-farki:siparisTarihi:madde x#0'])
    expect(s.sorular[0]!.secenekler).toEqual(['2026-01-01', '2026-01-02'])
  })

  it('farklı tarihte önerilen değer, tarih/miktar sütunu olan kopyadan gelir', () => {
    const a: AktarimSiparis = { kategori: null, ad: 'Madde Z', miktar: null, siparisTarihi: '2026-01-01', gelisTarihi: null, durum: 'Sipariş edildi' }
    const b: AktarimSiparis = { kategori: null, ad: 'Madde Z', miktar: null, siparisTarihi: '2026-01-02', gelisTarihi: null, durum: 'Sipariş edildi' }
    const s = kopyalariBirlestir([[a], [b]], [false, true])
    expect(s.siparisler[0]!.siparisTarihi).toBe('2026-01-02')
    expect(s.sorular[0]!.onerilen).toBe('2026-01-02')
  })

  it('aynı listede yinelenen ad silinmez, uyarılır', () => {
    const x: AktarimSiparis = { kategori: null, ad: 'Madde Y', miktar: null, siparisTarihi: null, gelisTarihi: null, durum: null }
    const s = kopyalariBirlestir([[x, { ...x }]], [true])
    expect(s.siparisler).toHaveLength(2)
    expect(s.uyarilar.map((u) => u.kod)).toEqual(['malzeme-yinelenen-ad'])
  })

  it('örnek (sahte) Timeline: iki kopya okunur, batch satırları lot olur, referans ürünler okunur', async () => {
    const k = await geciciKlasor()
    try {
      const yol = join(k.yol, 'timeline.xlsx')
      await timelineYaz(yol)
      const bolumler = okuTimeline(await xlsxOku(yol)).bolumler
      const m = malzemeOku(bolumler)
      expect(m.lotlar).toEqual([
        { uretici: 'ÜRETİCİ A', lot: 'LOT-UYDURMA-1', miktar: null, gelisTarihi: null, skt: expect.any(String), d10: null, d50: null, d90: null, kaliteDegerlendirmesi: null }
      ])
      expect(m.listeler.length).toBeGreaterThanOrEqual(1)
      const r = referansUrunleriOku(bolumler)
      expect(Array.isArray(r)).toBe(true)
    } finally {
      await k.temizle()
    }
  })
})
