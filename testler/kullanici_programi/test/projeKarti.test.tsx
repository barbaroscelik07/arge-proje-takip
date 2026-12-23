// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ArayuzProjeKarti, ArgeKopru, OzetSatiri, ProgramDurumu, ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { Uygulama } from '../../../kullanici_programi/src/renderer/src/Uygulama'

// F2-33: Proje kartının üst bölümü ve sekmeler; köprü taklit edilir, proje uydurmadır.
const DURUM: ProgramDurumu = { baglanti: 'hazır', bakim: 'kapalı', yerelDiskHatasi: null, guncellemeGerekiyor: false, bozukDosyaOlanProjeler: [], bekleyenProjeler: [], kaydediliyor: false, sonYenileme: null }
const satir = (kimlik: string, ad: string): OzetSatiri => ({ kimlik, cakismaVar: false, bozukDosyaVar: false, ozet: { urun_adi: ad } })
const UST: ProjeKartiVerisi['ust'] = {
  urunAdi: 'Ürün A',
  durum: 'Devam ediyor',
  oncelik: 1,
  doz: '10 mg',
  farmasotikForm: 'film tablet',
  baslangicTarihi: '2025-09-10',
  hedefBitisTarihi: '2027-03-15',
  etkinMaddeler: ['Madde A', 'Madde B'],
  genelIlerleme: { tamamlanan: 18, uygulanabilir: 23, uygulanamaz: 9, yuzde: 78 },
  pmIlerlemesi: { tamamlanan: 13, uygulanabilir: 16, yuzde: 81, eslestirilmemis: 2 },
  siradakiAdim: { no: 14, ad: 'CTD hazırlanması', planlananBitis: '2026-12-30' }
}

let durum: ProgramDurumu
let durumDegisti: () => void
let projeKarti: ReturnType<typeof vi.fn<(kimlik: string) => Promise<ArayuzProjeKarti>>>
let projeAcildi: ReturnType<typeof vi.fn<(kimlik: string) => Promise<void>>>
let cakismalar: ReturnType<typeof vi.fn<ArgeKopru['cakismalar']>>

beforeEach(() => {
  durum = DURUM
  projeKarti = vi.fn(async () => ({ ust: UST }))
  projeAcildi = vi.fn(async () => undefined)
  cakismalar = vi.fn(async () => [])
  ;(window as unknown as { arge: Partial<ArgeKopru> }).arge = {
    ozetler: async () => [satir('P-0001', 'Ürün A'), satir('P-0002', 'Ürün B')],
    programDurumu: async () => durum,
    projeAyrintisi: async () => ({ hata: 'yok' }),
    filtreSecenekleri: async () => ({ turler: [], kisiler: [] }),
    ozetlerDegisti: () => () => undefined,
    durumDegisti: (f) => ((durumDegisti = f), () => undefined),
    projeKarti,
    projeAcildi,
    cakismalar
  }
})
afterEach(cleanup)

const bekle = (): Promise<void> => act(async () => undefined)
async function kartiAc(ad = 'Ürün A'): Promise<void> {
  if (screen.queryByRole('grid') === null) {
    render(<Uygulama />)
    await bekle()
  }
  fireEvent.mouseDown(screen.getByRole('rowheader', { name: new RegExp(ad) }))
  fireEvent.mouseUp(document.body)
  await bekle()
  fireEvent.click(screen.getByRole('button', { name: /Proje kartını aç/ }))
  await bekle()
}
const bolge = (ad: string): string => screen.getByRole('region', { name: ad }).textContent!

describe('proje kartı (F2-33)', () => {
  it('Bitti: üst bölümde köprüden gelen değerler; eşleştirilmemiş adım sayısı PM kartının alt yazısında', async () => {
    await kartiAc()
    expect(projeKarti).toHaveBeenLastCalledWith('P-0001')
    expect(projeAcildi.mock.calls).toEqual([['P-0001']])
    expect(cakismalar.mock.calls).toEqual([['P-0001']])
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Ürün A')
    expect(screen.getByRole('navigation', { name: 'Konum' }).textContent).toBe('Projeler / Ürün A')
    const ust = screen.getByRole('heading', { level: 1 }).closest('header')!
    expect(ust.textContent).toContain('Devam ediyor')
    expect(ust.textContent).toContain('Öncelik 1')
    expect(ust.querySelector('p')!.textContent).toBe('Madde A, Madde B · 10 mg film tablet · Başlangıç 10.09.2025 · Hedef bitiş 15.03.2027')
    expect(bolge('Genel ilerleme')).toBe('Genel ilerleme%7818 / 23 uygulanabilir görev tamamlandı · 9 görev uygulanamaz')
    expect(bolge('PM ilerleme')).toBe("PM ilerleme%8113 / 16 Milestone adımı tamamlandı2 adım eşleştirilmemiş · bağlantıyı yönetici Kontrol Paneli'nden kurar")
    expect(bolge('Sıradaki adım')).toBe('Sıradaki adımCTD hazırlanmasıPlanlanan bitiş 30.12.2026')
  })

  it('Eşleştirilmemiş adım yoksa yazı yok; uygulanabilir görev yoksa ve Milestone tanımı okunamadıysa "—"; boş bilgiler özet satırında yazılmıyor', async () => {
    projeKarti.mockResolvedValue({ ust: { ...UST, oncelik: null, etkinMaddeler: [], doz: null, baslangicTarihi: null, pmIlerlemesi: { tamamlanan: 16, uygulanabilir: 16, yuzde: 100, eslestirilmemis: 0 }, siradakiAdim: null } })
    await kartiAc()
    expect(bolge('PM ilerleme')).toBe('PM ilerleme%10016 / 16 Milestone adımı tamamlandı')
    expect(bolge('Sıradaki adım')).toBe('Sıradaki adım—')
    expect(screen.getByRole('heading', { level: 1 }).closest('header')!.querySelector('p')!.textContent).toBe('film tablet · Hedef bitiş 15.03.2027')
    projeKarti.mockResolvedValue({ ust: { ...UST, genelIlerleme: { tamamlanan: 0, uygulanabilir: 0, uygulanamaz: 32, yuzde: null }, pmIlerlemesi: null, siradakiAdim: null } })
    durum = { ...DURUM, sonYenileme: '2026-12-23T09:00:00.000Z' }
    await act(async () => durumDegisti()) // düzenli yenilemede kart yeniden okunur
    expect(bolge('Genel ilerleme')).toBe('Genel ilerleme—Uygulanabilir görev yok · 32 görev uygulanamaz')
    expect(bolge('PM ilerleme')).toBe('PM ilerleme—Milestone tanımı okunamadı')
  })

  it('Bitti: yedi sekme arasında geçiliyor; henüz yapılmamış sekme boş durum gösteriyor', async () => {
    await kartiAc()
    const sekmeler = within(screen.getByRole('tablist', { name: 'Proje bölümleri' })).getAllByRole('tab')
    expect(sekmeler.map((s) => s.textContent)).toEqual(['Bilgiler', 'Etkin Madde', 'Görevler', 'Milestone', 'Tedarik', 'Dokümanlar', 'Geçmiş'])
    for (const s of sekmeler) {
      fireEvent.click(s)
      expect(screen.getByRole('tab', { selected: true })).toBe(s)
      expect(screen.getByRole('tabpanel', { name: s.textContent! })).toBeTruthy()
    }
    expect(screen.getByRole('tabpanel').textContent).toBe('Bu sekme henüz hazır değil.')
  })

  it('"Projeler" bağlantısı ve menü listeye döndürüyor; arama ve seçim korunuyor; kart açıkken tablo gizli', async () => {
    render(<Uygulama />)
    await bekle()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Ara' }), { target: { value: 'Ürün B' } })
    await kartiAc('Ürün B')
    expect(screen.queryByRole('grid')).toBeNull()
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Konum' })).getByRole('button', { name: 'Projeler' }))
    await bekle()
    expect((screen.getByRole('searchbox', { name: 'Ara' }) as HTMLInputElement).value).toBe('Ürün B')
    expect(screen.queryByRole('tablist')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Proje kartını aç/ })) // seçim duruyor
    await bekle()
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Ana menü' })).getByText('Projeler'))
    expect(screen.queryByRole('tablist')).toBeNull()
  })

  it('Proje okunamadıysa uyarı; daha önce okunduysa ekrandaki bilgiler kalıyor', async () => {
    projeKarti.mockResolvedValueOnce({ hata: 'ENOENT' }).mockResolvedValueOnce({ hata: 'ENOENT' })
    await kartiAc()
    expect(screen.getByText('Proje okunamadı.')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Ürün A') // tablodaki adı
    for (const [i, yanit] of [{ ust: UST }, { hata: 'ENOENT' }].entries()) {
      projeKarti.mockResolvedValue(yanit)
      durum = { ...DURUM, sonYenileme: `2026-12-23T09:00:0${i}.000Z` }
      await act(async () => durumDegisti())
      expect(screen.queryByText('Proje okunamadı.')).toBeNull()
      expect(bolge('Genel ilerleme')).toContain('%78')
    }
  })
})
