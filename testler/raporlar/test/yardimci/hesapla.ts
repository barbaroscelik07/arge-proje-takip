// Proje Raporu'nun formüllerini Excel olmadan yeniden hesaplar (HyperFormula; yalnızca testte kullanılır). Böylece dosyaya
// yazılan sonucun formülün sonucuyla aynı olduğu ve bir hücre değişince doğru hesapladığı görülür.
import type ExcelJS from 'exceljs'
import { HyperFormula, type RawCellContent } from 'hyperformula'

const GUN = 86_400_000
const seri = (d: Date): number => Math.round(d.getTime() / GUN) + 25_569

export const formulu = (h: ExcelJS.Cell): string | undefined => (h.isMerged && h.master !== h ? undefined : h.formula || undefined)
// Dosyadaki değer: formülde saklı sonuç; tarih Excel'in gün sayısı; boş hücre ''.
export function dosyadaki(h: ExcelJS.Cell): string | number | boolean {
  const v = formulu(h) === undefined ? h.value : h.result
  if (v instanceof Date) return seri(v)
  if (typeof v === 'object' && v !== null) return h.text
  return v ?? ''
}

export class Hesap {
  private readonly hf: HyperFormula
  constructor(kitap: ExcelJS.Workbook) {
    const sayfalar: Record<string, RawCellContent[][]> = {}
    for (const ws of kitap.worksheets) {
      const satirlar: RawCellContent[][] = Array.from({ length: ws.rowCount }, () => [])
      ws.eachRow((satir, r) => satir.eachCell((h, c) => {
        if (h.isMerged && h.master !== h) return
        const f = formulu(h)
        const d = dosyadaki(h)
        satirlar[r - 1]![c - 1] = f !== undefined ? `=${f}` : typeof d === 'string' && d !== '' ? `'${d}` : d
      }))
      sayfalar[ws.name] = satirlar.map((s) => Array.from(s, (x) => (x === undefined || x === '' ? null : x)))
    }
    this.hf = HyperFormula.buildFromSheets(sayfalar, { licenseKey: 'gpl-v3', dateFormats: [], useArrayArithmetic: true })
  }
  private adres(sayfa: string, hucre: string) {
    return this.hf.simpleCellAddressFromString(hucre, this.hf.getSheetId(sayfa)!)!
  }
  deger(sayfa: string, hucre: string): string | number | boolean {
    const v = this.hf.getCellValue(this.adres(sayfa, hucre))
    return typeof v === 'object' && v !== null ? `HATA ${v.value} ${v.message}` : (v ?? '')
  }
  yaz(sayfa: string, hucre: string, deger: string | number | Date | null): void {
    this.hf.setCellContents(this.adres(sayfa, hucre), [[deger instanceof Date ? seri(deger) : typeof deger === 'string' ? `'${deger}` : deger]])
  }
  // İki satırın yerini değiştirir (Excel'de sıralama gibi): formüller satırıyla gider.
  satirlariDegistir(sayfa: string, a: number, b: number): void {
    this.hf.swapRowIndexes(this.hf.getSheetId(sayfa)!, [[a - 1, b - 1], [b - 1, a - 1]])
  }
}
