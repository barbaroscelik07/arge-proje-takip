import { describe, it, expect } from 'vitest'
import { join } from 'node:path'
import { xlsxOku, okuDurum } from '../../../ortak/raporlar/src/index.js'
import { durumYaz, geciciKlasor } from './yardimci/uydur.js'

describe('F3-04 durum dosyası okuma', () => {
  it('tek sayfalı dosya bir proje çıkarır; üst alanlar ve lot satırları ham değerle gelir', async () => {
    const k = await geciciKlasor()
    try {
      const yol = join(k.yol, 'durum.xlsx')
      await durumYaz(yol)
      const projeler = okuDurum(await xlsxOku(yol))
      expect(projeler).toHaveLength(1)
      const p = projeler[0]!
      expect(p.ustAlanlar.find((s) => s[0] === 'Etken Adı')?.[2]).toBe('Örnek Etken A')
      expect(p.lotlar).toHaveLength(8)
      expect(p.lotlar[0]![3]).toBe('LOT-UYDURMA-1')
      expect(p.projeDurumu).toBeNull()
    } finally {
      await k.temizle()
    }
  })

  it('iki sayfalı dosyadan iki proje çıkar, her sayfa ayrı projedir', async () => {
    const k = await geciciKlasor()
    try {
      const yol = join(k.yol, 'durum-iki.xlsx')
      await durumYaz(yol, { durumSayfaSayisi: 2 })
      const projeler = okuDurum(await xlsxOku(yol))
      expect(projeler.map((p) => p.sayfaAdi)).toEqual(['Ürün A', 'Ürün B'])
      expect(projeler[1]!.ustAlanlar.find((s) => s[0] === 'Etken Adı')?.[2]).toBe('Örnek Etken B')
    } finally {
      await k.temizle()
    }
  })
})
