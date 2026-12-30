import { describe, it, expect } from 'vitest'
import { join } from 'node:path'
import ExcelJS from 'exceljs'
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

  it.each([['Timeline', timelineYaz], ['durum', durumYaz]] as const)('F4-48: son satırı boş olarak yazılmış %s dosyası hızlı okunur; sonuç aynıdır', async (_, yaz) => {
    const k = await geciciKlasor()
    try {
      const [yol, uzun] = [join(k.yol, 'a.xlsx'), join(k.yol, 'b.xlsx')]
      await yaz(yol)
      const kitap = new ExcelJS.Workbook()
      await kitap.xlsx.readFile(yol)
      for (const ws of kitap.worksheets) ws.getCell(1_048_576, 1).numFmt = '@'
      await kitap.xlsx.writeFile(uzun)
      const basla = performance.now()
      const okunan = await xlsxOku(uzun)
      expect(performance.now() - basla).toBeLessThan(3000)
      const degerler = (l: Awaited<ReturnType<typeof xlsxOku>>) => l.map((s) => [s.ad, s.satirSayisi, Array.from({ length: s.satirSayisi + 5 }, (_, r) => Array.from({ length: s.sutunSayisi + 1 }, (_, c) => [s.deger(r + 1, c + 1), s.formulMu(r + 1, c + 1), s.deger(r + 1, c + 1) === null ? '' : s.bicim(r + 1, c + 1)]))])
      expect(degerler(okunan)).toEqual(degerler(await xlsxOku(yol)))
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
