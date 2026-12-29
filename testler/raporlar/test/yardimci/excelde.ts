// Kullanıcının Proje Raporu'nda Excel'de yaptığı değişikliklerin denenmesi (F5-43, F5-44).
import { fileURLToPath } from 'node:url'
import ExcelJS from 'exceljs'
import { projeRaporu, projeRaporuOku, type OkunanRapor, type YeniSatir } from '../../../../ortak/raporlar/src/index.js'
import { VARSAYILAN_MILESTONE_TANIMI } from '../../../../ortak/veri/src/index.js'
import { KAYNAKLAR, KIMLIKLER } from './kaynaklar.js'

export type Veri = Record<string, any>
export const DOSYALAR = fileURLToPath(new URL('../dosyalar/', import.meta.url))
export const [KART, GOREVLER, TEDARIK] = ['Proje Kartı', 'Görevler', 'Tedarik']
const KIMLIK: Record<string, number> = { [KART]: 51, [GOREVLER]: 13, [TEDARIK]: 12 }
export const gun = (iso: string) => new Date(`${iso}T00:00:00Z`)

export async function dosya(veriler: Veri, degistir: (d: Duzenleme) => void = () => {}): Promise<Uint8Array> {
  const ilk = await projeRaporu({ veriler, tanim: VARSAYILAN_MILESTONE_TANIMI, simdi: new Date(2026, 11, 28, 15, 5), kimlik: KIMLIKLER }, KAYNAKLAR)
  const kitap = new ExcelJS.Workbook()
  await kitap.xlsx.load(ilk.buffer as ArrayBuffer)
  degistir(new Duzenleme(kitap))
  return new Uint8Array(await kitap.xlsx.writeBuffer())
}
export async function oku(d: string | Uint8Array): Promise<OkunanRapor> {
  const s = await projeRaporuOku(d)
  if (s.tur !== 'rapor') throw new Error(s.tur)
  return s.rapor
}
export const okunan = async (veriler: Veri, degistir?: (d: Duzenleme) => void): Promise<OkunanRapor> => oku(await dosya(veriler, degistir))

// Kullanıcının Excel'de yaptıkları; hücre, satırının kimliği ve sütun başlığıyla bulunur.
export class Duzenleme {
  constructor(readonly kitap: ExcelJS.Workbook) {}
  sayfa(ad: string): ExcelJS.Worksheet { return this.kitap.getWorksheet(ad)! }
  satir(sayfa: string, kimlik: string): number { return this.satirSutunda(sayfa, kimlik, KIMLIK[sayfa]!) }
  satirSutunda(sayfa: string, kimlik: string, sutun: number): number {
    const ws = this.sayfa(sayfa)
    for (let r = 1; r <= ws.rowCount; r++) { const h = ws.getCell(r, sutun); if (!(h.isMerged && h.master !== h) && h.value === kimlik) return r }
    throw new Error(`${sayfa} ${kimlik} yok`)
  }
  sutun(sayfa: string, baslik: string, basligi = sayfa === GOREVLER ? 'baslik:gorevler' : 'baslik:tedarik'): number {
    const ws = this.sayfa(sayfa)
    const r = this.satir(sayfa, basligi)
    for (let c = 1; c < KIMLIK[sayfa]!; c++) if (ws.getCell(r, c).value === baslik) return c
    throw new Error(`${sayfa} ${baslik} yok`)
  }
  hucre(sayfa: string, kimlik: string, baslik: string, basligi?: string): ExcelJS.Cell { return this.sayfa(sayfa).getCell(this.satir(sayfa, kimlik), this.sutun(sayfa, baslik, basligi)) }
  gorev(kimlik: string, baslik: string): ExcelJS.Cell { return this.hucre(GOREVLER, `gorev:${kimlik}`, baslik) }
  siparis(kimlik: string, baslik: string): ExcelJS.Cell { return this.hucre(TEDARIK, kimlik, baslik) }
  // Etiketin sağındaki değer hücresi.
  alan(etiket: string): ExcelJS.Cell {
    const ws = this.sayfa(KART)
    for (let r = 1; r <= ws.rowCount; r++) for (let c = 1; c <= 44; c++) { const h = ws.getCell(r, c); if (h.value === etiket && h.master === h) return ws.getCell(r, c + 7) }
    throw new Error(`${etiket} yok`)
  }
  yeniGorevSatiri(i = 0): (baslik: string) => ExcelJS.Cell { const r = this.satir(GOREVLER, 'eklenen') + 1 + i; return (b) => this.sayfa(GOREVLER).getCell(r, this.sutun(GOREVLER, b)) }
  yeniSiparisSatiri(i = 0): (baslik: string) => ExcelJS.Cell {
    const ws = this.sayfa(TEDARIK)
    const ilk = this.satir(TEDARIK, 'baslik:tedarik')
    let r = ilk + 1
    while (ws.getCell(r, 12).value !== null) r++
    return (b) => ws.getCell(r + i, this.sutun(TEDARIK, b))
  }
  // Satırı bütün sütunlarıyla başka satıra kopyalar (kimliği dahil) ya da siler (boşaltır).
  kopyala(sayfa: string, nereden: number, nereye: number): void { const ws = this.sayfa(sayfa); for (let c = 1; c <= KIMLIK[sayfa]!; c++) { const [a, b] = [ws.getCell(nereden, c), ws.getCell(nereye, c)]; b.value = a.formula ? { formula: a.formula, result: a.result as string } : a.value; b.numFmt = a.numFmt } }
  bosalt(sayfa: string, r: number): void { const ws = this.sayfa(sayfa); for (let c = 1; c <= KIMLIK[sayfa]!; c++) ws.getCell(r, c).value = null }
  degistir(sayfa: string, a: number, b: number): void { this.kopyala(sayfa, a, 900); this.kopyala(sayfa, b, a); this.kopyala(sayfa, 900, b); this.bosalt(sayfa, 900) }
}

export const kisa = (r: Pick<OkunanRapor, 'degisenler'>) => r.degisenler.map((d) => [[d.yer.satir, ...(d.yer.sutun ? [d.yer.sutun] : [])].join(' · '), d.deger])
export const metinler = (r: Pick<OkunanRapor, 'uyarilar'>) => r.uyarilar.map((u) => u.metin)
export const degerleri = (y: YeniSatir) => Object.fromEntries(y.degerler.map((d) => [d.alan, d.deger]))
export const BOS = { degisenler: [], yeniSatirlar: [], silinenler: [], uyarilar: [] }
