import type ExcelJS from 'exceljs'
import { join } from 'node:path'
import { describe, it, expect } from 'vitest'
import { aktarimProjesiKur, okuDurum, okuTimeline, onizlemeHazirla, sktOku, tarihOku, xlsxOku, type AktarimProjesi } from '../../../ortak/raporlar/src/index.js'
import { VARSAYILAN_SABLON_V1 } from '../../../ortak/veri/src/index.js'
import { durumYaz, geciciKlasor, timelineYaz } from './yardimci/uydur.js'

// F3-34 – F3-37: Gerçek dosyalarla denemede (F3-32) görülen düzenler. Dosyalar uydurmadır; yalnızca düzen aynıdır.

type Duzenle = (s: { urun: ExcelJS.Worksheet; surec: ExcelJS.Worksheet; durum: ExcelJS.Worksheet }) => void

async function dosyadan(duzenle: Duzenle, durumVar = false): Promise<AktarimProjesi> {
  const k = await geciciKlasor()
  try {
    const t = join(k.yol, 't.xlsx'), d = join(k.yol, 'd.xlsx')
    await timelineYaz(t, { duzenle: (w) => duzenle({ urun: w.getWorksheet('Ürün Bilgisi')!, surec: w.getWorksheet('Süreç Takibi')!, durum: undefined as never }) })
    await durumYaz(d, { duzenle: (w) => { if (durumVar) duzenle({ urun: undefined as never, surec: undefined as never, durum: w.worksheets[0]! }) } })
    return aktarimProjesiKur({ ad: 'Uydurma Alfa', timeline: okuTimeline(await xlsxOku(t)), durum: durumVar ? okuDurum(await xlsxOku(d))[0]! : null, sablonGorevleri: VARSAYILAN_SABLON_V1.gorevler, kisiListesi: { kisiler: [] } })
  } finally {
    await k.temizle()
  }
}
const notlar = (p: AktarimProjesi) => p.notlar.map((n) => `${n.baslik} = ${n.metin}`)

describe('F3-34 tarihler', () => {
  const tarihFormulu = (h: ExcelJS.Cell, result: string | number | Date) => { h.value = { formula: '1+1', result } as ExcelJS.CellFormulaValue; h.numFmt = 'dd.mm.yyyy' }

  it('formülün yazı sonucu: tarihse okunur, değilse ("U.Y.") boş sayılır; hiçbir yerde geçersiz tarih yok', async () => {
    const p = await dosyadan(({ surec }) => {
      tarihFormulu(surec.getCell('E2'), 'U.Y.')
      for (let r = 5; r <= 34; r++) for (const s of ['D', 'F']) tarihFormulu(surec.getCell(`${s}${r}`), 'U.Y.')
      tarihFormulu(surec.getCell('G7'), '06.01.2026')
      tarihFormulu(surec.getCell('H7'), '07,02,2026')
      surec.getCell('K7').value = 1
      surec.getCell('E8').value = { formula: '1+1', result: 'U.Y.' }
    })
    expect(JSON.stringify(p)).not.toContain('NaN')
    expect(p.genel.hedefBitisTarihi).toBeNull()
    expect(p.gorevler.every((g) => g.planlananBaslangic === null && g.planlananBitis === null)).toBe(true)
    expect(p.gorevler[2]).toMatchObject({ gerceklesenBaslangic: '2026-01-06', gerceklesenBitis: '2026-02-07', durum: 'Tamamlandı' })
    expect(notlar(p).join('\n')).not.toMatch(/U\.Y|Planlanan/)
  })

  it('2000\'den önceki tarih boş sayılır: başlangıç tarihi boş dosyanın 1900\'lü tarihleri yazılmaz', async () => {
    const p = await dosyadan(({ surec }) => {
      tarihFormulu(surec.getCell('E2'), new Date(Date.UTC(1903, 1, 1)))
      for (let r = 5; r <= 34; r++) for (const s of ['D', 'F']) tarihFormulu(surec.getCell(`${s}${r}`), new Date(Date.UTC(1901 + (r % 3), 6, 9)))
    })
    expect(p.genel.hedefBitisTarihi).toBeNull()
    expect(p.gorevler.every((g) => g.planlananBaslangic === null && g.planlananBitis === null)).toBe(true)
    expect(notlar(p).join('\n')).not.toMatch(/190\d/)
  })

  it('virgüllü tarih ve biçimsiz gün sayısı okunur; okunamayan değer nota gider', async () => {
    const p = await dosyadan(({ urun }) => {
      urun.getCell('D25').value = '26,06,2026'
      Object.assign(urun.getCell('D26'), { value: 46083, numFmt: 'General' })
      urun.getCell('D35').value = 'yolda'
    })
    expect(p.menseiKartlari.slice(0, 2).map((k) => k.gelisTarihi)).toEqual(['2026-06-26', '2026-03-02'])
    expect(p.referansUrunler[0]!.gelisTarihi).toBeNull()
    expect(notlar(p)).toContain('REFERANS ÜRÜN BİLGİLERİ · Geliş Tarihi = Referans Ürün A: yolda')
  })

  it('tek hücre: ayraçlar, sınırlar ve olmayan tarih', () => {
    expect(['1.2.2026', '01/02/2026', '01-02-2026', '01,02,2026'].map(tarihOku)).toEqual(Array(4).fill('2026-02-01'))
    expect([36_526, 36_525, 46_083.75, 73_051, 5].map(tarihOku)).toEqual(['2000-01-01', null, '2026-03-02', null, null])
    expect(['31,02,2026', '12.05.1998', 'Mart 2026'].map(tarihOku)).toEqual([null, null, null])
    expect([new Date(1999, 11, 31), new Date(2000, 0, 1), new Date(NaN)].map(tarihOku)).toEqual([null, '2000-01-01', null])
    expect(['03,2028', '01,03,2028'].map(sktOku)).toEqual(['2028-03', '2028-03'])
  })
})
