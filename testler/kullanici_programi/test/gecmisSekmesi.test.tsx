// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ArayuzGecmisi, ArgeKopru } from '../../../kullanici_programi/src/kopru'
import { GecmisSekmesi } from '../../../kullanici_programi/src/renderer/src/GecmisSekmesi'
import { bas, bekle } from './yardimci/kartSahnesi'

// F2-43: Geçmiş sekmesi; geçmişin okunması taklittir (okuma: gecmisVerisi.test.ts).
type Satir = Exclude<ArayuzGecmisi, { hata: string }>['satirlar'][number]
const s = (gun: string, saat: string, ek: Partial<Satir>): Satir => ({ kimlik: `${gun}${saat}`, tarih: new Date(`${gun}T${saat}:00`).toISOString(), tur: 'değişti', sekme: 'Bilgiler', bolum: 'Genel', satir: null, alan: 'Doz', onceki: '', yeni: '', ...ek }) as Satir
const UZUN = `İlk satır\n${'Pivotal numune üretildi. '.repeat(20)}SON`
const Y2026 = [
  s('2026-12-18', '16:42', { alan: 'Hedef bitiş tarihi', onceki: '28.02.2027', yeni: '15.03.2027' }),
  s('2026-12-18', '15:10', { tur: 'eklendi', sekme: 'Dokümanlar', bolum: null, alan: 'Doküman', yeni: 'Üretim raporu.docx' }),
  s('2026-12-14', '11:03', { sekme: 'Görevler', bolum: null, satir: '21 Hazırlık', alan: 'Durum', onceki: 'Başlamadı', yeni: 'Devam ediyor' }),
  s('2026-12-14', '10:40', { tur: 'çakışma çözüldü', alan: 'Öncelik', onceki: '2', yeni: '1' }),
  s('2026-11-12', '13:55', { tur: 'silindi', sekme: 'Tedarik', bolum: null, alan: 'Satır', onceki: 'Metanol · 2 L' }),
  s('2026-11-12', '09:00', { tur: 'sıra değişti', sekme: 'Etkin Madde', bolum: 'Üretici B', alan: 'Satır sırası', onceki: 'A, B', yeni: UZUN }),
  s('2026-11-12', '08:00', { tur: null, sekme: null, bolum: null, alan: '', yeni: 'eski biçim' })
]
const Y2025 = [s('2025-12-31', '23:59', { yeni: '5 mg' })]
const gecmis = vi.fn<ArgeKopru['gecmis']>()
afterEach(cleanup)
async function goster(yillar: Record<number, Satir[]>): Promise<ReturnType<typeof render>> {
  gecmis.mockReset().mockImplementation(async (_k, yil = 2026) => {
    const eski = Object.keys(yillar).map(Number).filter((y) => y < yil)
    return { yil, eskiYil: eski.length > 0 ? Math.max(...eski) : null, satirlar: yillar[yil] ?? [] }
  })
  ;(window as unknown as { arge: Partial<ArgeKopru> }).arge = { gecmis }
  const r = render(<GecmisSekmesi proje="P-0001" surum={1} />)
  await bekle()
  return r
}
const satirlar = (): string[][] => (screen.queryByRole('table', { name: 'Geçmiş' }) === null ? [] : within(screen.getByRole('table', { name: 'Geçmiş' })).getAllByRole('row').slice(1).map((r) => [...r.children].map((h) => h.textContent!)))
const saatler = (): string[] => satirlar().filter((r) => r.length > 1).map((r) => r[0])
const ara = (m: string): void => void fireEvent.change(screen.getByRole('searchbox', { name: 'Geçmişte ara' }), { target: { value: m } })
const sekmeSec = async (ad: string): Promise<void> => {
  await bas(screen.getByRole('combobox', { name: 'Sekme' }))
  await bas(screen.getByRole('option', { name: ad }))
}

describe('Geçmiş sekmesi (F2-43)', () => {
  it('Bitti: farklı günler doğru başlık ve sırayla; değişiklik, ekleme, silme ve çakışma doğru; kişi ve bilgisayar bilgisi yok', async () => {
    await goster({ 2026: Y2026 })
    const r = satirlar()
    expect(r.filter((x) => x.length === 1).flat()).toEqual(['18.12.2026 Cuma', '14.12.2026 Pazartesi', '12.11.2026 Perşembe'])
    expect(r.slice(0, 8)).toEqual([
      ['18.12.2026 Cuma'],
      ['16:42', 'Bilgiler › Genel', 'Hedef bitiş tarihi', '28.02.2027', '15.03.2027'],
      ['15:10', 'Dokümanlar', 'Doküman Eklendi', '—', 'Üretim raporu.docx'],
      ['14.12.2026 Pazartesi'],
      ['11:03', 'Görevler', '21 · Hazırlık › Durum', 'Başlamadı', 'Devam ediyor'],
      ['10:40', 'Bilgiler › Genel', 'Öncelik Çakışma çözüldü', '2 (seçilmeyen değer)', '1'],
      ['12.11.2026 Perşembe'],
      ['13:55', 'Tedarik', 'Satır Silindi', 'Metanol · 2 L', '—']
    ])
    expect(r[8].slice(0, 4)).toEqual(['09:00', 'Etkin Madde › Üretici B', 'Satır sırası', 'A, B'])
    expect(r[9]).toEqual(['08:00', '—', '—', '—', 'eski biçim'])
    expect(screen.getAllByRole('columnheader').filter((h) => h.getAttribute('scope') === 'col').map((h) => h.textContent)).toEqual(['Saat', 'Yer', 'Alan', 'Önceki değer', 'Yeni değer'])
    expect(screen.queryByRole('button', { name: /yılını da göster/ })).toBeNull()
  })

  it('Uzun metin kısalıyor; "Tamamını göster" satırı genişletiyor', async () => {
    await goster({ 2026: Y2026 })
    expect(screen.queryByText(/SON$/)).toBeNull()
    await bas(screen.getByRole('button', { name: 'Tamamını göster' }))
    expect(screen.getByText(/SON$/)).toBeTruthy()
  })

  it('Bitti: arama ve filtre süzüyor; sonuç yoksa yazı çıkıyor', async () => {
    await goster({ 2026: Y2026 })
    ara('ÜRETİM')
    expect(saatler()).toEqual(['15:10'])
    ara('üretici b') // yer aranmaz, yalnızca alan ve değer
    expect(screen.getByText('Aramaya uyan değişiklik yok')).toBeTruthy()
    ara('hazırlık')
    expect(saatler()).toEqual(['11:03'])
    await sekmeSec('Tedarik')
    expect(saatler()).toEqual([])
    ara('')
    expect(saatler()).toEqual(['13:55'])
    expect(screen.getByRole('combobox', { name: 'Sekme' }).textContent).toBe('Sekme: Tedarik')
    await bas(screen.getByRole('combobox', { name: 'Sekme' }))
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Hepsi', 'Bilgiler', 'Etkin Madde', 'Görevler', 'Tedarik', 'Dokümanlar'])
    await bas(screen.getByRole('option', { name: 'Hepsi' }))
    expect(saatler()).toHaveLength(7)
  })

  it('Bitti: eski yıl düğmeyle ekleniyor; arama yalnızca açılmış yıllarda; yenilenince açılmış yıllar kalıyor', async () => {
    const r = await goster({ 2026: Y2026, 2025: Y2025, 2023: [s('2023-01-02', '10:00', { yeni: 'ilk' })] })
    ara('5 mg')
    expect(screen.getByText('Aramaya uyan değişiklik yok')).toBeTruthy()
    await bas(screen.getByRole('button', { name: '2025 yılını da göster' }))
    expect(satirlar()).toEqual([['31.12.2025 Çarşamba'], ['23:59', 'Bilgiler › Genel', 'Doz', '—', '5 mg']])
    ara('')
    expect(saatler()).toHaveLength(8)
    r.rerender(<GecmisSekmesi proje="P-0001" surum={2} />)
    await bekle()
    expect(saatler()).toHaveLength(8)
    expect(gecmis.mock.calls.map((c) => c[1])).toEqual([undefined, undefined, 2025, undefined, 2025])
    await bas(screen.getByRole('button', { name: '2023 yılını da göster' }))
    expect(saatler()).toHaveLength(9)
    expect(screen.queryByRole('button', { name: /yılını da göster/ })).toBeNull()
  })

  it('Boş hal ve okunamayan geçmiş; okunamazsa ekrandaki kalıyor', async () => {
    await goster({})
    expect(screen.getByText('Henüz değişiklik yok')).toBeTruthy()
    cleanup()
    const r = await goster({ 2026: Y2026 })
    gecmis.mockResolvedValue({ hata: 'OKUNAMADI' })
    r.rerender(<GecmisSekmesi proje="P-0001" surum={2} />)
    await bekle()
    expect(screen.getByRole('alert').textContent).toBe('Geçmiş okunamadı.')
    expect(saatler()).toHaveLength(7)
  })
})
