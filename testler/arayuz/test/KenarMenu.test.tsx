// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AnaSayfaIkonu, KenarMenu, ProjelerIkonu } from '../../../ortak/arayuz'

const GIRISLER = [
  { kimlik: 'a', ad: 'Birinci ekran', ikon: <AnaSayfaIkonu /> },
  { kimlik: 'b', ad: 'İkinci ekran', ikon: <ProjelerIkonu /> }
]

function menuyuCiz() {
  const onSec = vi.fn()
  render(<KenarMenu girisler={GIRISLER} secili="b" onSec={onSec} />)
  return { menu: screen.getByRole('navigation', { name: 'Ana menü' }), onSec }
}

// İmzanın bütün yazısını taşıyan en içteki öğe.
function imza(menu: HTMLElement): HTMLElement {
  return within(menu).getByText((_, o) => o?.tagName === 'SPAN' && o.textContent === 'Design by Barbaros ÇELİK')
}

afterEach(cleanup)

describe('KenarMenu (F2-06)', () => {
  it('menü kapanıyor ve yeniden açılıyor', () => {
    const { menu } = menuyuCiz()
    expect(menu.style.flex).toBe('0 0 248px')
    expect(within(menu).getByText('Birinci ekran')).toBeTruthy()

    const kapat = within(menu).getByRole('button', { name: 'Menüyü kapat' })
    expect(kapat.getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(kapat)
    expect(menu.style.flex).toBe('0 0 72px')
    expect(within(menu).queryByText('Birinci ekran')).toBeNull()
    expect(within(menu).queryByRole('img')).toBeNull()

    const ac = within(menu).getByRole('button', { name: 'Menüyü aç' })
    expect(ac.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(ac)
    expect(menu.style.flex).toBe('0 0 248px')
    expect(within(menu).getByText('Birinci ekran')).toBeTruthy()
    expect(within(menu).getByRole('img')).toBeTruthy()
  })

  it('girişler programdan geliyor; seçilen giriş dışarı veriliyor (menü kapalıyken de)', () => {
    const { menu, onSec } = menuyuCiz()
    expect(within(menu).getAllByRole('listitem').map((o) => o.textContent)).toEqual(['Birinci ekran', 'İkinci ekran'])
    expect(within(menu).getByRole('button', { name: 'İkinci ekran' }).getAttribute('aria-current')).toBe('page')
    expect(within(menu).getByRole('button', { name: 'Birinci ekran' }).getAttribute('aria-current')).toBeNull()

    fireEvent.click(within(menu).getByRole('button', { name: 'Birinci ekran' }))
    fireEvent.click(within(menu).getByRole('button', { name: 'Menüyü kapat' }))
    fireEvent.click(within(menu).getByRole('button', { name: 'Birinci ekran' }))
    expect(onSec.mock.calls).toEqual([['a'], ['a']])
  })

  it('imza açık ve kapalı menüde birebir, tek satırda ve büyük harfe çevrilmeden görünüyor (G4)', () => {
    const { menu } = menuyuCiz()
    for (const dugme of ['Menüyü kapat', 'Menüyü aç']) {
      expect(imza(menu).style.whiteSpace).toBe('nowrap')
      expect(imza(menu).style.textTransform).toBe('none')
      fireEvent.click(within(menu).getByRole('button', { name: dugme }))
    }
  })

  it('onaylı logo dosyası kullanılıyor (G5)', () => {
    const { menu } = menuyuCiz()
    const logo = within(menu).getByRole('img', { name: 'ARGE Proje Takip Programı' }) as HTMLImageElement
    expect(logo.src).toMatch(/ortak\/arayuz\/logo\/arge_logo\.svg$/)
  })
})
