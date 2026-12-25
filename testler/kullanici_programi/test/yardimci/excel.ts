import ExcelJS from 'exceljs'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { durumYaz, timelineYaz, type UydurSecenek } from '../../../raporlar/test/yardimci/uydur'

// Uydurma Excel dosyaları (yalnızca test; içerik testler/raporlar/test/yardimci/uydur.ts). urunAdi: Timeline › Ürün Adı
// hücresi; ilkHucre: durum sayfalarının ilk hücresi (null: boş).
export async function timelineDosyasi(yol: string, urunAdi: string | null = null, secenek: UydurSecenek = {}): Promise<string> {
  mkdirSync(dirname(yol), { recursive: true })
  await timelineYaz(yol, secenek)
  return duzenle(yol, (k) => void (k.worksheets[0].getCell('B4').value = urunAdi))
}
export async function durumDosyasi(yol: string, ilkHucre: (string | null)[] = [null], secenek: UydurSecenek = {}): Promise<string> {
  mkdirSync(dirname(yol), { recursive: true })
  await durumYaz(yol, { ...secenek, durumSayfaSayisi: ilkHucre.length })
  return duzenle(yol, (k) => ilkHucre.forEach((ad, i) => (k.worksheets[i].getCell('A1').value = ad)))
}
export async function baskaDosya(yol: string): Promise<string> {
  const k = new ExcelJS.Workbook()
  k.addWorksheet('Bütçe').getCell('A1').value = 'Uydurma bütçe'
  await k.xlsx.writeFile(yol)
  return yol
}
export async function duzenle(yol: string, f: (k: ExcelJS.Workbook) => void): Promise<string> {
  const k = new ExcelJS.Workbook()
  await k.xlsx.readFile(yol)
  f(k)
  await k.xlsx.writeFile(yol)
  return yol
}
