import ExcelJS from 'exceljs'
import { satirSayisi } from '../durum/duzen.js'
import { basiniAl } from './genisKarakter.js'

// F4-03: Proje Raporu sayfalarının ortak görünümü (TASARIM.md "Proje Raporu (Excel)" → Görünüm, Yazdırma). Üç sayfa da
// buradaki işlevlerle kurulur: grafit bant, bölüm / tablo başlığı ve etiket biçimi, değer hücreleri, yazdırma ayarları.
// Sütun genişlikleri çizimdeki gibi px'tir.

export const RENK = {
  grafit: '1F2933',
  camgobegi: '22B8CF',
  tabloBasligi: '334155',
  etiket: 'E8F6F9',
  cizgi: 'D3DBE5',
  soluk: '5B6576',
  geciken: 'B42318',
  bantYazisi: 'C9D2DD',
  hesap: 'F1F4F8', // hesaplanan ve başka yerden gelen (gri) hücre
  baglanti: '0E7490',
  beyaz: 'FFFFFF',
  yazi: '0F1B2D'
} as const

export const BANT_SATIRI = 3 // bant ve altındaki camgöbeği çizgi; içerik 4. satırdan başlar
const LOGO = { width: 118, height: 52 } // px
const PX_EMU = 9525

export const dolgu = (renk: string): ExcelJS.Fill => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${renk}` } })
export const yazi = (d: { renk?: string; kalin?: boolean; boyut?: number } = {}): Partial<ExcelJS.Font> => ({ name: 'Arial', size: d.boyut ?? 10, bold: d.kalin ?? false, color: { argb: `FF${d.renk ?? RENK.yazi}` } })
const cizgi: Partial<ExcelJS.Border> = { style: 'thin', color: { argb: `FF${RENK.cizgi}` } }
const CERCEVE: Partial<ExcelJS.Borders> = { top: cizgi, bottom: cizgi, left: cizgi, right: cizgi }
const HIZA = (orta = false): Partial<ExcelJS.Alignment> => ({ vertical: 'middle', wrapText: true, ...(orta ? { horizontal: 'center' } : { horizontal: 'left', indent: 1 }) })

// ---------------------------------------------------------------- değerler (tarih ve sayı gerçektir)

export interface Deger { value: ExcelJS.CellValue; numFmt?: string }
export const YOK: Deger = { value: '—' }
export const BOS: Deger = { value: null } // düzenlenen hücrede boş bilgi "—" değil boştur (E 8)
// Formül, o andaki sonucuyla yazılır: önizlemede boş görünmez (E 1). Boş sonuç boş metindir.
// Formül hücresi "metin" biçiminde olamaz: Excel'de açılıp onaylanınca formül yazıya dönerdi.
export function formul(formula: string, { value, numFmt }: Deger): Deger {
  return { value: { formula, result: value ?? '' } as ExcelJS.CellFormulaValue, ...(numFmt === undefined || numFmt === '@' ? {} : { numFmt }) }
}

const HUCRE_SINIRI = 32_767 // Excel hücresine sığan en çok karakter; aşılırsa Excel dosyayı bozuk sayar
export const metinDegeri = (m: string | null | undefined): Deger => (m == null || m.trim() === '' ? BOS : { value: m.length > HUCRE_SINIRI ? `${basiniAl(m, HUCRE_SINIRI - 1)}…` : m })
export const sayiDegeri = (s: number | null): Deger => (s === null ? BOS : { value: s })
// "YYYY-AA-GG" → gerçek tarih. Excel'in tarihleri 1900'de başlar; daha eskisi yazı olarak kalır.
export function tarihDegeri(iso: string | null): Deger {
  if (iso === null || iso === '') return BOS
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso < '1900-03-01') return { value: iso.split('-').reverse().join('.') }
  return { value: new Date(`${iso}T00:00:00Z`), numFmt: 'dd.mm.yyyy' }
}
// "YYYY-AA" → ayın ilk günü; "06.2029" görünür.
export const ayDegeri = (ay: string | null): Deger => {
  const m = /^(\d{4}-\d{2})/.exec(ay ?? '')
  return m ? { value: new Date(`${m[1]}-01T00:00:00Z`), numFmt: 'mm.yyyy' } : metinDegeri(ay)
}
// Hücrede sayı durur, birim biçimdedir ("5 kg").
export const miktarDegeri = (m: { sayi: number; birim: string } | null): Deger => (m === null ? BOS : { value: m.sayi, numFmt: `General" ${m.birim.replace(/["\\]/g, '')}"` })

// ---------------------------------------------------------------- hücreler

export interface Bicim { orta?: boolean; renk?: string; kalin?: boolean; gri?: boolean } // gri: elle değiştirilmeyen hücre

export function degerYaz(h: ExcelJS.Cell, d: Deger, b: Bicim = {}): void {
  h.value = d.value
  if (d.numFmt !== undefined) h.numFmt = d.numFmt
  h.font = yazi(b)
  if (b.gri) h.fill = dolgu(RENK.hesap)
  h.border = CERCEVE
  h.alignment = HIZA(b.orta)
}

function baslik(h: ExcelJS.Cell, value: ExcelJS.CellValue, zemin: string, font: Partial<ExcelJS.Font>, orta = false): void {
  h.value = value
  h.fill = dolgu(zemin)
  h.font = font
  h.border = CERCEVE
  h.alignment = HIZA(orta)
}
export const bolumBasligi = (h: ExcelJS.Cell, ad: string): void => baslik(h, ad, RENK.grafit, yazi({ renk: RENK.beyaz, kalin: true, boyut: 11 }))
export const tabloBasligi = (h: ExcelJS.Cell, ad: ExcelJS.CellValue, orta = false): void => baslik(h, ad, RENK.tabloBasligi, yazi({ renk: RENK.beyaz, kalin: true }), orta)
export const etiket = (h: ExcelJS.Cell, ad: ExcelJS.CellValue): void => baslik(h, ad, RENK.etiket, yazi({ kalin: true }))

// Satır yüksekliği (pt): en çok yer tutan hücreye göre. Excel birleşik hücrede kendiliğinden ayarlamadığı için hesaplanır.
// Arial, tahminin yapıldığı IBM Plex Sans'tan dar olduğu için yazı boyutu (13,3 px) küçültülerek verilir.
export function satirYuksekligi(hucreler: ReadonlyArray<readonly [metin: string, genislikPx: number]>, enAz = 18): number {
  return Math.min(409, Math.max(enAz, 5 + 13 * Math.max(1, ...hucreler.map(([m, px]) => satirSayisi(m, px - 16, 11.5)))))
}

// ---------------------------------------------------------------- açılır liste ve tarih denetimi (E 5)

// Seçenekleri değişmeyen hücre: listede olmayan yazı kabul edilmez.
export const listeDenetimi = (ad: string, secenekler: ReadonlyArray<string | number>): ExcelJS.DataValidation => ({
  type: 'list', allowBlank: true, formulae: [`"${secenekler.join(',')}"`], showErrorMessage: true, errorStyle: 'stop', errorTitle: ad, error: 'Lütfen listeden seçin.'
})
// F4-50: Listede olmayan da yazılabilir; Excel önce uyarır. Seçenekler çok ya da virgüllü olabildiği için bir aralıktan gelir.
export const onerilenListe = (ad: string, aralik: string, uyari: string): ExcelJS.DataValidation => ({
  type: 'list', allowBlank: true, formulae: [aralik], showErrorMessage: true, errorStyle: 'warning', errorTitle: ad, error: uyari
})
export const tarihDenetimi = (): ExcelJS.DataValidation => ({
  type: 'date', operator: 'between', allowBlank: true, formulae: [new Date(Date.UTC(1990, 0, 1)), new Date(Date.UTC(2199, 11, 31))], showErrorMessage: true, errorStyle: 'stop', errorTitle: 'Tarih', error: 'Bir tarih yazın (ör. 15.03.2027).'
})

// Aralığa tek kayıt olarak yazılır (exceljs'in türlerinde yoktur).
export const denetimEkle = (ws: ExcelJS.Worksheet, aralik: string, d: ExcelJS.DataValidation): void => (ws as unknown as { dataValidations: { add: (a: string, d: ExcelJS.DataValidation) => void } }).dataValidations.add(aralik, d)

// ---------------------------------------------------------------- sayfa

export interface SayfaBilgisi {
  ad: string // sayfa sekmesi ve bantta "Proje Raporu · <ad>"
  yon: 'portrait' | 'landscape'
  sutunlar: readonly number[] // px
  basliklar: readonly [ilk: number, son: number] // dondurulan ve yazdırırken yinelenen başlık satırları
  tekSayfa?: boolean // yazdırırken yüksekliği de bir sayfaya sığdırır
  kimlikSutunu: number // satır kimliklerinin gizli sütunu (F4-34)
}

export function sayfaAc(kitap: ExcelJS.Workbook, s: SayfaBilgisi, proje: { ad: Deger; simdi: Date; logo: number }): { ws: ExcelJS.Worksheet; adHucresi: ExcelJS.Cell } {
  const ws = kitap.addWorksheet(s.ad, {
    views: [{ state: 'frozen', ySplit: s.basliklar[1], showGridLines: false }],
    pageSetup: {
      paperSize: 9, orientation: s.yon, fitToPage: true, fitToWidth: 1, fitToHeight: s.tekSayfa ? 1 : 0, horizontalCentered: true,
      margins: { left: 0.4, right: 0.4, top: 0.4, bottom: 0.6, header: 0.2, footer: 0.3 },
      printTitlesRow: `${s.basliklar[0]}:${s.basliklar[1]}`
    },
    headerFooter: { oddFooter: '&R&"Arial,Regular"&8Sayfa &P / &N' }
  })
  s.sutunlar.forEach((px, i) => { ws.getColumn(i + 1).width = px / 7 })
  ws.getColumn(s.kimlikSutunu).hidden = true

  // Bant: solda logo, yanında proje adı ve sayfa adı, sağda rapor tarihi; altında ince camgöbeği çizgi.
  const son = s.sutunlar.length
  for (let c = 1; c <= son; c++) {
    for (const r of [1, 2]) ws.getCell(r, c).fill = dolgu(RENK.grafit)
    ws.getCell(BANT_SATIRI, c).fill = dolgu(RENK.camgobegi)
  }
  ws.getRow(1).height = 28
  ws.getRow(2).height = 20
  ws.getRow(BANT_SATIRI).height = 3
  ws.addImage(proje.logo, { tl: { nativeCol: 0, nativeColOff: 8 * PX_EMU, nativeRow: 0, nativeRowOff: 6 * PX_EMU } as ExcelJS.Anchor, ext: LOGO })

  // Tarih sağdaki en az 130 px'lik sütunlarda, başlık logonun sağından oraya kadar.
  let tarihIlk = son
  for (let px = s.sutunlar[son - 1]!; px < 130 && tarihIlk > 2; px += s.sutunlar[tarihIlk - 1]!) tarihIlk--
  let baslikIlk = 1
  let solda = 0
  while (baslikIlk < tarihIlk - 1 && solda + s.sutunlar[baslikIlk - 1]! <= LOGO.width + 20) solda += s.sutunlar[baslikIlk++ - 1]!
  const girinti = Math.max(1, Math.ceil((LOGO.width + 20 - solda) / 9))
  const yaz = (r: number, c1: number, c2: number, d: Deger, font: Partial<ExcelJS.Font>, alignment: Partial<ExcelJS.Alignment>) => {
    if (c2 > c1) ws.mergeCells(r, c1, r, c2)
    Object.assign(ws.getCell(r, c1), { value: d.value, font, alignment, ...(d.numFmt ? { numFmt: d.numFmt } : {}) })
  }
  const t = proje.simdi
  const an: Deger = { value: new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate(), t.getHours(), t.getMinutes())), numFmt: 'dd.mm.yyyy hh:mm' }
  yaz(1, baslikIlk, tarihIlk - 1, proje.ad, yazi({ renk: RENK.beyaz, kalin: true, boyut: 16 }), { vertical: 'bottom', horizontal: 'left', indent: girinti, shrinkToFit: true })
  yaz(2, baslikIlk, tarihIlk - 1, { value: `Proje Raporu · ${s.ad}` }, yazi({ renk: RENK.bantYazisi }), { vertical: 'top', horizontal: 'left', indent: girinti })
  yaz(1, tarihIlk, son, { value: 'Rapor tarihi' }, yazi({ renk: RENK.bantYazisi }), { vertical: 'bottom', horizontal: 'right', indent: 1 })
  yaz(2, tarihIlk, son, an, yazi({ renk: RENK.beyaz, kalin: true }), { vertical: 'top', horizontal: 'right', indent: 1 })
  return { ws, adHucresi: ws.getCell(1, baslikIlk) }
}
