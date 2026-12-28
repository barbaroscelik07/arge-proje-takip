import ExcelJS from 'exceljs'
import { beforeAll, describe, it, expect } from 'vitest'
import { projeRaporu } from '../../../ortak/raporlar/src/index.js'
import { gorevEkle, VARSAYILAN_MILESTONE_TANIMI, type ProjeGorevleriVerisi, type ProjeGorevi } from '../../../ortak/veri/src/index.js'
import { dosyadaki } from './yardimci/hesapla.js'
import { KAYNAKLAR, KIMLIKLER } from './yardimci/kaynaklar.js'
import { uydurProje, type UydurProje } from './yardimci/uydurProje.js'

const SIMDI = new Date(2026, 11, 24, 15, 5)
async function rapor(p: UydurProje, degistir: (v: Record<string, any>) => void = () => {}): Promise<ExcelJS.Workbook> {
  const veriler = uydurProje(p)
  degistir(veriler)
  const kitap = new ExcelJS.Workbook()
  await kitap.xlsx.load((await projeRaporu({ veriler, tanim: VARSAYILAN_MILESTONE_TANIMI, simdi: SIMDI, kimlik: KIMLIKLER }, KAYNAKLAR)).buffer as ArrayBuffer)
  return kitap
}

const dolgu = (h: ExcelJS.Cell): string | undefined => (h.fill as ExcelJS.FillPattern | undefined)?.fgColor?.argb?.slice(2)
const gun = (iso: string) => new Date(`${iso}T00:00:00Z`)
const g = (durum: string, pb: string | null, sure: number | null, gb: string | null = null, ge: string | null = null): Partial<ProjeGorevi> => ({ durum, sorumlu: 'Ayşe Örnek', planlanan_baslangic: pb, sure, gerceklesen_baslangic: gb, gerceklesen_bitis: ge })
const gorevSatiri = (ws: ExcelJS.Worksheet, no: number): ExcelJS.Row => {
  for (let r = 7; r <= ws.rowCount; r++) if (ws.getCell(r, 1).value === no) return ws.getRow(r)
  throw new Error(`Görev yok: ${no}`)
}
const degerler = (satir: ExcelJS.Row): unknown[] => Array.from({ length: 10 }, (_, i) => satir.getCell(i + 1).value)
// Takvim satırı: G gerçekleşen, P planlanan, . boş
const cubuk = (ws: ExcelJS.Worksheet, no: number): string => Array.from({ length: Math.max(0, ws.columnCount - 11) }, (_, i) => ({ '0E7490': 'G', BFE7EE: 'P' })[dolgu(gorevSatiri(ws, no).getCell(12 + i)) ?? ''] ?? '.').join('')

describe('F4-03 ortak görünüm', () => {
  let kitap: ExcelJS.Workbook
  beforeAll(async () => { kitap = await rapor({ ad: 'Uydurma Alfa', gorevler: { 1: g('Başlamadı', '2026-12-01', 60) } }) })

  it('bant: grafit zemin, logo, proje adı, sayfa adı, rapor tarihi ve camgöbeği çizgi', () => {
    for (const ws of kitap.worksheets.filter((w) => w.state === 'visible')) {
      expect(ws.getImages()).toHaveLength(1)
      const bant: unknown[] = []
      for (let c = 1; c <= ws.columnCount; c++) {
        if (ws.getColumn(c).hidden) continue
        expect([dolgu(ws.getCell(1, c)), dolgu(ws.getCell(2, c)), dolgu(ws.getCell(3, c))]).toEqual(['1F2933', '1F2933', '22B8CF'])
        for (const r of [1, 2]) if (ws.getCell(r, c).master === ws.getCell(r, c) && ws.getCell(r, c).value !== null) bant.push(ws.getCell(r, c).value instanceof Date ? ws.getCell(r, c).value : dosyadaki(ws.getCell(r, c)))
      }
      expect(bant).toEqual(expect.arrayContaining(['Uydurma Alfa', `Proje Raporu · ${ws.name}`, 'Rapor tarihi', new Date(Date.UTC(2026, 11, 24, 15, 5))]))
    }
  })

  it('sayfa ayarları: yatay A4, bir sayfa genişliği, kılavuz çizgisi yok, başlık dondurulmuş ve yinelenir, "Sayfa 1 / 3"', () => {
    expect(kitap.worksheets.map((w) => w.name)).toEqual(['Proje Kartı', 'Görevler', 'Tedarik', 'Hesap', 'Program'])
    for (const [ws, baslik] of [[kitap.getWorksheet('Görevler')!, '5:6'], [kitap.getWorksheet('Tedarik')!, '5:5']] as const) {
      expect(ws.pageSetup).toMatchObject({ paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, printTitlesRow: baslik })
      expect(ws.views[0]).toMatchObject({ state: 'frozen', ySplit: Number(baslik.split(':')[1]), showGridLines: false })
      expect(ws.headerFooter.oddFooter).toBe('&R&"Arial,Regular"&8Sayfa &P / &N')
    }
  })

  it('renkler ve yazı tipi: tablo başlığı #334155, etiket #E8F6F9, çizgi #D3DBE5, Arial 10', () => {
    const ws = kitap.getWorksheet('Görevler')!
    expect([dolgu(ws.getCell('A5')), ws.getCell('A5').font.color?.argb, dolgu(ws.getCell('A7'))]).toEqual(['334155', 'FFFFFFFF', 'E8F6F9'])
    expect(ws.getCell('B8').font).toMatchObject({ name: 'Arial', size: 10 })
    expect(ws.getCell('B8').border.top).toMatchObject({ style: 'thin', color: { argb: 'FFD3DBE5' } })
    expect(dolgu(kitap.getWorksheet('Tedarik')!.getCell('A5'))).toBe('334155')
  })

  it('"PM" yazmaz', () => {
    for (const ws of kitap.worksheets) ws.eachRow((r) => r.eachCell((h) => { if (h.value !== null) expect(String(dosyadaki(h))).not.toMatch(/\bPM\b/) }))
  })
})

describe('F4-05 görevler sayfası ve takvim', () => {
  it('9 grup; grup satırında tamamlanan ve uygulanamaz sayısı; görevler grubunun altında', async () => {
    const ws = (await rapor({ gorevler: { 1: { durum: 'Tamamlandı' }, 15: { durum: 'Uygulanamaz' } } })).getWorksheet('Görevler')!
    const gruplar: string[] = []
    for (let r = 7; r <= ws.rowCount; r++) if (ws.getCell(r, 1).text.includes('tamamlandı')) gruplar.push(ws.getCell(r, 1).text)
    expect(gruplar).toHaveLength(9)
    expect([gruplar[0], gruplar[6]]).toEqual(['1 · Patent ve kaynak araştırmaları · 1 / 2 tamamlandı', '7 · BE/BY ve klinik çalışmalar · 0 / 4 tamamlandı · 1 uygulanamaz'])
    expect([ws.getCell('A8').value, ws.getCell('A9').value]).toEqual([1, 12])
    expect(Array.from({ length: 10 }, (_, i) => ws.getCell(5, i + 1).value)).toEqual(['No', 'Görev', 'Durum', 'Sorumlu', 'Planlanan başlangıç', 'Süre (gün)', 'Planlanan bitiş', 'Gerçekleşen başlangıç', 'Gerçekleşen bitiş', 'Sapma (gün)'])
    expect(ws.getCell('A4').text).toBe('Genel ilerleme %3 · Milestone ilerleme %6')
  })

  it('sapma = gerçekleşen süre − planlanan süre; +7, −2, 0; tarihler gerçek tarih, sayılar gerçek sayı', async () => {
    const ws = (await rapor({ gorevler: {
      8: g('Tamamlandı', '2026-06-08', 33, '2026-06-08', '2026-07-17'), 1: g('Tamamlandı', '2025-09-10', 15, '2025-09-10', '2025-09-22'),
      9: g('Tamamlandı', '2026-07-13', 10, '2026-07-20', '2026-07-29'), 11: g('Devam ediyor', '2026-06-15', 290, '2026-06-15')
    } })).getWorksheet('Görevler')!
    expect(degerler(gorevSatiri(ws, 8))).toEqual([8, 'Scale-up üretimi', 'Tamamlandı', 'Ayşe Örnek', gun('2026-06-08'), 33, gun('2026-07-10'), gun('2026-06-08'), gun('2026-07-17'), 7])
    expect(gorevSatiri(ws, 8).getCell(10).numFmt).toBe('+0;"−"0;0')
    expect(gorevSatiri(ws, 8).getCell(5).numFmt).toBe('dd.mm.yyyy')
    expect([gorevSatiri(ws, 1).getCell(10).value, gorevSatiri(ws, 9).getCell(10).value, gorevSatiri(ws, 11).getCell(10).value]).toEqual([-2, 0, '—'])
  })

  it('uygulanamaz görev gri ve takvimde boş; tarihleri hücrede durur, koşullu biçimle "—" görünür; boş tarih boştur', async () => {
    const ws = (await rapor({ gorevler: { 22: g('Uygulanamaz', '2026-01-01', 10), 3: g('Tamamlandı', '2026-02-01', 10), 1: { durum: 'Tamamlandı' } } })).getWorksheet('Görevler')!
    expect(degerler(gorevSatiri(ws, 22)).slice(4)).toEqual([gun('2026-01-01'), 10, gun('2026-01-10'), null, null, '—'])
    const [kural] = (ws as unknown as { conditionalFormattings: Array<{ ref: string; rules: Array<{ formulae: string[]; style: { numFmt: { formatCode: string } } }> }> }).conditionalFormattings
    expect([kural!.ref, kural!.rules[0]!.formulae, kural!.rules[0]!.style.numFmt.formatCode]).toEqual([`E7:I${ws.rowCount}`, ['$C7="Uygulanamaz"'], '"—";"—";"—"'])
    expect(gorevSatiri(ws, 22).getCell(2).font.color?.argb).toBe('FF5B6576')
    expect(cubuk(ws, 22)).toMatch(/^\.+$/)
    expect(degerler(gorevSatiri(ws, 3)).slice(7)).toEqual([null, null, '—'])
    expect(degerler(gorevSatiri(ws, 1)).slice(4)).toEqual([null, null, null, null, null, '—'])
    // Uygulanamaz görevin tarihi (Ocak) aralığı genişletmez.
    expect(ws.getCell(6, 12).value).toBe('Şub')
  })

  it('takvim: ay başına iki sütun, yıl başlıkları, çubuklar; süren görev bugüne kadar; bugünün çizgisi ve ay başlığı', async () => {
    const ws = (await rapor({ gorevler: {
      1: g('Tamamlandı', '2026-10-01', 31, '2026-10-16', '2026-11-10'), 11: g('Devam ediyor', '2026-11-20', 80, '2026-12-01'), 24: g('Başlamadı', '2027-02-16', 5), 4: { durum: 'Başlamadı', planlanan_bitis: '2026-12-15' }
    } })).getWorksheet('Görevler')!
    expect(ws.columnCount).toBe(11 + 5 * 2)
    expect([12, 14, 16, 18, 20].map((c) => ws.getCell(6, c).value)).toEqual(['Eki', 'Kas', 'Ara', 'Oca', 'Şub'])
    expect([ws.getCell(5, 12).value, ws.getCell(5, 17).value, ws.getCell(5, 18).value]).toEqual([2026, 2026, 2027])
    expect(cubuk(ws, 1)).toBe('PGG.......')
    expect(cubuk(ws, 11)).toBe('...PGGPPP.')
    expect(cubuk(ws, 24)).toBe('.........P')
    expect(cubuk(ws, 4)).toBe('....P.....')
    // Bugün: 24.12.2026 → Ara, ikinci yarı (17. sütun).
    for (const no of [1, 11, 24]) expect(gorevSatiri(ws, no).getCell(17).border.left).toMatchObject({ style: 'medium', color: { argb: 'FF1F2933' } })
    expect(gorevSatiri(ws, 1).getCell(16).border.left?.style).toBe('thin')
    expect([dolgu(ws.getCell(6, 16)), dolgu(ws.getCell(6, 14))]).toEqual(['22B8CF', '334155'])
    expect(ws.getCell('A4').text).toContain('Bugün (24.12.2026)')
  })

  it('hiç tarih yoksa takvim yok; bugün aralıkta değilse çizgisi yok; yanlış yazılmış uzak yıl aralığı uzatmaz', async () => {
    const bos = (await rapor({})).getWorksheet('Görevler')!
    expect([bos.columnCount, bos.getCell('A4').text]).toEqual([11, 'Genel ilerleme %0 · Milestone ilerleme %0'])
    const eski = (await rapor({ gorevler: { 1: g('Tamamlandı', '2025-01-01', 10, '2025-01-01', '2025-01-10') } })).getWorksheet('Görevler')!
    expect([eski.columnCount, eski.getCell('A4').text.includes('Bugün')]).toEqual([13, false])
    const uzak = (await rapor({ gorevler: { 1: g('Başlamadı', '2026-12-01', 10), 2: { planlanan_bitis: '2206-01-01' } } })).getWorksheet('Görevler')!
    expect([uzak.columnCount, cubuk(uzak, 2)]).toEqual([13, '..'])
  })

  it('geciken planlanan bitiş kırmızı; kapanmış projede değil', async () => {
    const gorevler = { 21: g('Başlamadı', '2026-12-01', 14), 1: g('Tamamlandı', '2026-11-01', 5, '2026-11-01', '2026-11-05'), 24: g('Başlamadı', '2026-12-24', 1) }
    const renk = async (durum: string, no: number) => gorevSatiri((await rapor({ durum, gorevler })).getWorksheet('Görevler')!, no).getCell(7).font.color?.argb
    expect(await Promise.all([renk('Devam ediyor', 21), renk('Devam ediyor', 1), renk('Devam ediyor', 24), renk('Tamamlandı', 21), renk('İptal edildi', 21)])).toEqual(['FFB42318', 'FF0F1B2D', 'FF0F1B2D', 'FF0F1B2D', 'FF0F1B2D'])
  })

  it('şablondaki 32 görev tek sayfaya sığdırılır; görev eklenince ikinci sayfaya geçebilir', async () => {
    expect((await rapor({})).getWorksheet('Görevler')!.pageSetup.fitToHeight).toBe(1)
    const ek = (await rapor({}, (v) => { v['gorevler'] = gorevEkle(v['gorevler'] as ProjeGorevleriVerisi, { ad: 'Uydurma ek görev', grup: 9 }).veri })).getWorksheet('Görevler')!
    expect(ek.pageSetup.fitToHeight).toBe(0)
    expect(gorevSatiri(ek, 33).getCell(2).value).toBe('Uydurma ek görev')
  })
})

describe('F4-06 tedarik sayfası', () => {
  const p: UydurProje = {
    etkin: { ad: 'Uydurma etken', durum: 'Temin edildi', tahmini_gelis: '2026-06-20' },
    tedarik: [{ malzeme: 'Kolon K', durum: 'Sipariş edilecek' }, { malzeme: 'Reaktif R', durum: 'Sipariş edildi', kategori: 'reaktif', tahmini_gelis: '2027-01-10' }, { malzeme: 'Standart S', durum: 'Temin edildi', kategori: 'referans_standart' }, { malzeme: 'Vazgeçilen', durum: 'İptal' }]
  }
  const lot = (v: Record<string, any>) => Object.assign(v['etkin_madde'].etkinMaddeler.e.menseiler.m.satirlar.l, { miktar: { siparis: { sayi: 5, birim: 'kg' }, gelen: { sayi: 4.5, birim: 'kg' } }, siparis_tarihi: '2026-06-02', gelis_tarihi: '2026-06-26', lot: 'L001', skt: '2029-06' })

  it('iki kaynaktan gelen siparişler tek tabloda; sayılar doğru', async () => {
    const ws = (await rapor(p, lot)).getWorksheet('Tedarik')!
    expect(ws.getCell('A4').text).toBe('5 kayıt · 2 temin edildi · 2 bekliyor')
    const satir = (r: number) => Array.from({ length: 11 }, (_, i) => { const h = ws.getCell(r, i + 1); return h.value instanceof Date || h.value === null ? h.value : dosyadaki(h) })
    expect(satir(5)).toEqual(['Kategori', 'Malzeme / madde', 'Sipariş miktarı', 'Gelen miktar', 'Sipariş tarihi', 'Tahmini geliş', 'Geliş tarihi', 'Lot', 'SKT', 'Durum', 'Açıklama'])
    expect(satir(6)).toEqual(['Etkin madde', 'Uydurma etken', 5, 4.5, gun('2026-06-02'), gun('2026-06-20'), gun('2026-06-26'), 'L001', gun('2029-06-01'), 'Temin edildi', 'Üretici A'])
    expect([ws.getCell('C6').numFmt, ws.getCell('I6').numFmt]).toEqual(['General" kg"', 'mm.yyyy'])
    expect(satir(7)).toEqual(['Kolon', 'Kolon K', null, null, null, null, null, null, null, 'Sipariş edilecek', null])
    expect([8, 9, 10].map((r) => ws.getCell(r, 2).value)).toEqual(['Reaktif R', 'Standart S', 'Vazgeçilen'])
    expect(ws.rowCount).toBe(10)
  })

  it('Excel süzgeci açık; sipariş yoksa yalnızca başlık', async () => {
    expect((await rapor(p)).getWorksheet('Tedarik')!.autoFilter).toBe('A5:L10')
    const bos = (await rapor({})).getWorksheet('Tedarik')!
    expect([bos.getCell('A4').text, bos.rowCount]).toEqual(['0 kayıt · 0 temin edildi · 0 bekliyor', 5])
  })

  it('uzun metin sığacağı satır yüksekliğini alır; Excel sınırını aşan metin kısaltılır', async () => {
    const ws = (await rapor({ tedarik: [{ malzeme: 'Kısa', durum: 'İptal' }, { malzeme: 'Uzun uydurma malzeme adı '.repeat(8), durum: 'İptal' }, { malzeme: 'a '.repeat(20_000), durum: 'İptal' }] })).getWorksheet('Tedarik')!
    expect(ws.getRow(6).height).toBe(18)
    expect(ws.getRow(7).height).toBeGreaterThan(80)
    expect(String(ws.getCell('B8').value)).toHaveLength(32_767)
  })
})
