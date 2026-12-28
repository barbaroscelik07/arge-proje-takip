import type ExcelJS from 'exceljs'
import { gorevlerSekmesi, type KartGorevi } from '../../../veri/src/index.js'
import { gunYazisi } from '../durum/veri.js'
import { griBag, metinHucresi, sayiHucresi, tarihHucresi, type DuzenlenenHucre } from './deger.js'
import { BANT_SATIRI, degerYaz, dolgu, etiket, RENK, satirYuksekligi, sayfaAc, sayiDegeri, tabloBasligi, yazi, YOK, type Deger } from './gorunum.js'
import type { KartAdresleri } from './kart.js'
import type { ProjeRaporuVerisi } from './rapor.js'
import { AYLAR, takvim, type Takvim } from './takvim.js'

// F4-05: Proje Raporu'nun Görevler sayfası ("RaporGorevler" çizimi).

const SUTUNLAR: ReadonlyArray<readonly [ad: string, px: number]> = [
  ['No', 36], ['Görev', 310], ['Durum', 100], ['Sorumlu', 100], ['Planlanan başlangıç', 86], ['Süre (gün)', 50], ['Planlanan bitiş', 86], ['Gerçekleşen başlangıç', 94], ['Gerçekleşen bitiş', 94], ['Sapma (gün)', 60]
]
const KIMLIK_SUTUNU = SUTUNLAR.length + 1 // gizli
const ILK_AY = KIMLIK_SUTUNU + 1
const ILK_SATIR = BANT_SATIRI + 4 // ilk grup satırı
const YARIM_AY = 17 // px
const SABLON_GOREV_SAYISI = 32 // bu kadar görev tek sayfaya sığdırılır
const RENKLER = { planlanan: 'BFE7EE', gerceklesen: '0E7490' } as const
const AY_CIZGISI = 'E3E8EF'

// F4-04: Görev satırlarının "Görev no", "Durum" ve "Planlanan bitiş" aralıkları (Hesap sayfasının formülleri için).
export function gorevAraligi(p: ProjeRaporuVerisi): { no: string; durum: string; bitis: string } {
  const { gruplar } = gorevlerSekmesi(p.veriler['gorevler'], null, p.bugun)
  const son = Math.max(ILK_SATIR, ILK_SATIR - 1 + gruplar.reduce((t, g) => t + 1 + g.gorevler.length, 0))
  const aralik = (sutun: string) => `Görevler!$${sutun}$${ILK_SATIR}:$${sutun}$${son}`
  return { no: aralik('A'), durum: aralik('C'), bitis: aralik('G') }
}

export function gorevlerSayfasi(kitap: ExcelJS.Workbook, p: ProjeRaporuVerisi, kart: KartAdresleri): void {
  const { gruplar } = gorevlerSekmesi(p.veriler['gorevler'], null, p.bugun)
  const gorevler = gruplar.flatMap((g) => g.gorevler)
  const t = takvim(gorevler, p.bugun)
  const [ozetSatiri, yilSatiri, aySatiri] = [BANT_SATIRI + 1, BANT_SATIRI + 2, BANT_SATIRI + 3]
  const { ws } = sayfaAc(kitap, {
    ad: 'Görevler', yon: 'landscape', sutunlar: [...SUTUNLAR.map(([, px]) => px), 0, ...t.aylar.flatMap(() => [YARIM_AY, YARIM_AY])],
    basliklar: [yilSatiri, aySatiri], tekSayfa: gorevler.length <= SABLON_GOREV_SAYISI, kimlikSutunu: KIMLIK_SUTUNU
  }, { ...p, ad: griBag(kart.urunAdi, { value: p.ad }).deger })
  const son = t.aylar.length === 0 ? SUTUNLAR.length : ILK_AY - 1 + t.aylar.length * 2

  ws.mergeCells(ozetSatiri, 1, ozetSatiri, son)
  ws.getRow(ozetSatiri).height = 22
  Object.assign(ws.getCell(ozetSatiri, 1), { value: { richText: ozetYazisi(p, t) }, alignment: { vertical: 'middle', horizontal: 'left', indent: 1 } })
  basliklar(ws, yilSatiri, aySatiri, t)

  // F4-34: satır kimlikleri ve düzenlenebilen hücreler.
  ws.getCell(yilSatiri, KIMLIK_SUTUNU).value = 'baslik:gorevler'
  gorevHucreleri(null).forEach((h, i) => { if (h) p.program.ekle('Görevler', 'baslik:gorevler', i + 1, SUTUNLAR[i]![0], h) })
  let r = ILK_SATIR
  for (const g of gruplar) {
    ws.mergeCells(r, 1, r, SUTUNLAR.length)
    etiket(ws.getCell(r, 1), {
      richText: [
        { text: `${g.no} · ${g.ad}`, font: yazi({ kalin: true }) },
        { text: ` · ${g.tamamlanan} / ${g.uygulanabilir} tamamlandı${g.uygulanamaz > 0 ? ` · ${g.uygulanamaz} uygulanamaz` : ''}`, font: yazi() }
      ]
    })
    if (son >= ILK_AY) {
      ws.mergeCells(r, ILK_AY, r, son)
      etiket(ws.getCell(r, ILK_AY), null)
    }
    ws.getCell(r, KIMLIK_SUTUNU).value = `grup:${g.kimlik}`
    ws.getRow(r++).height = 18
    for (const gorev of g.gorevler) gorevSatiri(ws, r++, gorev, t, p)
  }
  // E 21: Uygulanamaz görevin tarihleri hücrede durur, "—" görünür; durum değişince geri gelir.
  if (r > ILK_SATIR) {
    ws.addConditionalFormatting({
      ref: `E${ILK_SATIR}:I${r - 1}`,
      rules: [{ type: 'expression', priority: 1, formulae: [`$C${ILK_SATIR}="Uygulanamaz"`], style: { numFmt: '"—";"—";"—"' } as Partial<ExcelJS.Style> }]
    })
  }
}

function ozetYazisi(p: ProjeRaporuVerisi, t: Takvim): ExcelJS.RichText[] {
  const yuzde = (y: number | null | undefined) => (y == null ? '—' : `%${y}`)
  const parcalar: ExcelJS.RichText[] = [{ text: `Genel ilerleme ${yuzde(p.genel.yuzde)} · Milestone ilerleme ${yuzde(p.milestone?.yuzde)}`, font: yazi({ kalin: true }) }]
  if (t.aylar.length === 0) return parcalar
  const isaret = (sembol: string, renk: string, ad: string) => parcalar.push({ text: `        ${sembol} `, font: yazi({ renk, kalin: true }) }, { text: ad, font: yazi() })
  isaret('■', RENKLER.planlanan, 'Planlanan')
  isaret('■', RENKLER.gerceklesen, 'Gerçekleşen')
  if (t.bugun !== null) isaret('|', RENK.grafit, `Bugün (${gunYazisi(p.bugun)})`)
  parcalar.push({ text: '        Her ay iki sütun: 1–15 ve 16–ay sonu', font: yazi({ renk: RENK.soluk }) })
  return parcalar
}

function basliklar(ws: ExcelJS.Worksheet, yilSatiri: number, aySatiri: number, t: Takvim): void {
  ws.getRow(yilSatiri).height = 16
  ws.getRow(aySatiri).height = 16
  SUTUNLAR.forEach(([ad], i) => {
    ws.mergeCells(yilSatiri, i + 1, aySatiri, i + 1)
    tabloBasligi(ws.getCell(yilSatiri, i + 1), ad, i !== 1)
  })
  t.aylar.forEach(({ yil, ay }, i) => {
    const c = ILK_AY + i * 2
    if (i === 0 || ay === 1) {
      const ayni = t.aylar.filter((a) => a.yil === yil).length
      ws.mergeCells(yilSatiri, c, yilSatiri, c + ayni * 2 - 1)
      tabloBasligi(ws.getCell(yilSatiri, c), yil, true)
    }
    ws.mergeCells(aySatiri, c, aySatiri, c + 1)
    const h = ws.getCell(aySatiri, c)
    tabloBasligi(h, AYLAR[ay - 1]!, true)
    const buAy = t.bugun !== null && Math.floor(t.bugun / 2) === i
    h.font = yazi({ renk: buAy ? RENK.grafit : RENK.beyaz, kalin: true, boyut: 8 })
    if (buAy) h.fill = dolgu(RENK.camgobegi)
  })
}

function gorevSatiri(ws: ExcelJS.Worksheet, r: number, g: KartGorevi, t: Takvim, p: ProjeRaporuVerisi): void {
  const uygulanamaz = g.durum === 'Uygulanamaz'
  // F4-04a: Süre ve sapma programdaki ortak hesaptan gelir (gorevTarihHesaplari; F3-20c, F3-20d).
  const sapma: Deger = g.sapma === null ? YOK : { value: g.sapma, numFmt: '+0;"−"0;0' }
  const hucreler = gorevHucreleri(g)
  const degerler: Deger[] = hucreler.map((h, i) => h?.deger ?? (i === 0 ? sayiDegeri(g.no) : sapma))
  const hesaplandi: Readonly<Record<number, boolean>> = { 4: g.planlananBaslangic.hesaplandi, 6: g.planlananBitis.hesaplandi }
  hucreler.forEach((h, i) => { if (h) p.program.ekle('Görevler', `gorev:${g.kimlik}`, i + 1, SUTUNLAR[i]![0], h, hesaplandi[i]) })
  degerler.forEach((d, i) => {
    const geciken = i === 6 && g.gecikmeli && !p.kapanmis
    degerYaz(ws.getCell(r, i + 1), d, { orta: i !== 1, ...(uygulanamaz ? { renk: RENK.soluk } : geciken ? { renk: RENK.geciken, kalin: true } : {}) })
  })
  ws.getCell(r, KIMLIK_SUTUNU).value = `gorev:${g.kimlik}`
  ws.getRow(r).height = satirYuksekligi([[g.ad, SUTUNLAR[1]![1]], [g.sorumlu ?? '', SUTUNLAR[3]![1]]])

  // Takvim: çubuklar satırdan ince görünsün diye üstte ve altta kalın beyaz çizgi; ay başında ince, bugünde koyu dik çizgi.
  const beyaz: Partial<ExcelJS.Border> = { style: 'thick', color: { argb: `FF${RENK.beyaz}` } }
  t.boya(g).forEach((renk, i) => {
    const h = ws.getCell(r, ILK_AY + i)
    if (renk) h.fill = dolgu(RENKLER[renk])
    const sol: Partial<ExcelJS.Border> | undefined = i === t.bugun ? { style: 'medium', color: { argb: `FF${RENK.grafit}` } } : i % 2 === 0 ? { style: 'thin', color: { argb: `FF${AY_CIZGISI}` } } : undefined
    h.border = { top: beyaz, bottom: beyaz, ...(sol ? { left: sol } : {}) }
  })
}

// Satırın düzenlenebilen hücreleri, sütun sırasıyla (görev no ve sapma düzenlenmez). g null: Excel'de eklenen satır.
function gorevHucreleri(g: KartGorevi | null): Array<DuzenlenenHucre | null> {
  const yer = (alan: string) => `gorevler/gorevler/${g?.kimlik ?? '*'}/${alan}`
  return [
    null, metinHucresi(g?.ad, yer('ad')), metinHucresi(g?.durum, yer('durum')), metinHucresi(g?.sorumlu, yer('sorumlu')),
    tarihHucresi(g?.planlananBaslangic.tarih, yer('planlanan_baslangic')), sayiHucresi(g?.sure, yer('sure')), tarihHucresi(g?.planlananBitis.tarih, yer('planlanan_bitis')),
    tarihHucresi(g?.gerceklesenBaslangic, yer('gerceklesen_baslangic')), tarihHucresi(g?.gerceklesenBitis, yer('gerceklesen_bitis')), null
  ]
}
