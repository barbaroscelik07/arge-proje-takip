import ExcelJS from 'exceljs'
import { afterAll, beforeAll, describe, it, expect, vi } from 'vitest'
import { projeRaporu } from '../../../ortak/raporlar/src/index.js'
import { gorevlerSekmesi, projeIlerlemesi, VARSAYILAN_MILESTONE_TANIMI, type KartGorevi, type ProjeGorevi, type ProjeGorevleriVerisi } from '../../../ortak/veri/src/index.js'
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

const kartGorevleri = (v: Veri) => gorevlerSekmesi(v['gorevler'], null, BUGUN).gruplar.flatMap((x) => x.gorevler)

// Excel'deki değerler programın hesabıyla aynı mı: başlangıç, süre, bitiş, sapma, grup sayıları ve çubuklar.
function programlaKarsilastir(h: Hesap, ws: ExcelJS.Worksheet, v: Veri): void {
  for (const x of kartGorevleri(v)) {
    const r = satirNo(ws, x.no)
    expect([x.no, ...[F, G, H, K].map((c) => h.deger('Görevler', ws.getCell(r, c).address))]).toEqual([x.no, seri(x.planlananBaslangic.tarih), x.sure ?? '', seri(x.planlananBitis.tarih), x.sapma ?? '—'])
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

