import type ExcelJS from 'exceljs'
import { bilgiAlaniDegeri, GOREV_DURUMLARI, gorevlerSekmesi, gorevTarihHesaplari, type GorevlerSekmesi, type KartGorevi, type ProjeGorevleriVerisi } from '../../../veri/src/index.js'
import { KAPANMIS } from '../durum/veri.js'
import { gorunenYazi, gri, griBag, metinHucresi, sayiHucresi, tarihHucresi, type Hucre } from './deger.js'
import { BANT_SATIRI, degerYaz, denetimEkle, etiket, formul, listeDenetimi, RENK, satirYuksekligi, sayfaAc, sayiDegeri, tabloBasligi, tarihDegeri, tarihDenetimi, yazi, YOK, type Deger } from './gorunum.js'
import { ILERLEME_HUCRELERI } from './hesap.js'
import type { KartAdresleri } from './kart.js'
import type { ProjeRaporuVerisi } from './rapor.js'
import { AYLAR, takvimAylari, type TakvimAyi } from './takvim.js'

// F4-05: Proje Raporu'nun Görevler sayfası ("RaporGorevler" çizimi). F4-35 – F4-37: Excel'de çalışır (E 2–6, 21, 22):
// bitiş, sapma, öncülden gelen başlangıç ve grup sayıları formüldür; takvim koşullu biçimle boyanır; altta yeni görevler
// için hazır satırlar vardır. Hesaplar programdakiyle aynıdır (gorevHesaplari.ts, ilerleme.ts).

export const GOREVLER_SAYFASI = 'Görevler'
export const GOREV_SUTUNLARI: ReadonlyArray<readonly [ad: string, px: number]> = [
  ['No', 36], ['Görev', 310], ['Durum', 100], ['Sorumlu', 100], ['Öncül görev no', 66], ['Planlanan başlangıç', 86], ['Süre (gün)', 50], ['Planlanan bitiş', 86],
  ['Gerçekleşen başlangıç', 94], ['Gerçekleşen bitiş', 94], ['Sapma (gün)', 60], ['Açıklama', 200]
]
const SUTUNLAR = GOREV_SUTUNLARI
const KIMLIK_SUTUNU = SUTUNLAR.length + 1 // gizli
const ILK_AY = KIMLIK_SUTUNU + 1
const [OZET_SATIRI, AYAR_SATIRI, YIL_SATIRI, AY_SATIRI] = [BANT_SATIRI + 1, BANT_SATIRI + 2, BANT_SATIRI + 3, BANT_SATIRI + 4]
const ILK_SATIR = AY_SATIRI + 1 // ilk grup satırı
const KAPALI = `$B$${AYAR_SATIRI}` // gizli satırda: proje kapanmışsa 1
const GRUP_ADI_SUTUNU = 4 // grup adı ilk dört sütunda, sayıları sağında
const YARIM_AY = 17 // px
const SABLON_GOREV_SAYISI = 32 // bu kadar görev tek sayfaya sığdırılır
const BOS_GOREV = 8 // "Excel'de eklenen görevler"
const RENKLER = { planlanan: 'BFE7EE', gerceklesen: '0E7490' } as const
const AY_CIZGISI = 'E3E8EF'

interface Yerlesim { gruplar: GorevlerSekmesi['gruplar']; sonGorev: number; son: number } // satır no: son görev; son boş görev satırı
function yerlesim(p: ProjeRaporuVerisi): Yerlesim {
  const { gruplar } = gorevlerSekmesi(p.veriler['gorevler'], null, p.bugun)
  const sonGorev = ILK_SATIR - 1 + gruplar.reduce((t, g) => t + 1 + g.gorevler.length, 0)
  return { gruplar, sonGorev, son: sonGorev + 1 + BOS_GOREV }
}

// F4-04: Görev satırlarının aralıkları, Excel'de eklenen görevler dahil (Hesap sayfasının formülleri için). Görev adı
// yazılmamış satır hiçbir hesaba girmez (E 22).
export function gorevAraligi(p: ProjeRaporuVerisi): { no: string; ad: string; durum: string; bitis: string } {
  const { son } = yerlesim(p)
  const aralik = (sutun: string) => `${GOREVLER_SAYFASI}!$${sutun}$${ILK_SATIR}:$${sutun}$${son}`
  return { no: aralik('A'), ad: aralik('B'), durum: aralik('C'), bitis: aralik('H') }
}

export function gorevlerSayfasi(kitap: ExcelJS.Workbook, p: ProjeRaporuVerisi, kart: KartAdresleri): void {
  const { gruplar, sonGorev, son } = yerlesim(p)
  const gorevler = gruplar.flatMap((g) => g.gorevler)
  const baslangic = bilgiAlaniDegeri(p.veriler['genel'], 'genel', 'baslangic_tarihi')
  const aylar = takvimAylari(gorevler, p.bugun, typeof baslangic === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(baslangic) ? baslangic : null)
  const { ws } = sayfaAc(kitap, {
    ad: GOREVLER_SAYFASI, yon: 'landscape', sutunlar: [...SUTUNLAR.map(([, px]) => px), 0, ...aylar.flatMap(() => [YARIM_AY, YARIM_AY])],
    basliklar: [YIL_SATIRI, AY_SATIRI], tekSayfa: gorevler.length <= SABLON_GOREV_SAYISI, kimlikSutunu: KIMLIK_SUTUNU
  }, { ...p, ad: griBag(kart.urunAdi, { value: p.ad }).deger })
  const sonSutun = ILK_AY - 1 + aylar.length * 2
  const harf = (c: number): string => ws.getColumn(c).letter
  // Eklenen görevler yazdırılmaz (E 6).
  ws.pageSetup.printArea = `A$1:${harf(sonSutun)}$${Math.max(sonGorev, AY_SATIRI)}`

  // Gizli satır: koşullu biçim başka sayfaya bakmasın diye projenin kapanıp kapanmadığı; takvim sütunlarının ilk günleri.
  ws.getRow(AYAR_SATIRI).hidden = true
  ws.getCell(AYAR_SATIRI, 2).value = formul(`IF(OR(${kart.durum}="${KAPANMIS[0]}",${kart.durum}="${KAPANMIS[1]}"),1,0)`, { value: p.kapanmis ? 1 : 0 }).value
  ozetSatiri(ws, p, sonSutun)
  basliklar(ws, aylar)

  // F4-34: satır kimlikleri ve düzenlenebilen hücreler.
  const siradaki = Math.max(0, ...gorevler.map((g) => g.no)) + 1
  const dongude = new Set(Object.entries(gorevTarihHesaplari({ gorevler: ((p.veriler['gorevler'] as Partial<ProjeGorevleriVerisi> | undefined)?.gorevler ?? {}) as ProjeGorevleriVerisi['gorevler'] })).flatMap(([k, h]) => (h.oncuDongusu ? [k] : [])))
  const noKimlik = new Map(gorevler.map((g) => [g.kimlik, g.no]))
  const satirYaz = (r: number, g: KartGorevi | null, no: number): void => {
    const hucreler = gorevHucreleri(r, son, g, no, g?.oncul == null ? null : (noKimlik.get(g.oncul) ?? null), g !== null && dongude.has(g.kimlik))
    hucreler.forEach((h, i) => {
      degerYaz(ws.getCell(r, i + 1), h.deger, { orta: i !== 1 && i !== 11, gri: 'gri' in h })
      if (g === null) return
      if (!('gri' in h)) p.program.ekle(GOREVLER_SAYFASI, `gorev:${g.kimlik}`, i + 1, SUTUNLAR[i]![0], h)
      else if (i !== 5) p.program.gri(GOREVLER_SAYFASI, `gorev:${g.kimlik}`, i + 1, SUTUNLAR[i]![0], h.deger)
    })
    // Öncülden gelen başlangıç gridir ama elle tarih yazılırsa alınır (E 13): ilk değeri o yüzden yazılır.
    if (g?.planlananBaslangic.hesaplandi) p.program.ekle(GOREVLER_SAYFASI, `gorev:${g.kimlik}`, 6, SUTUNLAR[5]![0], tarihHucresi(g.planlananBaslangic.tarih, `gorevler/gorevler/${g.kimlik}/planlanan_baslangic`), true)
    if (g !== null) ws.getCell(r, KIMLIK_SUTUNU).value = `gorev:${g.kimlik}`
    ws.getRow(r).height = satirYuksekligi([1, 3, 11].map((i) => [gorunenYazi(hucreler[i]!.deger), SUTUNLAR[i]![1]] as const))
    takvimCizgileri(ws, r, aylar.length * 2)
  }
  ws.getCell(YIL_SATIRI, KIMLIK_SUTUNU).value = 'baslik:gorevler'
  gorevHucreleri(ILK_SATIR, son, null, 0, null, false).forEach((h, i) => { if (!('gri' in h)) p.program.ekle(GOREVLER_SAYFASI, 'baslik:gorevler', i + 1, SUTUNLAR[i]![0], h) })

  const grupSatiri = (r: number, ad: string, kimlik: string, sayilar: Deger | null): void => {
    ws.mergeCells(r, 1, r, GRUP_ADI_SUTUNU)
    etiket(ws.getCell(r, 1), ad)
    ws.mergeCells(r, GRUP_ADI_SUTUNU + 1, r, SUTUNLAR.length)
    if (sayilar === null) etiket(ws.getCell(r, GRUP_ADI_SUTUNU + 1), null)
    else degerYaz(ws.getCell(r, GRUP_ADI_SUTUNU + 1), sayilar, { gri: true })
    ws.mergeCells(r, ILK_AY, r, sonSutun)
    etiket(ws.getCell(r, ILK_AY), null)
    ws.getCell(r, KIMLIK_SUTUNU).value = kimlik
    ws.getRow(r).height = 18
  }
  let r = ILK_SATIR
  gruplar.forEach((g, i) => {
    // Sayılan aralık sonraki grubun satırında biter: grubun sonuna eklenen satır da sayılır. "Excel'de eklenen görevler"
    // geri aktarılınca son gruba gireceği için onun sayısındadır (E 22).
    const sonu = i === gruplar.length - 1 ? son : r + 1 + g.gorevler.length
    const [ad, sayilar] = [`${g.no} · ${g.ad}`, grupSayilari(r, sonu, g)]
    grupSatiri(r, ad, `grup:${g.kimlik}`, sayilar)
    p.program.gri(GOREVLER_SAYFASI, `grup:${g.kimlik}`, 1, 'Grup adı', { value: ad })
    p.program.gri(GOREVLER_SAYFASI, `grup:${g.kimlik}`, GRUP_ADI_SUTUNU + 1, 'Grup sayıları', sayilar)
    r++
    for (const gorev of g.gorevler) satirYaz(r++, gorev, gorev.no)
  })
  grupSatiri(r++, 'Excel\'de eklenen görevler', 'eklenen', null)
  for (let i = 0; i < BOS_GOREV; i++) satirYaz(r++, null, siradaki + i)

  kosulluBicimler(ws, son, sonSutun)
  denetimEkle(ws, `C${ILK_SATIR}:C${son}`, listeDenetimi('Durum', GOREV_DURUMLARI))
  for (const c of ['F', 'I', 'J']) denetimEkle(ws, `${c}${ILK_SATIR}:${c}${son}`, tarihDenetimi())
}

// ---------------------------------------------------------------- satırlar

// Satırın hücreleri, sütun sırasıyla. g null: Excel'de eklenecek boş satır (son: son görev satırı).
function gorevHucreleri(r: number, son: number, g: KartGorevi | null, no: number, onculNo: number | null, dongude: boolean): Hucre[] {
  const yer = (alan: string) => `gorevler/gorevler/${g?.kimlik ?? '*'}/${alan}`
  const [baslangic, bitis] = [g?.planlananBaslangic ?? { tarih: null, hesaplandi: false }, g?.planlananBitis.tarih ?? null]

  // Öncülün bitişi OFFSET ile bulunur: INDEX ile bütün bitiş sütununa bakılsaydı Excel döngüsel başvuru sayardı. Öncül
  // yoksa da formül durur; Excel'de öncül no yazılınca çalışır, elle tarih yazılınca yerini tarihe bırakır.
  const onculden = formul(`IF(E${r}="","",IFERROR(OFFSET($H$${ILK_SATIR - 1},MATCH(E${r},$A$${ILK_SATIR}:$A$${son},0),0)+1,""))`, tarihDegeri(baslangic.tarih))
  const baslangicHucresi: Hucre = baslangic.hesaplandi ? gri({ numFmt: 'dd.mm.yyyy', ...onculden })
    : baslangic.tarih !== null || dongude ? tarihHucresi(baslangic.tarih, yer('planlanan_baslangic')) // dongude: öncüller birbirini gösteriyor
    : { ...tarihHucresi(null, yer('planlanan_baslangic')), deger: { ...onculden, numFmt: 'dd.mm.yyyy' } }
  // Başlangıcı ya da süresi olmayan görevin bitişi elle yazılmıştır, tarih olarak durur (E 21).
  const elleBitis = bitis !== null && (baslangic.tarih === null || g!.sure === null)
  const bitisHucresi: Hucre = elleBitis ? tarihHucresi(bitis, yer('planlanan_bitis')) : gri({ numFmt: 'dd.mm.yyyy', ...formul(`IF(AND(ISNUMBER(F${r}),ISNUMBER(G${r})),F${r}+G${r}-1,"")`, tarihDegeri(bitis)) })
  // Sapma = gerçekleşen süre − planlanan süre (F3-20d); tamamlanmamış ya da tarihi eksik görevde "—".
  const sapma = formul(`IF(B${r}="","",IF(AND(C${r}="Tamamlandı",ISNUMBER(G${r}),ISNUMBER(I${r}),ISNUMBER(J${r})),IF(J${r}>=I${r},J${r}-I${r}+1-G${r},"—"),"—"))`, g === null ? { value: null } : g.sapma === null ? YOK : { value: g.sapma })
  return [
    gri(sayiDegeri(no)), metinHucresi(g?.ad, yer('ad')), metinHucresi(g?.durum, yer('durum')), metinHucresi(g?.sorumlu, yer('sorumlu')), sayiHucresi(onculNo, yer('oncul')),
    baslangicHucresi, sayiHucresi(g?.sure, yer('sure')), bitisHucresi,
    tarihHucresi(g?.gerceklesenBaslangic ?? null, yer('gerceklesen_baslangic')), tarihHucresi(g?.gerceklesenBitis ?? null, yer('gerceklesen_bitis')),
    gri({ ...sapma, numFmt: '+0;"−"0;0' }), metinHucresi(g?.aciklama, yer('aciklama'))
  ]
}

function grupSayilari(ilk: number, son: number, g: GorevlerSekmesi['gruplar'][number]): Deger {
  const [ad, durum] = [`$B$${ilk}:$B$${son}`, `$C$${ilk}:$C$${son}`]
  const say = (d: string) => `COUNTIFS(${ad},"?*",${durum},"${d}")`
  return formul(
    `${say('Tamamlandı')}&" / "&(COUNTIF(${ad},"?*")-${say('Uygulanamaz')})&" tamamlandı"&IF(${say('Uygulanamaz')}>0," · "&${say('Uygulanamaz')}&" uygulanamaz","")`,
    { value: `${g.tamamlanan} / ${g.uygulanabilir} tamamlandı${g.uygulanamaz > 0 ? ` · ${g.uygulanamaz} uygulanamaz` : ''}` }
  )
}

function ozetSatiri(ws: ExcelJS.Worksheet, p: ProjeRaporuVerisi, sonSutun: number): void {
  const yuzde = (y: number | null | undefined) => (y == null ? '—' : `%${y}`)
  const h = (x: string) => `IF(${x}="","—","%"&${x})`
  ws.mergeCells(OZET_SATIRI, 1, OZET_SATIRI, GRUP_ADI_SUTUNU)
  degerYaz(ws.getCell(OZET_SATIRI, 1), formul(
    `"Genel ilerleme "&${h(ILERLEME_HUCRELERI.genel)}&" · Milestone ilerleme "&${p.milestone === null ? '"—"' : h(ILERLEME_HUCRELERI.milestone)}`,
    { value: `Genel ilerleme ${yuzde(p.genel.yuzde)} · Milestone ilerleme ${yuzde(p.milestone?.yuzde)}` }
  ), { gri: true, kalin: true })
  ws.mergeCells(OZET_SATIRI, GRUP_ADI_SUTUNU + 1, OZET_SATIRI, sonSutun)
  const isaret = (sembol: string, renk: string, ad: string): ExcelJS.RichText[] => [{ text: `${sembol} `, font: yazi({ renk, kalin: true }) }, { text: `${ad}        `, font: yazi() }]
  Object.assign(ws.getCell(OZET_SATIRI, GRUP_ADI_SUTUNU + 1), {
    value: { richText: [...isaret('■', RENKLER.planlanan, 'Planlanan'), ...isaret('■', RENKLER.gerceklesen, 'Gerçekleşen'), ...isaret('|', RENK.grafit, 'Bugün'), { text: 'Her ay iki sütun: 1–15 ve 16–ay sonu', font: yazi({ renk: RENK.soluk }) }] },
    alignment: { vertical: 'middle', horizontal: 'left', indent: 1 }
  })
  ws.getRow(OZET_SATIRI).height = 22
}

function basliklar(ws: ExcelJS.Worksheet, aylar: readonly TakvimAyi[]): void {
  ws.getRow(YIL_SATIRI).height = 16
  ws.getRow(AY_SATIRI).height = 16
  SUTUNLAR.forEach(([ad], i) => {
    ws.mergeCells(YIL_SATIRI, i + 1, AY_SATIRI, i + 1)
    tabloBasligi(ws.getCell(YIL_SATIRI, i + 1), ad, i !== 1 && i !== 11)
  })
  aylar.forEach(({ yil, ay }, i) => {
    const c = ILK_AY + i * 2
    for (const gun of [1, 16]) Object.assign(ws.getCell(AYAR_SATIRI, c + (gun === 1 ? 0 : 1)), { value: new Date(Date.UTC(yil, ay - 1, gun)), numFmt: 'dd.mm.yyyy' })
    if (i === 0 || ay === 1) {
      const ayni = aylar.filter((a) => a.yil === yil).length
      ws.mergeCells(YIL_SATIRI, c, YIL_SATIRI, c + ayni * 2 - 1)
      tabloBasligi(ws.getCell(YIL_SATIRI, c), yil, true)
    }
    ws.mergeCells(AY_SATIRI, c, AY_SATIRI, c + 1)
    const h = ws.getCell(AY_SATIRI, c)
    tabloBasligi(h, AYLAR[ay - 1]!, true)
    h.font = yazi({ renk: RENK.beyaz, kalin: true, boyut: 8 })
  })
}

// Çubuklar satırdan ince görünsün diye üstte ve altta kalın beyaz çizgi; ay başında ince dik çizgi.
function takvimCizgileri(ws: ExcelJS.Worksheet, r: number, sutunSayisi: number): void {
  const beyaz: Partial<ExcelJS.Border> = { style: 'thick', color: { argb: `FF${RENK.beyaz}` } }
  for (let i = 0; i < sutunSayisi; i++) ws.getCell(r, ILK_AY + i).border = { top: beyaz, bottom: beyaz, ...(i % 2 === 0 ? { left: { style: 'thin', color: { argb: `FF${AY_CIZGISI}` } } } : {}) }
}

// ---------------------------------------------------------------- koşullu biçimler (E 4)

// Kurallar ilk satıra ve ilk takvim sütununa göre yazılır; Excel öteki hücrelere kaydırır. Üstteki kural önceliklidir.
// Bir hücrede tek kural geçerli olacak biçimde yazılır: Excel çakışan kuralları birleştirir ama LibreOffice yalnızca ilkini
// uygular.
function kosulluBicimler(ws: ExcelJS.Worksheet, son: number, sonSutun: number): void {
  const r = ILK_SATIR
  const [ilkSutun, sonHarf] = [ws.getColumn(ILK_AY).letter, ws.getColumn(sonSutun).letter]
  const gun = `${ilkSutun}$${AYAR_SATIRI}` // yarım ayın ilk günü
  const sonGun = `IF(DAY(${gun})=1,${gun}+14,EOMONTH(${gun},0))`
  const [durum, pb, pbit, gb, gbit] = [`$C${r}`, `$F${r}`, `$H${r}`, `$I${r}`, `$J${r}`]
  let oncelik = 1
  const kural = (formul: string, style: Partial<ExcelJS.Style>): ExcelJS.ConditionalFormattingRule => ({ type: 'expression', priority: oncelik++, formulae: [formul], style })
  const zemin = (renk: string): Partial<ExcelJS.Style> => ({ fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: `FF${renk}` } } as ExcelJS.Fill })

  // Bugün çizgisi. Süren görevde gerçekleşen çubuk bugüne kadardır; gerçekleşen, planlananın üstündedir.
  const bugun = `$B${r}<>"",TODAY()>=${gun},TODAY()<=${sonGun}`
  const gerceklesen = `${durum}<>"Uygulanamaz",COUNT(${gb},${gbit})>0,IF(ISNUMBER(${gb}),${gb},${gbit})<=${sonGun},IF(ISNUMBER(${gbit}),${gbit},IF(${durum}="Tamamlandı",${gb},TODAY()))>=${gun},OR(ISNUMBER(${gbit}),${durum}="Tamamlandı",${gb}<=TODAY())`
  const planlanan = `${durum}<>"Uygulanamaz",COUNT(${pb},${pbit})>0,IF(ISNUMBER(${pb}),${pb},${pbit})<=${sonGun},IF(ISNUMBER(${pbit}),${pbit},${pb})>=${gun}`
  const cizgi: Partial<ExcelJS.Style> = { border: { left: { style: 'thin', color: { argb: `FF${RENK.grafit}` } } } }
  ws.addConditionalFormatting({
    ref: `${ilkSutun}${r}:${sonHarf}${son}`,
    rules: [
      kural(`AND(${bugun},${gerceklesen})`, { ...zemin(RENKLER.gerceklesen), ...cizgi }),
      kural(`AND(${gerceklesen})`, zemin(RENKLER.gerceklesen)),
      kural(`AND(${bugun},${planlanan})`, { ...zemin(RENKLER.planlanan), ...cizgi }),
      kural(`AND(${planlanan})`, zemin(RENKLER.planlanan)),
      kural(`AND(${bugun})`, cizgi)
    ]
  })
  ws.addConditionalFormatting({
    ref: `${ilkSutun}${AY_SATIRI}:${sonHarf}${AY_SATIRI}`,
    rules: [kural(`AND(YEAR(${gun})=YEAR(TODAY()),MONTH(${gun})=MONTH(TODAY()))`, { ...zemin(RENK.camgobegi), font: { color: { argb: `FF${RENK.grafit}` } } })]
  })
  // E 21: Uygulanamaz görev gri; tarihleri hücrede durur, "—" görünür; durum değişince geri gelir.
  const uygulanamaz = `${durum}="Uygulanamaz"`
  const soluk = { font: { color: { argb: `FF${RENK.soluk}` } } }
  const tarihsiz = { ...soluk, numFmt: '"—";"—";"—"' } as Partial<ExcelJS.Style>
  ws.addConditionalFormatting({ ref: `A${r}:E${son} K${r}:L${son}`, rules: [kural(uygulanamaz, soluk)] })
  ws.addConditionalFormatting({ ref: `F${r}:G${son} I${r}:J${son}`, rules: [kural(uygulanamaz, tarihsiz)] })
  // Geciken planlanan bitiş kırmızı; kapanmış projede değil.
  ws.addConditionalFormatting({
    ref: `H${r}:H${son}`,
    rules: [
      kural(uygulanamaz, tarihsiz),
      kural(`AND($B${r}<>"",ISNUMBER(${pbit}),${pbit}<TODAY(),${durum}<>"Tamamlandı",${durum}<>"Uygulanamaz",${KAPALI}=0)`, { font: { bold: true, color: { argb: `FF${RENK.geciken}` } } })
    ]
  })
}
