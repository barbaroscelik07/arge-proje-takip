import ExcelJS from 'exceljs'
import type { HamDeger, Sayfa as SayfaTipi } from './sayfa.js'
import { Sayfa } from './sayfa.js'

const HATA = /^#(REF!|N\/A|VALUE!|DIV\/0!|NAME\?|NUM!|NULL!)$/

// exceljs hücre değerini ham değere çevirir. Formül hücrelerinde önbellekteki sonuç kullanılır;
// hata sonuçları (#REF! gibi) null olur.
function cevir(v: unknown): HamDeger {
  if (v === null || v === undefined) return null
  if (v instanceof Date) return v
  if (typeof v === 'number' || typeof v === 'boolean') return v
  if (typeof v === 'string') return HATA.test(v.trim()) ? null : v
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>
    if ('error' in o) return null
    if ('formula' in o || 'sharedFormula' in o) return cevir(o['result'])
    if ('richText' in o && Array.isArray(o['richText'])) {
      return (o['richText'] as Array<{ text: string }>).map((t) => t.text).join('')
    }
    if ('text' in o) return cevir(o['text'])
  }
  return null
}

// Excel dosyasını sayfa sayfa ham değerlerle okur. Dosyaya yazılmaz; kaynak dosya değiştirilmez.
export async function xlsxOku(yol: string): Promise<SayfaTipi[]> {
  const kitap = new ExcelJS.Workbook()
  await kitap.xlsx.readFile(yol)
  const sayfalar: SayfaTipi[] = []
  for (const ws of kitap.worksheets) {
    const satirSayisi = ws.rowCount
    const sutunSayisi = ws.columnCount
    const izgara: HamDeger[][] = [[]]
    for (let r = 1; r <= satirSayisi; r++) {
      const satir: HamDeger[] = [null]
      for (let c = 1; c <= sutunSayisi; c++) {
        satir.push(cevir(ws.getCell(r, c).value))
      }
      izgara.push(satir)
    }
    sayfalar.push(new Sayfa(ws.name, satirSayisi, sutunSayisi, izgara))
  }
  return sayfalar
}
