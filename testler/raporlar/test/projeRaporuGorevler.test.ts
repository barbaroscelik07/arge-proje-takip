import ExcelJS from 'exceljs'
import { afterAll, beforeAll, describe, it, expect, vi } from 'vitest'
import { projeRaporu } from '../../../ortak/raporlar/src/index.js'
import { gorevEkle, gorevlerSekmesi, projeIlerlemesi, VARSAYILAN_MILESTONE_TANIMI, type KartGorevi, type ProjeGorevi, type ProjeGorevleriVerisi } from '../../../ortak/veri/src/index.js'
import { dosyadaki, formulu, Hesap } from './yardimci/hesapla.js'
import { KAYNAKLAR, KIMLIKLER } from './yardimci/kaynaklar.js'
import { bosProje, ORNEKLER, uygulanamazliProje } from './yardimci/ornekProjeler.js'
import { uydurProje, type UydurProje } from './yardimci/uydurProje.js'

const SIMDI = new Date(2026, 11, 24, 15, 5)
const BUGUN = '2026-12-24'
beforeAll(() => { vi.useFakeTimers({ now: SIMDI, toFake: ['Date'] }) }) // TODAY()
afterAll(() => { vi.useRealTimers() })

type Veri = Record<string, any>
async function ac(veriler: Veri): Promise<{ ws: ExcelJS.Worksheet; h: Hesap; kitap: ExcelJS.Workbook }> {
  const kitap = new ExcelJS.Workbook()
  await kitap.xlsx.load((await projeRaporu({ veriler, tanim: VARSAYILAN_MILESTONE_TANIMI, simdi: SIMDI, kimlik: KIMLIKLER }, KAYNAKLAR)).buffer as ArrayBuffer)
  return { kitap, ws: kitap.getWorksheet('Görevler')!, h: new Hesap(kitap) }
}
const rapor = async (p: UydurProje) => (await ac(uydurProje(p))).ws
const g = (durum: string, pb: string | null, sure: number | null, gb: string | null = null, ge: string | null = null): Partial<ProjeGorevi> => ({ durum, sorumlu: 'Ayşe Örnek', planlanan_baslangic: pb, sure, gerceklesen_baslangic: gb, gerceklesen_bitis: ge })

const [A, B, C, D, E, F, G, H, I, J, K, L, KIMLIK, ILK_AY] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const
const [AYAR, YIL, AY, ILK] = [5, 6, 7, 8] as const
const seri = (iso: string | null): number | '' => (iso === null ? '' : Date.parse(`${iso}T00:00:00Z`) / 86_400_000 + 25_569)
const gun = (iso: string) => new Date(`${iso}T00:00:00Z`)
const iso = (s: number) => new Date((s - 25_569) * 86_400_000).toISOString().slice(0, 10)
const satirlar = (ws: ExcelJS.Worksheet) => Array.from({ length: ws.rowCount - ILK + 1 }, (_, i) => ILK + i)
const satirNo = (ws: ExcelJS.Worksheet, no: number): number => {
  const r = satirlar(ws).find((x) => ws.getCell(x, A).value === no)
  if (r === undefined) throw new Error(`Görev yok: ${no}`)
  return r
}
const grupSatirlari = (ws: ExcelJS.Worksheet) => satirlar(ws).filter((r) => String(ws.getCell(r, KIMLIK).value).startsWith('grup:'))
const degerler = (ws: ExcelJS.Worksheet, no: number): unknown[] => Array.from({ length: 12 }, (_, i) => dosyadaki(ws.getCell(satirNo(ws, no), i + 1)))
const dolgu = (x: ExcelJS.Cell | Partial<ExcelJS.Style> | null): string | undefined => { const f = x?.fill as ExcelJS.FillPattern | undefined; return (f?.bgColor?.argb ?? f?.fgColor?.argb)?.slice(2) }

// Çubuklar koşullu biçimle: G gerçekleşen, P planlanan, . boş.
const cubuk = (h: Hesap, ws: ExcelJS.Worksheet, r: number): string =>
  Array.from({ length: ws.columnCount - ILK_AY + 1 }, (_, i) => ({ '0E7490': 'G', BFE7EE: 'P' })[dolgu(h.kosullu('Görevler', r, ILK_AY + i)) ?? ''] ?? '.').join('')
// Aynı çubuğun programdaki değerlerden beklenen hali (TASARIM.md "Proje Raporu" 2).
function beklenenCubuk(gorev: KartGorevi, ws: ExcelJS.Worksheet): string {
  const yarim = (t: string) => t.slice(0, 7) + (Number(t.slice(8)) > 15 ? 'b' : 'a')
  const kapsar = ([a, b]: readonly [string | null, string | null], sutun: string) => (a ?? b) !== null && yarim((a ?? b)!) <= sutun && yarim((b ?? a)!) >= sutun
  const [gb, ge] = [gorev.gerceklesenBaslangic, gorev.gerceklesenBitis]
  const suruyor = gorev.durum !== 'Tamamlandı' && gb !== null && ge === null
  return Array.from({ length: ws.columnCount - ILK_AY + 1 }, (_, i) => {
    const sutun = yarim((ws.getCell(AYAR, ILK_AY + i).value as Date).toISOString().slice(0, 10))
    if (gorev.durum === 'Uygulanamaz') return '.'
    if (suruyor ? gb! <= BUGUN && kapsar([gb, BUGUN], sutun) : kapsar([gb, ge], sutun)) return 'G'
    return kapsar([gorev.planlananBaslangic.tarih, gorev.planlananBitis.tarih], sutun) ? 'P' : '.'
  }).join('')
}
const kartGorevleri = (v: Veri) => gorevlerSekmesi(v['gorevler'], null, BUGUN).gruplar.flatMap((x) => x.gorevler)

// Excel'deki değerler programın hesabıyla aynı mı: başlangıç, süre, bitiş, sapma, grup sayıları ve çubuklar.
function programlaKarsilastir(h: Hesap, ws: ExcelJS.Worksheet, v: Veri): void {
  for (const x of kartGorevleri(v)) {
    const r = satirNo(ws, x.no)
    expect([x.no, ...[F, G, H, K].map((c) => h.deger('Görevler', ws.getCell(r, c).address))]).toEqual([x.no, seri(x.planlananBaslangic.tarih), x.sure ?? '', seri(x.planlananBitis.tarih), x.sapma ?? '—'])
    expect([x.no, cubuk(h, ws, r)]).toEqual([x.no, beklenenCubuk(x, ws)])
  }
  const { gruplar } = projeIlerlemesi(v['gorevler'])
  expect(grupSatirlari(ws).map((r) => h.deger('Görevler', ws.getCell(r, E).address))).toEqual(gruplar.map((x) => `${x.tamamlanan} / ${x.uygulanabilir} tamamlandı${x.uygulanamaz > 0 ? ` · ${x.uygulanamaz} uygulanamaz` : ''}`))
}

describe('F4-05, F4-35 Görevler sayfası ve formülleri', () => {
  it('sütunlar; 9 grup; grup adı solda kalın, sayıları sağında gri; görevler grubunun altında; ilerlemeler gri', async () => {
    const ws = await rapor({ gorevler: { 1: { durum: 'Tamamlandı' }, 15: { durum: 'Uygulanamaz' } } })
    expect(Array.from({ length: 12 }, (_, i) => ws.getCell(YIL, i + 1).value)).toEqual(['No', 'Görev', 'Durum', 'Sorumlu', 'Öncül görev no', 'Planlanan başlangıç', 'Süre (gün)', 'Planlanan bitiş', 'Gerçekleşen başlangıç', 'Gerçekleşen bitiş', 'Sapma (gün)', 'Açıklama'])
    const gruplar = grupSatirlari(ws)
    expect(gruplar).toHaveLength(9)
    expect([gruplar[0]!, gruplar[6]!].map((r) => [ws.getCell(r, A).value, ws.getCell(r, A).font.bold, dosyadaki(ws.getCell(r, E)), dolgu(ws.getCell(r, E))])).toEqual([
      ['1 · Patent ve kaynak araştırmaları', true, '1 / 2 tamamlandı', 'F1F4F8'], ['7 · BE/BY ve klinik çalışmalar', true, '0 / 4 tamamlandı · 1 uygulanamaz', 'F1F4F8']
    ])
    expect([ws.getCell(ILK + 1, A).value, ws.getCell(ILK + 2, A).value]).toEqual([1, 12])
    expect([dosyadaki(ws.getCell('A4')), dolgu(ws.getCell('A4'))]).toEqual(['Genel ilerleme %3 · Milestone ilerleme %6', 'F1F4F8'])
  })

  it('sapma +7, −2, 0; tamamlanmayanda "—"; tarihler gerçek tarih, sayılar gerçek sayı; hesaplananlar gri formül', async () => {
    const ws = await rapor({ gorevler: {
      8: { ...g('Tamamlandı', '2026-06-08', 33, '2026-06-08', '2026-07-17'), aciklama: 'Uydurma not' }, 1: g('Tamamlandı', '2025-09-10', 15, '2025-09-10', '2025-09-22'),
      9: g('Tamamlandı', '2026-07-13', 10, '2026-07-20', '2026-07-29'), 11: g('Devam ediyor', '2026-06-15', 290, '2026-06-15')
    } })
    expect(degerler(ws, 8)).toEqual([8, 'Scale-up üretimi', 'Tamamlandı', 'Ayşe Örnek', '', seri('2026-06-08'), 33, seri('2026-07-10'), seri('2026-06-08'), seri('2026-07-17'), 7, 'Uydurma not'])
    const r = satirNo(ws, 8)
    expect([ws.getCell(r, F).value, ws.getCell(r, H).result]).toEqual([gun('2026-06-08'), gun('2026-07-10')])
    expect([H, F, K].map((c) => ws.getCell(r, c).numFmt)).toEqual(['dd.mm.yyyy', 'dd.mm.yyyy', '+0;"−"0;0'])
    expect([1, 9, 11].map((no) => degerler(ws, no)[K - 1])).toEqual([-2, 0, '—'])
    expect([A, B, F, G, H, K, L].map((c) => [formulu(ws.getCell(r, c)) !== undefined, dolgu(ws.getCell(r, c)) === 'F1F4F8'])).toEqual([[false, true], [false, false], [false, false], [false, false], [true, true], [true, true], [false, false]])
  })

  it.each(ORNEKLER)('%s: açılışta her değer, grup sayısı ve çubuk programdakiyle aynı', async (_, veri) => {
    const v = veri()
    const { ws, h } = await ac(v)
    programlaKarsilastir(h, ws, v)
  })

  it('süre, başlangıç, durum ve öncül Excel\'de değişince sonuç programın hesabıyla aynı; öncül zinciri kayar', async () => {
    const v = uygulanamazliProje()
    v['gorevler'].gorevler['6'] = { ...v['gorevler'].gorevler['6'], planlanan_baslangic: null, oncul: '5' } // 4 → 5 → 6
    const { ws, h } = await ac(v)
    const gorev = (no: number): ProjeGorevi => v['gorevler'].gorevler[String(no)]
    const yaz = (no: number, sutun: number, deger: string | number | Date | null) => h.yaz('Görevler', ws.getCell(satirNo(ws, no), sutun).address, deger)
    programlaKarsilastir(h, ws, v)

    yaz(4, G, 40); gorev(4).sure = 40
    programlaKarsilastir(h, ws, v)
    expect(iso(h.deger('Görevler', ws.getCell(satirNo(ws, 6), F).address) as number)).toBe('2027-01-09')

    yaz(4, F, gun('2026-10-05')); gorev(4).planlanan_baslangic = '2026-10-05'
    yaz(2, J, gun('2026-06-25')); gorev(2).gerceklesen_bitis = '2026-06-25'
    programlaKarsilastir(h, ws, v)

    // Öncülü olmayan göreve öncül ve süre yazılır: başlangıcı kendiliğinden gelir.
    yaz(18, E, 6); yaz(18, G, 7); Object.assign(gorev(18), { oncul: '6', sure: 7 })
    programlaKarsilastir(h, ws, v)
    // Öncülü varken elle yazılan başlangıç geçerlidir.
    yaz(5, F, gun('2027-02-01')); gorev(5).planlanan_baslangic = '2027-02-01'
    programlaKarsilastir(h, ws, v)
    // Öncül kaldırılır.
    yaz(18, E, null); gorev(18).oncul = null
    yaz(13, C, 'Devam ediyor'); gorev(13).durum = 'Devam ediyor'
    programlaKarsilastir(h, ws, v)
  })

  it('yalnızca planlanan bitişi olan görevde bitiş beyaz hücrede tarihtir; birbirini öncül gösteren görevlerde formül döngüye girmez', async () => {
    const v = uygulanamazliProje()
    Object.assign(v['gorevler'].gorevler['28'], { oncul: '29' })
    Object.assign(v['gorevler'].gorevler['29'], { oncul: '28' })
    const { ws, h } = await ac(v)
    const c = ws.getCell(satirNo(ws, 7), H)
    expect([c.value, dolgu(c)]).toEqual([gun('2027-04-30'), undefined])
    expect([28, 29].map((no) => ws.getCell(satirNo(ws, no), F).value)).toEqual([null, null])
    programlaKarsilastir(h, ws, v)
  })

  it('en uzun gecikme: bitişi boş görevler varken de hatasız (DEN-200)', async () => {
    const v = uydurProje({ gorevler: { 1: g('Başlamadı', '2026-12-01', 14), 2: g('Başlamadı', '2026-12-10', 5), 3: g('Devam ediyor', null, 5) } })
    const { h, kitap } = await ac(v)
    const kart = kitap.getWorksheet('Proje Kartı')!
    let adres = ''
    kart.eachRow((satir) => satir.eachCell((x) => { if (x.value === 'Geciken görev' && x.master === x) adres = kart.getCell(x.row as unknown as number, Number(x.col) + 7).address }))
    expect(h.deger('Proje Kartı', adres)).toBe('2 (en uzun 10 gün)')
    expect([h.deger('Hesap', 'B5'), h.deger('Hesap', 'B6')]).toEqual([2, 10])
  })
})

describe('F4-36 takvim ve koşullu biçimler', () => {
  it('ay başına iki sütun; en erken aydan son tarihin 6 ay sonrasına kadar; yıl başlıkları ve sütunların ilk günleri', async () => {
    const { ws, h } = await ac(uydurProje({ gorevler: {
      1: g('Tamamlandı', '2026-10-01', 31, '2026-10-16', '2026-11-10'), 11: g('Devam ediyor', '2026-11-20', 80, '2026-12-01'), 24: g('Başlamadı', '2027-02-16', 5), 4: { durum: 'Başlamadı', planlanan_bitis: '2026-12-15' }, 13: g('Uygulanamaz', '2026-01-01', 5)
    } }))
    const aylar = ['Eki', 'Kas', 'Ara', 'Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu']
    expect(ws.columnCount).toBe(KIMLIK + aylar.length * 2)
    expect(aylar.map((_, i) => ws.getCell(AY, ILK_AY + i * 2).value)).toEqual(aylar)
    expect([ws.getCell(YIL, ILK_AY).value, ws.getCell(YIL, ILK_AY + 5).value, ws.getCell(YIL, ILK_AY + 6).value]).toEqual([2026, 2026, 2027])
    expect([ws.getCell(AYAR, ILK_AY).value, ws.getCell(AYAR, ILK_AY + 7).value, ws.getRow(AYAR).hidden]).toEqual([gun('2026-10-01'), gun('2027-01-16'), true])
    const ilk10 = (no: number) => cubuk(h, ws, satirNo(ws, no)).slice(0, 10)
    expect([1, 11, 24, 4, 13].map(ilk10)).toEqual(['PGG.......', '...PGGPPP.', '.........P', '....P.....', '..........'])
  })

  it('bugünün çizgisi ve ay başlığı; açıldığı güne göre değişir; süren görevin çubuğu bugüne kadar uzar', async () => {
    const { ws, h } = await ac(uydurProje({ gorevler: { 11: g('Devam ediyor', '2026-11-20', 80, '2026-12-01') } }))
    const r = satirNo(ws, 11)
    const cizgili = () => Array.from({ length: ws.columnCount - ILK_AY + 1 }, (_, i) => i).filter((i) => h.kosullu('Görevler', r, ILK_AY + i)?.border?.left !== undefined)
    const ayBasligi = () => Array.from({ length: (ws.columnCount - ILK_AY + 1) / 2 }, (_, i) => i).filter((i) => dolgu(h.kosullu('Görevler', AY, ILK_AY + i * 2)) === '22B8CF')
    expect([cizgili(), ayBasligi(), cubuk(h, ws, r).slice(0, 8)]).toEqual([[3], [1], '.PGGPPP.'])
    vi.setSystemTime(new Date(2027, 1, 3, 9, 0))
    try {
      const yarin = new Hesap(await yenidenAc(ws.workbook))
      const cubugu = cubuk(yarin, ws, r).slice(0, 8)
      expect(cubugu).toBe('.PGGGGG.')
    } finally {
      vi.setSystemTime(SIMDI)
    }
  })

  it('tarih değişince boyanan hücreler değişir', async () => {
    const v = uydurProje({ gorevler: { 1: g('Başlamadı', '2026-12-01', 10) } }) as Veri
    const { ws, h } = await ac(v)
    const r = satirNo(ws, 1)
    expect(cubuk(h, ws, r)).toMatch(/^P\.+$/)
    h.yaz('Görevler', ws.getCell(r, G).address, 60)
    expect(cubuk(h, ws, r)).toMatch(/^PPPP\.+$/)
    h.yaz('Görevler', ws.getCell(r, I).address, gun('2026-12-20'))
    h.yaz('Görevler', ws.getCell(r, C).address, 'Devam ediyor')
    expect(cubuk(h, ws, r)).toMatch(/^PGPP\.+$/)
    h.yaz('Görevler', ws.getCell(r, C).address, 'Uygulanamaz')
    expect(cubuk(h, ws, r)).toMatch(/^\.+$/)
  })

  it('hiç tarihi olmayan projede takvim proje başlangıcının ayından, o yoksa rapor ayından 12 ay; yanlış yazılmış uzak yıl aralığı uzatmaz', async () => {
    const ilkAy = (ws: ExcelJS.Worksheet) => [ws.columnCount - KIMLIK, ws.getCell(YIL, ILK_AY).value, ws.getCell(AY, ILK_AY).value]
    expect(ilkAy((await ac(bosProje())).ws)).toEqual([24, 2026, 'Ara'])
    const v = bosProje()
    v['genel'].bilgiBolumleri.genel.alanlar.baslangic_tarihi.deger = '2026-03-10'
    expect(ilkAy((await ac(v)).ws)).toEqual([24, 2026, 'Mar'])
    expect(ilkAy(await rapor({ gorevler: { 1: g('Başlamadı', '2026-12-01', 10), 2: { planlanan_bitis: '2206-01-01' } } }))).toEqual([14, 2026, 'Ara'])
  })

  it('geciken planlanan bitiş kırmızı; bugün biten, tamamlanan ve kapanmış projedeki değil; tarih ileri alınınca kalkar', async () => {
    const gorevler = { 21: g('Başlamadı', '2026-12-01', 14), 1: g('Tamamlandı', '2026-11-01', 5, '2026-11-01', '2026-11-05'), 24: g('Başlamadı', BUGUN, 1) }
    const renk = async (durum: string, no: number, sure?: number) => {
      const { ws, h } = await ac(uydurProje({ durum, gorevler }))
      if (sure !== undefined) h.yaz('Görevler', ws.getCell(satirNo(ws, no), G).address, sure)
      return h.kosullu('Görevler', satirNo(ws, no), H)?.font?.color?.argb
    }
    expect([await renk('Devam ediyor', 21), await renk('Devam ediyor', 1), await renk('Devam ediyor', 24), await renk('Tamamlandı', 21), await renk('İptal edildi', 21), await renk('Devam ediyor', 21, 90)]).toEqual(['FFB42318', undefined, undefined, undefined, undefined, undefined])
  })

  it('uygulanamaz görev gri; tarihleri hücrede durur, "—" görünür; durum değişince geri gelir', async () => {
    const { ws, h } = await ac(uydurProje({ gorevler: { 22: g('Uygulanamaz', '2026-01-01', 10), 3: g('Tamamlandı', '2026-02-01', 10) } }))
    const r = satirNo(ws, 22)
    expect(degerler(ws, 22).slice(5, 10)).toEqual([seri('2026-01-01'), 10, seri('2026-01-10'), '', ''])
    const bicim = (c: number) => { const b = h.kosullu('Görevler', r, c); return [b?.font?.color?.argb, (b?.numFmt as unknown as { formatCode?: string } | undefined)?.formatCode] }
    expect([B, L].map(bicim)).toEqual([['FF5B6576', undefined], ['FF5B6576', undefined]])
    for (const c of [F, G, H, I, J]) expect(bicim(c)).toEqual(['FF5B6576', '"—";"—";"—"'])
    h.yaz('Görevler', ws.getCell(r, C).address, 'Başlamadı')
    expect([B, F, G].map(bicim)).toEqual([[undefined, undefined], [undefined, undefined], [undefined, undefined]])
    expect(degerler(ws, 3).slice(8, 11)).toEqual(['', '', '—']) // tarihsiz tamamlanmış
  })
})

describe('F4-37 eklenen görevler, listeler ve denetimler', () => {
  const eklenenler = (ws: ExcelJS.Worksheet) => { const r = satirlar(ws).find((x) => ws.getCell(x, KIMLIK).value === 'eklenen')!; return { baslik: r, ilk: r + 1 } }

  it('sonda "Excel\'de eklenen görevler" ve 8 boş satır: numaraları sıradaki ve gri, kimlikleri yok; hesaba girmez', async () => {
    const { ws, h } = await ac(uydurProje({}))
    const { baslik, ilk } = eklenenler(ws)
    expect([ws.getCell(baslik, A).value, ws.rowCount - baslik]).toEqual(['Excel\'de eklenen görevler', 8])
    expect(Array.from({ length: 8 }, (_, i) => [ws.getCell(ilk + i, A).value, dolgu(ws.getCell(ilk + i, A)), ws.getCell(ilk + i, B).value, ws.getCell(ilk + i, KIMLIK).value])).toEqual([33, 34, 35, 36, 37, 38, 39, 40].map((no) => [no, 'F1F4F8', null, null]))
    expect(h.deger('Görevler', 'A4')).toBe('Genel ilerleme %0 · Milestone ilerleme %0')
    expect(h.deger('Hesap', 'B3')).toBe(32)
  })

  it('boş satıra yazılan görevin formülleri çalışır; son grubun ve projenin sayısına girer; öncül olarak da gösterilebilir', async () => {
    const v = uygulanamazliProje()
    const { ws, h } = await ac(v)
    const { ilk } = eklenenler(ws)
    const yaz = (r: number, c: number, d: string | number | Date) => h.yaz('Görevler', ws.getCell(r, c).address, d)
    yaz(ilk, F, gun('2026-12-01')); yaz(ilk, G, 10)
    expect(h.deger('Hesap', 'B3')).toBe(28) // adı yazılmamış satır sayılmaz
    yaz(ilk, B, 'Yeni uydurma görev')
    yaz(ilk + 1, B, 'Ardından gelen'); yaz(ilk + 1, E, 33); yaz(ilk + 1, G, 5); yaz(ilk + 1, C, 'Tamamlandı')

    // Programda aynı görevler son gruba eklense sonuç ne olurdu?
    let veri = v['gorevler'] as ProjeGorevleriVerisi
    for (const ad of ['Yeni uydurma görev', 'Ardından gelen']) veri = gorevEkle(veri, { ad, grup: 9 }).veri
    const bul = (ad: string) => Object.entries(veri.gorevler).find(([, x]) => x.ad === ad)!
    Object.assign(bul('Yeni uydurma görev')[1], { planlanan_baslangic: '2026-12-01', sure: 10 })
    Object.assign(bul('Ardından gelen')[1], { oncul: bul('Yeni uydurma görev')[0], sure: 5, durum: 'Tamamlandı' })
    programlaKarsilastir(h, ws, { ...v, gorevler: veri })
    const p = projeIlerlemesi(veri)
    expect([h.deger('Hesap', 'B2'), h.deger('Hesap', 'B3'), h.deger('Hesap', 'B4')]).toEqual([p.tamamlanan, p.uygulanabilir, p.yuzde])
    expect(h.deger('Hesap', 'B5')).toBe(gorevlerSekmesi(veri, null, BUGUN).gruplar.flatMap((x) => x.gorevler).filter((x) => x.gecikmeli).length)
    expect(h.kosullu('Görevler', ilk, H)?.font?.color?.argb).toBe('FFB42318')
  })

  it('bir grubun sonuna eklenen satır o grubun ve projenin sayısına girer', async () => {
    const { ws, h } = await ac(uydurProje({}))
    const [g1, g2] = grupSatirlari(ws)
    h.satirEkle('Görevler', g2!)
    h.yaz('Görevler', `B${g2!}`, 'Araya eklenen görev')
    h.yaz('Görevler', `C${g2!}`, 'Tamamlandı')
    expect([h.deger('Görevler', `E${g1!}`), h.deger('Görevler', `E${g2! + 1}`), h.deger('Hesap', 'B2'), h.deger('Hesap', 'B3')]).toEqual(['1 / 3 tamamlandı', '0 / 3 tamamlandı', 1, 33])
  })

  it('yazdırma alanı eklenen satırları içermez; şablon görevleri tek sayfada, görev eklenince ikinci sayfaya geçebilir', async () => {
    const { ws } = await ac(uydurProje({}))
    expect([ws.pageSetup.printArea, ws.pageSetup.fitToHeight]).toEqual([`A1:${ws.getColumn(ws.columnCount).letter}${eklenenler(ws).baslik - 1}`, 1])
    const v = uydurProje({}) as Veri
    v['gorevler'] = gorevEkle(v['gorevler'] as ProjeGorevleriVerisi, { ad: 'Uydurma ek görev', grup: 9 }).veri
    const ek = (await ac(v)).ws
    expect([ek.pageSetup.fitToHeight, ek.getCell(satirNo(ek, 33), B).value, ek.getCell(eklenenler(ek).ilk, A).value]).toEqual([0, 'Uydurma ek görev', 34])
  })

  it('durumda yalnızca programdaki durumlar, tarihlerde yalnızca tarih; hesaplanan sütunlarda denetim yok', async () => {
    const { ws, kitap } = await ac(uydurProje({}))
    for (const r of [ILK + 1, eklenenler(ws).ilk]) {
      expect(ws.getCell(r, C).dataValidation).toMatchObject({ type: 'list', showErrorMessage: true, errorStyle: 'stop', error: 'Lütfen listeden seçin.', formulae: ['"Başlamadı,Devam ediyor,Beklemede,Tamamlandı,Uygulanamaz"'] })
      for (const c of [F, I, J]) expect(ws.getCell(r, c).dataValidation).toMatchObject({ type: 'date', operator: 'between', showErrorMessage: true })
      for (const c of [A, D, H, K]) expect(ws.getCell(r, c).dataValidation).toBeUndefined()
    }
    for (const s of kitap.worksheets) expect((s as unknown as { sheetProtection: unknown }).sheetProtection ?? null).toBeNull()
  })

  it('hiç grubu ve görevi olmayan projede de dosya açılır, eklenen görev sayılır', async () => {
    const v = bosProje()
    v['gorevler'] = { sablonSurumu: 1, grupSirasi: [], gruplar: {}, gorevSirasi: [], gorevler: {} }
    const { ws, h } = await ac(v)
    expect(h.deger('Görevler', 'A4')).toBe('Genel ilerleme — · Milestone ilerleme %0')
    h.yaz('Görevler', ws.getCell(eklenenler(ws).ilk, B).address, 'İlk görev')
    expect(h.deger('Hesap', 'B3')).toBe(1)
  })
})

async function yenidenAc(kitap: ExcelJS.Workbook): Promise<ExcelJS.Workbook> {
  const yeni = new ExcelJS.Workbook()
  await yeni.xlsx.load(await kitap.xlsx.writeBuffer())
  return yeni
}
