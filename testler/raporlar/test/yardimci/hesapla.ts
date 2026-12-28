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

const HARF = (c: number): string => { let s = ''; for (; c > 0; c = Math.floor((c - 1) / 26)) s = String.fromCharCode(65 + ((c - 1) % 26)) + s; return s }
const NO = (h: string): number => [...h].reduce((t, x) => t * 26 + x.charCodeAt(0) - 64, 0)
// Koşullu biçim formülünü ilk hücreden öteki hücreye kaydırır ($ olan kısım kaymaz).
const kaydir = (f: string, satir: number, sutun: number): string =>
  f.split(/("[^"]*")/).map((x, i) => (i % 2 === 1 ? x : x.replace(/(\$?)\b([A-Z]{1,3})(\$?)(\d+)\b/g, (_, d1: string, c: string, d2: string, r: string) => `${d1}${d1 ? c : HARF(NO(c) + sutun)}${d2}${d2 ? r : Number(r) + satir}`))).join('')

interface Arama { sayfa: string; esleme: string; sutun: string; taban: number; satir: number }

export class Hesap {
  private readonly hf: HyperFormula
  // HyperFormula, OFFSET'in hücreye göre değişen halini bilmez. Öncülün bitişini arayan OFFSET'lerin sonucu "Ara"
  // sayfasına yazılır ve değerler durulana kadar yinelenir; Excel'in yaptığı budur.
  private readonly aramalar: Arama[] = []
  constructor(private readonly kitap: ExcelJS.Workbook) {
    const sayfalar: Record<string, RawCellContent[][]> = {}
    for (const ws of kitap.worksheets) {
      const satirlar: RawCellContent[][] = Array.from({ length: ws.rowCount }, () => [])
      ws.eachRow((satir, r) => satir.eachCell((h, c) => {
        if (h.isMerged && h.master !== h) return
        const f = formulu(h)?.replace(/OFFSET\(\$([A-Z]+)\$(\d+),(MATCH\([^()]*\)),0\)/g, (_, sutun: string, taban: string, esleme: string) => {
          this.aramalar.push({ sayfa: ws.name, esleme, sutun, taban: Number(taban), satir: this.aramalar.length + 1 })
          return `Ara!$A$${this.aramalar.length}`
        })
        const d = dosyadaki(h)
        satirlar[r - 1]![c - 1] = f !== undefined ? `=${f}` : typeof d === 'string' && d !== '' ? `'${d}` : d
      }))
      sayfalar[ws.name] = satirlar.map((s) => Array.from(s, (x) => (x === undefined || x === '' ? null : x)))
    }
    this.hf = HyperFormula.buildFromSheets({ ...sayfalar, Ara: [[null]] }, { licenseKey: 'gpl-v3', dateFormats: [], useArrayArithmetic: true })
    this.durul()
  }
  private durul(): void {
    for (let tur = 0; tur < 60; tur++) {
      let degisti = false
      for (const { sayfa, esleme, sutun, taban, satir } of this.aramalar) {
        const sira = this.hf.calculateFormula(`=${esleme}`, this.hf.getSheetId(sayfa)!)
        const v = typeof sira === 'number' ? this.hf.getCellValue(this.adres(sayfa, `${sutun}${taban + sira}`)) : null
        const yeni: RawCellContent = typeof v === 'number' ? v : typeof sira === 'number' ? '=""' : '=NA()'
        const hedef = this.adres('Ara', `A${satir}`)
        const eski = this.hf.getCellFormula(hedef) ?? this.hf.getCellValue(hedef)
        if (eski === yeni) continue
        this.hf.setCellContents(hedef, [[yeni]])
        degisti = true
      }
      if (!degisti) return
    }
    throw new Error('Formüller durulmadı: döngüsel başvuru')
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
    this.durul()
  }
  // İki satırın yerini değiştirir (Excel'de sıralama gibi): formüller satırıyla gider.
  satirlariDegistir(sayfa: string, a: number, b: number): void {
    this.hf.swapRowIndexes(this.hf.getSheetId(sayfa)!, [[a - 1, b - 1], [b - 1, a - 1]])
  }
  // Verilen satırın üstüne boş satır ekler; formüllerin aralıkları Excel'deki gibi genişler. (Öncül aramaları kaymaz.)
  satirEkle(sayfa: string, satir: number): void {
    this.hf.addRows(this.hf.getSheetId(sayfa)!, [satir - 1, 1])
  }
  // Hücrede geçerli olan koşullu biçim: önceliği en yüksek kuralın biçimi.
  kosullu(sayfa: string, satir: number, sutun: number): Partial<ExcelJS.Style> | null {
    const bicimler = (this.kitap.getWorksheet(sayfa) as unknown as { conditionalFormattings: Array<{ ref: string; rules: Array<{ priority: number; formulae: string[]; style: Partial<ExcelJS.Style> }> }> }).conditionalFormattings
    const kurallar = bicimler.flatMap(({ ref, rules }) => {
      const araliklar = ref.split(' ').map((x) => /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(x)!).map((m) => ({ c1: NO(m[1]!), r1: Number(m[2]), c2: NO(m[3]!), r2: Number(m[4]) }))
      if (!araliklar.some((x) => satir >= x.r1 && satir <= x.r2 && sutun >= x.c1 && sutun <= x.c2)) return []
      return rules.map((k) => ({ ...k, dr: satir - araliklar[0]!.r1, dc: sutun - araliklar[0]!.c1 }))
    }).sort((a, b) => a.priority - b.priority)
    for (const k of kurallar) {
      const v = this.hf.calculateFormula(`=${kaydir(k.formulae[0]!, k.dr, k.dc)}`, this.hf.getSheetId(sayfa)!)
      if (typeof v === 'object' && v !== null) throw new Error(`Koşullu biçim hatası ${sayfa} ${HARF(sutun)}${satir}`)
      if (v === true) return k.style
    }
    return null
  }
}
