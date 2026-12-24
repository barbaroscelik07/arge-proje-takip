import ExcelJS from 'exceljs'
import { describe, it, expect } from 'vitest'
import { projeRaporu } from '../../../ortak/raporlar/src/index.js'
import { gorevEkle, VARSAYILAN_MILESTONE_TANIMI, type ProjeGorevleriVerisi, type ProjeGorevi } from '../../../ortak/veri/src/index.js'
import { KAYNAKLAR } from './yardimci/kaynaklar.js'
import { uydurProje, type UydurProje } from './yardimci/uydurProje.js'

const SIMDI = new Date(2026, 11, 24, 15, 5)
async function rapor(p: UydurProje, degistir: (v: Record<string, any>) => void = () => {}): Promise<ExcelJS.Workbook> {
  const veriler = uydurProje(p)
  degistir(veriler)
  const kitap = new ExcelJS.Workbook()
  await kitap.xlsx.load((await projeRaporu({ veriler, tanim: VARSAYILAN_MILESTONE_TANIMI, simdi: SIMDI }, KAYNAKLAR)).buffer as ArrayBuffer)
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
const cubuk = (ws: ExcelJS.Worksheet, no: number): string => Array.from({ length: ws.columnCount - 10 }, (_, i) => ({ '0E7490': 'G', BFE7EE: 'P' })[dolgu(gorevSatiri(ws, no).getCell(11 + i)) ?? ''] ?? '.').join('')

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

  it('uygulanamaz görev gri, tarihleri "—" ve takvimde boş; tarihsiz tamamlanan "Tarih girilmedi", sapması "—"', async () => {
    const ws = (await rapor({ gorevler: { 22: g('Uygulanamaz', '2026-01-01', 10), 3: g('Tamamlandı', '2026-02-01', 10), 1: { durum: 'Tamamlandı' } } })).getWorksheet('Görevler')!
    expect(degerler(gorevSatiri(ws, 22)).slice(4)).toEqual(['—', '—', '—', '—', '—', '—'])
    expect(gorevSatiri(ws, 22).getCell(2).font.color?.argb).toBe('FF5B6576')
    expect(cubuk(ws, 22)).toMatch(/^\.+$/)
    expect(degerler(gorevSatiri(ws, 3)).slice(7)).toEqual(['—', 'Tarih girilmedi', '—'])
    expect(degerler(gorevSatiri(ws, 1)).slice(4)).toEqual(['—', '—', '—', '—', 'Tarih girilmedi', '—'])
    // Uygulanamaz görevin tarihi (Ocak) aralığı genişletmez.
    expect(ws.getCell(6, 11).value).toBe('Şub')
  })

  it('takvim: ay başına iki sütun, yıl başlıkları, çubuklar; süren görev bugüne kadar; bugünün çizgisi ve ay başlığı', async () => {
    const ws = (await rapor({ gorevler: {
      1: g('Tamamlandı', '2026-10-01', 31, '2026-10-16', '2026-11-10'), 11: g('Devam ediyor', '2026-11-20', 80, '2026-12-01'), 24: g('Başlamadı', '2027-02-16', 5), 4: { durum: 'Başlamadı', planlanan_bitis: '2026-12-15' }
    } })).getWorksheet('Görevler')!
    expect(ws.columnCount).toBe(10 + 5 * 2)
    expect([11, 13, 15, 17, 19].map((c) => ws.getCell(6, c).value)).toEqual(['Eki', 'Kas', 'Ara', 'Oca', 'Şub'])
    expect([ws.getCell(5, 11).value, ws.getCell(5, 16).value, ws.getCell(5, 17).value]).toEqual([2026, 2026, 2027])
    expect(cubuk(ws, 1)).toBe('PGG.......')
    expect(cubuk(ws, 11)).toBe('...PGGPPP.')
    expect(cubuk(ws, 24)).toBe('.........P')
    expect(cubuk(ws, 4)).toBe('....P.....')
    // Bugün: 24.12.2026 → Ara, ikinci yarı (16. sütun).
    for (const no of [1, 11, 24]) expect(gorevSatiri(ws, no).getCell(16).border.left).toMatchObject({ style: 'medium', color: { argb: 'FF1F2933' } })
    expect(gorevSatiri(ws, 1).getCell(15).border.left?.style).toBe('thin')
    expect([dolgu(ws.getCell(6, 15)), dolgu(ws.getCell(6, 13))]).toEqual(['22B8CF', '334155'])
    expect(ws.getCell('A4').text).toContain('Bugün (24.12.2026)')
  })

  it('hiç tarih yoksa takvim yok; bugün aralıkta değilse çizgisi yok; yanlış yazılmış uzak yıl aralığı uzatmaz', async () => {
    const bos = (await rapor({})).getWorksheet('Görevler')!
    expect([bos.columnCount, bos.getCell('A4').text]).toEqual([10, 'Genel ilerleme %0 · Milestone ilerleme %0'])
    const eski = (await rapor({ gorevler: { 1: g('Tamamlandı', '2025-01-01', 10, '2025-01-01', '2025-01-10') } })).getWorksheet('Görevler')!
    expect([eski.columnCount, eski.getCell('A4').text.includes('Bugün')]).toEqual([12, false])
    const uzak = (await rapor({ gorevler: { 1: g('Başlamadı', '2026-12-01', 10), 2: { planlanan_bitis: '2206-01-01' } } })).getWorksheet('Görevler')!
    expect([uzak.columnCount, cubuk(uzak, 2)]).toEqual([12, '..'])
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
