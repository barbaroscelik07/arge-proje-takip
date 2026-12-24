import type ExcelJS from 'exceljs'
import { gorevlerSekmesi, gunFarki, gorevTarihHesaplari, type KartGorevi, type ProjeGorevleriVerisi } from '../../../veri/src/index.js'
import { gunYazisi } from '../durum/veri.js'
import { BANT_SATIRI, degerYaz, dolgu, etiket, metinDegeri, RENK, satirYuksekligi, sayfaAc, sayiDegeri, tabloBasligi, tarihDegeri, yazi, YOK, type Deger } from './gorunum.js'
import type { ProjeRaporuVerisi } from './rapor.js'
import { AYLAR, takvim, type Takvim } from './takvim.js'

// F4-05: Proje Raporu'nun Görevler sayfası ("RaporGorevler" çizimi).

const SUTUNLAR: ReadonlyArray<readonly [ad: string, px: number]> = [
  ['No', 36], ['Görev', 310], ['Durum', 100], ['Sorumlu', 100], ['Planlanan başlangıç', 86], ['Süre (gün)', 50], ['Planlanan bitiş', 86], ['Gerçekleşen başlangıç', 94], ['Gerçekleşen bitiş', 94], ['Sapma (gün)', 60]
]
const ILK_AY = SUTUNLAR.length + 1
const YARIM_AY = 17 // px
const SABLON_GOREV_SAYISI = 32 // bu kadar görev tek sayfaya sığdırılır
const RENKLER = { planlanan: 'BFE7EE', gerceklesen: '0E7490' } as const
const AY_CIZGISI = 'E3E8EF'

// Sapma = gerçekleşen süre − planlanan süre (TASARIM.md "Proje Raporu" 2; Timeline dosyasındaki gibi). Programın Görevler
// ekranındaki sapma bitiş tarihlerinin farkıdır; geç başlayıp zamanında süren görevde ikisi ayrıdır.
const planlananSure = (g: KartGorevi): number | null => {
  if (g.sure !== null) return g.sure
  const fark = g.planlananBaslangic.tarih !== null && g.planlananBitis.tarih !== null ? gunFarki(g.planlananBaslangic.tarih, g.planlananBitis.tarih) : null
  return fark === null || fark < 0 ? null : fark + 1
}

export function gorevlerSayfasi(kitap: ExcelJS.Workbook, p: ProjeRaporuVerisi): void {
  const { gruplar } = gorevlerSekmesi(p.veriler['gorevler'], null, p.bugun)
  const hesaplar = gorevTarihHesaplari({ gorevler: ((p.veriler['gorevler'] as Partial<ProjeGorevleriVerisi> | undefined)?.gorevler ?? {}) as ProjeGorevleriVerisi['gorevler'] })
  const gorevler = gruplar.flatMap((g) => g.gorevler)
  const t = takvim(gorevler, p.bugun)
  const [ozetSatiri, yilSatiri, aySatiri] = [BANT_SATIRI + 1, BANT_SATIRI + 2, BANT_SATIRI + 3]
  const ws = sayfaAc(kitap, {
    ad: 'Görevler', yon: 'landscape', sutunlar: [...SUTUNLAR.map(([, px]) => px), ...t.aylar.flatMap(() => [YARIM_AY, YARIM_AY])],
    basliklar: [yilSatiri, aySatiri], tekSayfa: gorevler.length <= SABLON_GOREV_SAYISI
  }, p)
  const son = ILK_AY - 1 + t.aylar.length * 2

  ws.mergeCells(ozetSatiri, 1, ozetSatiri, son)
  ws.getRow(ozetSatiri).height = 22
  Object.assign(ws.getCell(ozetSatiri, 1), { value: { richText: ozetYazisi(p, t) }, alignment: { vertical: 'middle', horizontal: 'left', indent: 1 } })
  basliklar(ws, yilSatiri, aySatiri, t)

  let r = aySatiri + 1
  for (const g of gruplar) {
    ws.mergeCells(r, 1, r, ILK_AY - 1)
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
    ws.getRow(r++).height = 18
    for (const gorev of g.gorevler) gorevSatiri(ws, r++, gorev, hesaplar[gorev.kimlik]?.gerceklesenSure ?? null, t, p.kapanmis)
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

function gorevSatiri(ws: ExcelJS.Worksheet, r: number, g: KartGorevi, gerceklesenSure: number | null, t: Takvim, projeKapanmis: boolean): void {
  const uygulanamaz = g.durum === 'Uygulanamaz'
  const bitti = g.durum === 'Tamamlandı'
  const sure = planlananSure(g)
  const sapma: Deger = bitti && gerceklesenSure !== null && sure !== null ? { value: gerceklesenSure - sure, numFmt: '+0;"−"0;0' } : YOK
  const tarihler: Deger[] = uygulanamaz
    ? [YOK, YOK, YOK, YOK, YOK]
    : [tarihDegeri(g.planlananBaslangic.tarih), sayiDegeri(sure), tarihDegeri(g.planlananBitis.tarih), tarihDegeri(g.gerceklesenBaslangic), bitti && g.gerceklesenBitis === null ? { value: 'Tarih girilmedi' } : tarihDegeri(g.gerceklesenBitis)]
  const degerler: Deger[] = [sayiDegeri(g.no), metinDegeri(g.ad), metinDegeri(g.durum), metinDegeri(g.sorumlu), ...tarihler, sapma]
  degerler.forEach((d, i) => {
    const geciken = i === 6 && g.gecikmeli && !projeKapanmis
    degerYaz(ws.getCell(r, i + 1), d, { orta: i !== 1, ...(uygulanamaz ? { renk: RENK.soluk } : geciken ? { renk: RENK.geciken, kalin: true } : {}) })
  })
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
