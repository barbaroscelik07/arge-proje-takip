import { writeFileSync } from 'node:fs'
import { describe, it, expect, vi } from 'vitest'
import { durumRaporu, type DurumRaporuGirdisi } from '../../../ortak/raporlar/src/index.js'
import { projeGorevleri, VARSAYILAN_MILESTONE_TANIMI, VARSAYILAN_SABLON_V1 } from '../../../ortak/veri/src/index.js'
import { KAYNAKLAR } from './yardimci/kaynaklar.js'
import { pdfOku, pdfYap, type PdfSayfasi } from './yardimci/tarayici.js'
import { uydurProje, type UydurProje } from './yardimci/uydurProje.js'

vi.setConfig({ testTimeout: 60_000 }) // tarayıcının açılması

const IMZA = 'ARGE Proje Takip Programı · Design by Barbaros ÇELİK'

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

// En dolu proje: bütün görevler gecikmiş ve sorumlu adları uzun, 12 sipariş, uzun ürün adı ve uzun açıklamalar.
const uzun = (n: number) => 'Uzun açıklama metni, çözünme profili karşılaştırması ve kararlılık sonuçları değerlendiriliyor. '.repeat(n)
const DOLU: UydurProje = {
  ad: 'Uydurma Çok Uzun Adlı Ürün Beta Uzatılmış Salımlı Film Kaplı Tablet 100 mg / 25 mg ve 200 mg / 50 mg', oncelik: 2, tur: 'Biyobenzer', hedef: '2026-10-31',
  formulasyon: 'Muhammed Abdurrahman Uzunsoyadlıoğulları', analitik: 'Şükriye Gülümser Örnekoğulları',
  gorevler: Object.fromEntries(projeNolari().map((n) => [n, { planlanan_bitis: n % 2 ? '2026-11-03' : '2027-02-01', durum: 'Devam ediyor', sorumlu: 'Muhammed Abdurrahman Uzunsoyadlıoğulları' }])),
  tedarik: Array.from({ length: 12 }, (_, i) => ({ malzeme: `Çok uzun adlı referans standart ve impürite karışımı, kromatografi için, seri ${i + 1}`, durum: 'Sipariş edilecek', kategori: 'referans_standart' })),
  aciklama: { formulasyon: uzun(20), analitik: `${uzun(3)}\n\n${uzun(12)}` }
}
function projeNolari(): number[] { return Object.keys(projeGorevleri(VARSAYILAN_SABLON_V1).gorevler).map(Number) }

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

describe('F4-09 proje sayfası ve alt bilgi', () => {
  it('tek projede yalnızca proje sayfası; bölümler tasarımdaki sırada', async () => {
    const { sayfalar, tasan } = await bas([ORNEK], {}, 'proje')
    expect(sayfalar).toHaveLength(1)
    expect(tasan).toEqual([])
    let onceki = -1
    for (const m of ['Uydurma Alfa', 'Durum Raporu · 24.12.2026 15:05', 'Hedef bitiş', '31.10.2026', 'Geciken 1 görev var, en uzun gecikme 10 gün.', 'Genel ilerleme', '%6 · 2 / 32 görev', 'Milestone ilerleme', 'Milestone fazları', 'Geciken görevler (1)', '14.12.2026', '10 gün', 'Devam eden ve sıradaki görevler', '14.01.2027', 'Bekleyen siparişler (1)', 'Kolon K-1', '10.01.2027', 'Son açıklamalar', 'Formülasyon · 18.12.2026', 'Analitik · 18.12.2026']) {
      const yer = sayfalar[0]!.metin.indexOf(m, onceki + 1)
      expect(yer, m).toBeGreaterThan(onceki)
      onceki = yer
    }
  })

  it('F4-31: "Son açıklamalar" yalnızca dolu kutuları yazar, programdaki sırayla; hepsi boşsa "Yok"', async () => {
    const son = async (aciklama: UydurProje['aciklama']) => {
      const { sayfalar, tasan } = await bas([{ ad: 'Uydurma Kutu', aciklama }], {}, `kutu${Object.keys(aciklama ?? {}).length}`)
      expect([sayfalar.length, tasan]).toEqual([1, []])
      return sayfalar[0]!.metin.replace(/\s+/g, ' ').split('Son açıklamalar ')[1]!.split(/ (?:ARGE Proje Takip|1 · Hazırlık)/)[0] // faz şeridinin yazısı PDF'te sonda
    }
    const dort = { patent: 'Yazı dört', etkinMaddeSiparisi: 'Yazı üç', analitik: 'Yazı iki', formulasyon: 'Yazı bir' }
    const hepsi = await son(dort)
    const yer = ['Formülasyon · 18.12.2026', 'Analitik · 18.12.2026', 'Etkin madde siparişi · 18.12.2026', 'Patent · 18.12.2026'].map((m) => hepsi!.indexOf(m))
    expect(yer.every((x, i) => x >= 0 && (i === 0 || x > yer[i - 1]!))).toBe(true)
    for (const m of Object.values(dort)) expect(hepsi).toContain(m)
    expect(await son({ patent: 'Yazı dört', analitik: '', formulasyon: ' ' })).toBe('Patent · 18.12.2026 Yazı dört')
    expect(await son({ formulasyon: '' })).toBe('Yok')
  })

  it('F4-31: dört kutu da uzunken en dolu proje tek sayfaya sığar; kısa kutunun payı uzun olana geçer', async () => {
    const dolu = { formulasyon: uzun(20), analitik: uzun(12), etkinMaddeSiparisi: uzun(15), patent: uzun(10) }
    const { sayfalar, tasan } = await bas([{ ...DOLU, aciklama: dolu }, { ...DOLU, aciklama: { ...dolu, patent: '' } }], {}, 'dort-kutu')
    expect([sayfalar.length, tasan]).toEqual([3, []])
    for (const b of ['Formülasyon', 'Analitik', 'Etkin madde siparişi', 'Patent']) expect(sayfalar[1]!.metin).toContain(`${b} · 18.12.2026`)
    expect(sayfalar[1]!.metin.match(/…/g)!.length).toBeGreaterThanOrEqual(4)
    // Alt sıradaki yazı iki satır: üst sıra kalan yerin hepsini alır.
    const { html } = await bas([{ ...ORNEK, aciklama: { formulasyon: uzun(60), analitik: 'Kısa', patent: 'Kısa' } }])
    const [ust, , alt] = [...html.matchAll(/-webkit-line-clamp:(\d+)">/g)].map((m) => Number(m[1]))
    expect(alt).toBe(1)
    expect(ust).toBeGreaterThan(8)
  })

  it('en dolu proje de tek sayfaya sığar; fazlası "ve N … daha", uzun açıklama "…"', async () => {
    const { sayfalar, tasan, html } = await bas([DOLU, { ...DOLU, ad: 'Uydurma Gama' }, {}], {}, 'dolu')
    expect(tasan).toEqual([])
    expect(sayfalar).toHaveLength(4) // özet + her proje bir sayfa
    for (const s of [sayfalar[1]!, sayfalar[2]!]) {
      expect(s.metin).toMatch(/ve \d+ görev daha/)
      expect(s.metin).toContain('ve 7 sipariş daha')
      expect(s.metin).toContain('…')
      expect(s.metin).toContain('Analitik · 18.12.2026')
      expect((s.metin.match(/Çok uzun adlı/g) ?? []).length).toBe(5)
    }
    // Boş proje: boş bölümde "Yok".
    expect(sayfalar[3]!.metin).toMatch(/Geciken görevler \(0\) Yok/)
    expect(sayfalar[3]!.metin).toMatch(/Bekleyen siparişler \(0\) Yok/)
    expect(html).not.toContain('<script')
    expect(html).not.toMatch(/@page [a-z:]/) // Electron 33'te adlı sayfa projeleri böler
  })

  it('her sayfanın altında imza (7 pt, kalın değil) ve sayfa numarası', async () => {
    const { sayfalar } = await bas([ORNEK, { ad: 'Uydurma İki' }])
    expect(sayfalar).toHaveLength(3)
    sayfalar.forEach((s, i) => {
      expect(s.metin).toContain(IMZA)
      expect(s.metin).toContain(`Sayfa ${i + 1} / 3`)
      const imza = s.yazilar.find((y) => y.metin.startsWith('ARGE Proje Takip'))!
      expect(imza.boyut).toBeCloseTo(7, 0)
      expect(imza.y).toBeLessThan(14 / 25.4 * 72)
      // İçerik alt bilginin üstünde kalır.
      expect(Math.min(...s.yazilar.filter((y) => y.boyut > 7.3).map((y) => y.y))).toBeGreaterThan(14 / 25.4 * 72)
    })
  })

  it('HTML özel karakterleri metin olarak yazılır; internetten kaynak istenmez', async () => {
    const { sayfalar, html } = await bas([{ ad: 'A <b>&</b> "B"', aciklama: { formulasyon: '<img src=x>' } }])
    expect(sayfalar[0]!.metin).toContain('A <b>&</b> "B"')
    expect(sayfalar[0]!.metin).toContain('<img src=x>')
    expect(html.replace(/base64,[^)"]+/g, '')).not.toMatch(/https?:/)
  })
})
