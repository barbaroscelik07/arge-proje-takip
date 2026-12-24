import { describe, it, expect } from 'vitest'
import { join } from 'node:path'
import { xlsxOku } from '../../../ortak/raporlar/src/aktarim/xlsx.js'
import { timelineYaz, durumYaz, geciciKlasor } from './yardimci/uydur.js'

describe('F3-01 uydurma dosyalar', () => {
  it('Timeline dosyası iki sayfa ve 30 süreç satırıyla okunur', async () => {
    const k = await geciciKlasor()
    try {
      const yol = join(k.yol, 'timeline.xlsx')
      await timelineYaz(yol)
      const sayfalar = await xlsxOku(yol)
      expect(sayfalar.map((s) => s.ad)).toEqual(['Ürün Bilgisi', 'Süreç Takibi'])
      const surec = sayfalar[1]!
      expect(surec.deger(5, 2)).toBe('Etkin madde patent incelemesi')
      expect(surec.deger(34, 2)).toBe('Proje kapanışı ve son değerlendirme raporu')
      expect(surec.deger(35, 2)).toBeNull()
    } finally {
      await k.temizle()
    }
  })

  it('durum dosyası birden çok sayfa üretebilir (her sayfa bir proje)', async () => {
    const k = await geciciKlasor()
    try {
      const yol = join(k.yol, 'durum.xlsx')
      await durumYaz(yol, { durumSayfaSayisi: 2 })
      const sayfalar = await xlsxOku(yol)
      expect(sayfalar).toHaveLength(2)
      expect(sayfalar[0]!.deger(2, 3)).toBe('Örnek Etken A')
    } finally {
      await k.temizle()
    }
  })
})
