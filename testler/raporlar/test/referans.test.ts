import { describe, it, expect } from 'vitest'
import { join } from 'node:path'
import { xlsxOku, okuTimeline, okuDurum, referansUrunleriOku, aktarimProjesiKur, type HamDurumProje } from '../../../ortak/raporlar/src/index.js'
import { timelineYaz, durumYaz, geciciKlasor } from './yardimci/uydur.js'

const ORTAK = { ad: 'Uydurma Alfa', sablonGorevleri: [], kisiListesi: { kisiler: [] } }

describe('F3-07 referans ürün (DEVIR "Eklenecek testler")', () => {
  it('Timeline satırı ve durum dosyasındaki aynı ürün tek satırdır; "Referans Ürünlerin Durumu" açıklamasına yazılır', async () => {
    const k = await geciciKlasor()
    try {
      const t = join(k.yol, 't.xlsx'), d = join(k.yol, 'd.xlsx')
      await timelineYaz(t)
      await durumYaz(d, { fazlalik: true })
      const timeline = okuTimeline(await xlsxOku(t))
      const satir = { kategori: 'Referans ürün', ad: 'Referans Ürün A', miktar: null, siparisTarihi: null, gelisTarihi: '2025-10-01', skt: '2028-07', durum: 'Temin edildi' }
      expect(referansUrunleriOku(timeline.bolumler)).toEqual([{ ...satir, aciklama: 'Yurt dışından' }])
      const p = aktarimProjesiKur({ ...ORTAK, timeline, durum: okuDurum(await xlsxOku(d))[0]! })
      expect(p.referansUrunler).toEqual([{ ...satir, aciklama: 'Yurt dışından · Stokta 3 kutu' }])
    } finally {
      await k.temizle()
    }
  })

  it('yalnızca durum dosyasında olan referans ürün ayrı satır olur; ürünü yazılmamış durum notlara gider', () => {
    const durum = (ustAlanlar: HamDurumProje['ustAlanlar']): HamDurumProje => ({ sayfaAdi: 'S', ustAlanlar, lotlar: [], projeDurumu: null })
    const var_ = aktarimProjesiKur({ ...ORTAK, durum: durum([['Referans Ürünler', 'Ürün Z', 'Referans Ürünlerin Durumu', 'Bekleniyor']]) })
    expect(var_.referansUrunler.map((r) => [r.ad, r.aciklama])).toEqual([['Ürün Z', 'Bekleniyor']])
    const yok = aktarimProjesiKur({ ...ORTAK, durum: durum([['Referans Ürünler', null, 'Referans Ürünlerin Durumu', 'Bekleniyor']]) })
    expect(yok.referansUrunler).toEqual([])
    expect(yok.notlar.map((n) => [n.baslik, n.metin])).toEqual([['Referans Ürünlerin Durumu', 'Bekleniyor']])
  })
})
