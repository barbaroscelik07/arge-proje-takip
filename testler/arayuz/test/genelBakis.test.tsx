// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ArsivIkonu, AyarlarIkonu, DokumanlarIkonu, GorevlerIkonu, KenarMenu, RaporlarIkonu, TakvimIkonu, TedarikIkonu, uzunTarihYaz } from '../../../ortak/arayuz'
import { GenelBakisOrnegi } from './yardimci/genelBakisOrnegi'
import { renkSiniflari } from './yardimci/renkSinifi'

// Proje, görev ve kişi adları uydurmadır.
afterEach(cleanup)

const ciz = (bos = false) => {
  const bildir = vi.fn()
  render(<GenelBakisOrnegi bildir={bildir} bos={bos} />)
  return bildir
}
const bolum = (ad: string) => within(screen.getByRole('region', { name: ad }))
const satirlar = (ad: string) => bolum(ad).getAllByRole('row').slice(1).map((s) => [...(s as HTMLTableRowElement).cells].map((h) => h.textContent))
const basliklar = (ad: string) => bolum(ad).getAllByRole('columnheader').map((b) => b.textContent)

describe('Genel Bakış bölümleri (F6-01)', () => {
  it('geciken görevler: sayılar listenin tamamından, ekranda ilk 5 satır', () => {
    ciz()
    expect(bolum('Geciken görevler').getByText('11 görev · 6 proje')).toBeTruthy()
    expect(basliklar('Geciken görevler')).toEqual(['Görev', 'Sorumlu', 'Planlanan bitiş', 'Gecikme'])
    expect(satirlar('Geciken görevler')).toHaveLength(5)
    expect(satirlar('Geciken görevler')[0]).toEqual(['Kolon-reaktif-standart-impürite siparişiÜrün 0', 'A. Deneme', '17.11.2026', '41 gün'])
    expect(bolum('Geciken görevler').getByRole('button', { name: 'Tümünü göster (11)' })).toBeTruthy()
  })

  it('yaklaşan görevler: bugün, yarın ve gün sayısı', () => {
    ciz()
    expect(bolum('Yaklaşan görevler').getByText('14 gün içinde 4 görev')).toBeTruthy()
    expect(satirlar('Yaklaşan görevler').map((s) => s[2])).toEqual(['28.12.2026bugün', '28.12.2026yarın', '28.12.20263 gün', '28.12.202614 gün'])
  })

  it('öncelikli projeler: en çok 8 satır; girilmemiş bilgi "—"', () => {
    ciz()
    expect(basliklar('Öncelikli projeler')).toEqual(['Öncelik', 'Proje', 'Durum', 'Genel ilerleme', 'Milestone', 'Sıradaki görev', 'Hedef bitiş'])
    const s = satirlar('Öncelikli projeler')
    expect([s.length, bolum('Öncelikli projeler').getByText('Öncelik 1 ve 2 · 10 proje') !== null]).toEqual([8, true])
    expect(s[0]).toEqual(['1', 'Ürün 0 50 mg TabletJenerik', 'Devam ediyor', '%72', '10/16', 'Scale-up üretimi07.01.2027', '30.04.2027'])
    expect([s[2][5], s[2][6], s[3][2], s[3][3]]).toEqual(['—', '—', '—', '—'])
  })

  it('siparişler ve açıklamalar', () => {
    ciz()
    expect(bolum('Bekleyen siparişler').getByText('2 sipariş · 1 tanesinin günü geçti')).toBeTruthy()
    expect(satirlar('Bekleyen siparişler')).toEqual([
      ['Etkin madde · Madde AÜrün 1', '02.11.2026', '21.12.2026'],
      ['Laktoz monohidratÜrün 2', '—', '—']
    ])
    expect(bolum('Son açıklamalar').getAllByRole('listitem')).toHaveLength(5)
    expect(bolum('Son açıklamalar').getAllByRole('listitem')[1].textContent).toBe('Ürün 2Formülasyon28.12.2026Kısa açıklama.')
  })

  it('tıklama: ad düğmesi, satırın kendisi, bağlantılar ve durum kartları birer kez bildiriyor', async () => {
    const bildir = ciz()
    const bas = (ad: string, dugme: string | RegExp) => userEvent.click(bolum(ad).getByRole('button', { name: dugme }))
    await bas('Geciken görevler', /^Kolon/)
    await userEvent.click(bolum('Geciken görevler').getByText('40 gün')) // düğme olmayan hücre
    await bas('Geciken görevler', 'Tümünü göster (11)')
    await bas('Yaklaşan görevler', 'Yaklaşan 1')
    await bas('Yaklaşan görevler', 'Görevler ekranını aç')
    await bas('Öncelikli projeler', /^Ürün 1/)
    await bas('Öncelikli projeler', 'Bütün projeleri göster (28)')
    await bas('Bekleyen siparişler', 'Laktoz monohidrat')
    await bas('Bekleyen siparişler', 'Tedarik ekranını aç')
    await bas('Son açıklamalar', /^Ürün 3/)
    await userEvent.click(screen.getByRole('button', { name: /^Beklemede/ }))
    expect(bildir.mock.calls).toEqual([
      ['geciken', 'g0'], ['geciken', 'g1'], ['gecikenler'], ['yaklasan', 'y1'], ['gorevler'], ['proje', 'p1'], ['projeler'],
      ['siparis', 's2'], ['tedarik'], ['aciklama', 'a3'], ['durum', 'beklemede']
    ])
  })

  it('klavye: görev adı Enter ile bir kez açılıyor', async () => {
    const bildir = ciz()
    bolum('Yaklaşan görevler').getByRole('button', { name: 'Yaklaşan 0' }).focus()
    await userEvent.keyboard('{Enter}')
    expect(bildir.mock.calls).toEqual([['yaklasan', 'y0']])
  })

  it('boş bölüm gizlenmiyor, yazısı görünüyor', () => {
    ciz(true)
    expect(screen.getAllByRole('region').filter((b) => b.querySelector('h2')).map((b) => [b.querySelector('h2')!.textContent, b.querySelector('p')!.textContent])).toEqual([
      ['Geciken görevler', 'Geciken görev yok.'],
      ['Yaklaşan görevler', '14 gün içinde biten görev yok.'],
      ['Öncelikli projeler', 'Önceliği 1 ya da 2 olan proje yok.'],
      ['Bekleyen siparişler', 'Bekleyen sipariş yok.'],
      ['Son açıklamalar', 'Henüz açıklama yok.']
    ])
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('sarı etiket ile kırmızı tarih aynı bölümde bulunmuyor (G2)', () => {
    const belge = new DOMParser().parseFromString(renderToStaticMarkup(<GenelBakisOrnegi bildir={() => {}} />), 'text/html')
    const renkler = [...belge.querySelectorAll('section')].map((b) => renkSiniflari(b.outerHTML))
    expect(renkler.filter((r) => r.has('sarı')).length).toBe(2) // durum kartları ve öncelikli projeler
    expect(renkler.filter((r) => r.has('kırmızı')).length).toBe(2) // geciken görevler ve siparişler
    expect(renkler.some((r) => r.has('sarı') && r.has('kırmızı'))).toBe(false)
  })

  it('günün tarihi', () => {
    expect([uzunTarihYaz('2026-12-28'), uzunTarihYaz('2028-02-29'), uzunTarihYaz('')]).toEqual(['28 Aralık 2026 Pazartesi', '29 Şubat 2028 Salı', ''])
  })
})

describe('kenar menünün yeni satırları (F6-01)', () => {
  it('her satırın kendi ikonu var', () => {
    const ikonlar = [GorevlerIkonu, TakvimIkonu, DokumanlarIkonu, RaporlarIkonu, TedarikIkonu, ArsivIkonu, AyarlarIkonu]
    render(<KenarMenu secili="1" onSec={() => {}} girisler={ikonlar.map((Ikon, i) => ({ kimlik: String(i), ad: `Ekran ${i}`, ikon: <Ikon /> }))} />)
    const cizimler = screen.getAllByRole('button').map((d) => d.querySelector('svg')!)
    expect(new Set(cizimler.map((c) => c.innerHTML)).size).toBe(ikonlar.length)
    expect(cizimler.every((c) => c.getAttribute('aria-hidden') === 'true')).toBe(true)
  })
})
