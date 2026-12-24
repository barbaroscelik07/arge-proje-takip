import { writeFileSync } from 'node:fs'
import { describe, it, expect, vi } from 'vitest'
import { durumRaporu, type DurumRaporuGirdisi } from '../../../ortak/raporlar/src/index.js'
import { VARSAYILAN_MILESTONE_TANIMI } from '../../../ortak/veri/src/index.js'
import { KAYNAKLAR } from './yardimci/kaynaklar.js'
import { pdfOku, pdfYap, type PdfSayfasi } from './yardimci/tarayici.js'
import { uydurProje, type UydurProje } from './yardimci/uydurProje.js'

vi.setConfig({ testTimeout: 60_000 }) // tarayıcının açılması

async function bas(projeler: UydurProje[], d: Partial<DurumRaporuGirdisi> = {}, ad = ''): Promise<{ sayfalar: PdfSayfasi[]; tasan: string[]; html: string }> {
  const rapor = durumRaporu({ projeler: projeler.map(uydurProje), tanim: VARSAYILAN_MILESTONE_TANIMI, simdi: new Date(2026, 11, 24, 15, 5), kapsam: 'butun', icerik: 'ozet-ve-projeler', ...d }, KAYNAKLAR)
  const { pdf, tasan } = await pdfYap(rapor)
  if (process.env['PDF_KLASORU'] && ad) writeFileSync(`${process.env['PDF_KLASORU']}/${ad}.pdf`, pdf)
  return { sayfalar: await pdfOku(pdf), tasan, html: rapor.html }
}

const geciken = { planlanan_bitis: '2026-12-14' }
const ORNEK: UydurProje = {
  ad: 'Uydurma Alfa', oncelik: 1, tur: 'Jenerik', hedef: '2026-10-31', formulasyon: 'Ayşe Örnek', analitik: 'Can Örnek',
  gorevler: { 1: { durum: 'Tamamlandı' }, 2: { durum: 'Tamamlandı' }, 3: { ...geciken, sorumlu: 'Ayşe Örnek' }, 4: { durum: 'Devam ediyor', planlanan_bitis: '2027-01-14' } },
  tedarik: [{ malzeme: 'Kolon K-1', durum: 'Sipariş edildi', tahmini_gelis: '2027-01-10' }], aciklama: { formulasyon: 'Deneme serisi hazırlanıyor.', analitik: 'Yöntem çalışması sürüyor.' }
}

describe('F4-08 genel özet sayfası', () => {
  it('başlık, kutular ve tablolar tasarımdaki sırada; tablo sayfayı aşınca başlığı yinelenir', async () => {
    const { sayfalar } = await bas([ORNEK, ...Array.from({ length: 44 }, (_, i) => ({ ad: `Uydurma ${String(i + 1).padStart(2, '0')}`, durum: i % 3 ? 'Devam ediyor' : 'Beklemede', oncelik: 3 }))], { icerik: 'yalnizca-ozet' }, 'ozet')
    expect(sayfalar.length).toBeGreaterThan(1)
    const [ilk] = sayfalar
    let onceki = -1
    for (const m of ['Durum Raporu', 'Bütün projeler (45) · 24.12.2026 15:05', '45 proje: 30 devam ediyor. Geciken görevi olan 1 proje var, en uzun gecikme 10 gün (Uydurma Alfa).', 'Toplam proje', 'Ortalama genel ilerleme', 'Geciken görevi olan proje', 'Bekleyen sipariş', 'Duruma göre projeler', 'En çok geciken 5 proje', 'Projeler · önceliğe göre', 'Uydurma Alfa', 'Uydurma 01']) {
      const yer = ilk!.metin.indexOf(m, onceki + 1)
      expect(yer, m).toBeGreaterThan(onceki)
      onceki = yer
    }
    for (const s of sayfalar) for (const b of ['Proje', 'Tür', 'Öncelik', 'Durum', 'Genel ilerleme', 'Milestone', 'Geciken', 'Sıradaki adım', 'Hedef bitiş']) expect(s.metin).toContain(b)
    // Devam sayfasında üstte en az 12 mm boşluk kalır.
    for (const s of sayfalar.slice(1)) expect(Math.max(...s.yazilar.map((y) => y.y))).toBeLessThan((297 - 12) / 25.4 * 72)
    expect(sayfalar.at(-1)!.metin).toContain('Uydurma 44')
    expect(sayfalar.map((s) => s.metin).join(' ')).not.toMatch(/proje sonraki sayfada|\bPM\b/)
  })

  it('seçili projeler yazısı; geciken yoksa "Yok"; "yalnızca genel özet"te proje sayfası yok', async () => {
    const { sayfalar } = await bas([{ ad: 'Uydurma Bir' }, { ad: 'Uydurma İki' }], { kapsam: 'secili', icerik: 'yalnizca-ozet' })
    expect(sayfalar).toHaveLength(1)
    expect(sayfalar[0]!.metin).toContain('Seçili projeler (2) · 24.12.2026 15:05')
    expect(sayfalar[0]!.metin).toMatch(/En çok geciken 5 proje Yok/)
  })
})
