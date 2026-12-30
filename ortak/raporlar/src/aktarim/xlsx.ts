import { readFile } from 'node:fs/promises'
import ExcelJS from 'exceljs'
import { sayfayiBul, xmlCoz } from '../milestone/hucreYazma.js'
import type { HamDeger, Sayfa as SayfaTipi } from './sayfa.js'
import { Sayfa } from './sayfa.js'

const HATA = /^#(REF!|N\/A|VALUE!|DIV\/0!|NAME\?|NUM!|NULL!)$/

const BOS_SATIR: never[] = []

// exceljs hücre değerini ham değere çevirir. Formül hücrelerinde önbellekteki sonuç kullanılır;
// hata sonuçları (#REF! gibi) null olur.
function cevir(v: unknown): HamDeger {
  if (v === null || v === undefined) return null
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v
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

// Formül hücresinin dosyada saklı yazı sonucu.
function formulYazisi(xml: string, adres: string): string | null {
  const hucre = new RegExp(`<c [^>]*\\br="${adres}"[^>]*>([\\s\\S]*?)</c>`).exec(xml)?.[1]
  const v = hucre === undefined ? undefined : /<v[^>]*>([\s\S]*?)<\/v>/.exec(hucre)?.[1]
  return v === undefined ? null : xmlCoz(v)
}

// Excel dosyasını sayfa sayfa ham değerlerle okur. Dosyaya yazılmaz; kaynak dosya değiştirilmez.
export async function xlsxOku(yol: string): Promise<SayfaTipi[]> {
  const kitap = new ExcelJS.Workbook()
  const dosya = await readFile(yol)
  await kitap.xlsx.load(dosya as unknown as ArrayBuffer)
  const sayfalar: SayfaTipi[] = []
  for (const ws of kitap.worksheets) {
    // F4-48: Satır silinip kaydedilince sayfanın son satırı (1.048.576) boş olarak yazılabilir; yalnızca bilgi olan son satıra
    // kadar okunur, aradaki boş satırların hücresi oluşturulmaz.
    const dolular = new Set<number>()
    let satirSayisi = 0
    ws.eachRow((_, r) => { dolular.add(r); satirSayisi = r })
    const sutunSayisi = ws.columnCount
    const izgara: HamDeger[][] = [[]]
    const bicimler: Array<Array<string | undefined>> = [[]]
    const formuller = new Set<string>()
    let sayfaXml: string | null = null
    for (let r = 1; r <= satirSayisi; r++) {
      if (!dolular.has(r)) { izgara.push(BOS_SATIR); bicimler.push(BOS_SATIR); continue }
      const satir: HamDeger[] = [null]
      const bicimSatiri: Array<string | undefined> = [undefined]
      for (let c = 1; c <= sutunSayisi; c++) {
        const hucre = ws.getCell(r, c)
        // Birleşik alanda değer yalnızca sol üst hücrededir; exceljs ötekilerde de aynı değeri verir.
        const altHucre = hucre.isMerged && hucre.master.address !== hucre.address
        const formul = !altHucre && hucre.type === ExcelJS.ValueType.Formula
        // Tarih biçimli hücrede formülün sonucu yazıysa exceljs yazıyı geçersiz tarihe çevirir; yazı XML'den okunur.
        if (formul && hucre.result instanceof Date && Number.isNaN(hucre.result.getTime())) {
          sayfaXml ??= sayfayiBul(dosya, ws.name).xml
          satir.push(cevir(formulYazisi(sayfaXml, hucre.address)))
        } else satir.push(altHucre ? null : cevir(hucre.value))
        if (formul) formuller.add(`${r}:${c}`)
        bicimSatiri.push(typeof hucre.numFmt === 'string' ? hucre.numFmt : undefined)
      }
      izgara.push(satir)
      bicimler.push(bicimSatiri)
    }
    sayfalar.push(new Sayfa(ws.name, satirSayisi, sutunSayisi, izgara, bicimler, formuller))
  }
  return sayfalar
}
