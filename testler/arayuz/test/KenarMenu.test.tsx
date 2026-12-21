// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AnaSayfaIkonu, KenarMenu, ProgramCercevesi, ProjelerIkonu } from '../../../ortak/arayuz'

const GIRISLER = [
  { kimlik: 'a', ad: 'Birinci ekran', ikon: <AnaSayfaIkonu /> },
  { kimlik: 'b', ad: 'İkinci ekran', ikon: <ProjelerIkonu /> }
]

function menuyuCiz() {
  const onSec = vi.fn()
  render(
    <ProgramCercevesi menu={<KenarMenu girisler={GIRISLER} secili="b" onSec={onSec} />}>
      <p>Ekran</p>
    </ProgramCercevesi>
  )
  return { menu: screen.getByRole('navigation', { name: 'Ana menü' }), onSec }
}

afterEach(cleanup)

describe('KenarMenu (F2-06, F2-11a)', () => {
  it('girişler programdan geliyor; seçilen giriş dışarı veriliyor', () => {
    const { menu, onSec } = menuyuCiz()
    expect(within(menu).getAllByRole('listitem').map((o) => o.textContent)).toEqual(['Birinci ekran', 'İkinci ekran'])
    expect(within(menu).getByRole('button', { name: 'İkinci ekran' }).getAttribute('aria-current')).toBe('page')
    expect(within(menu).getByRole('button', { name: 'Birinci ekran' }).getAttribute('aria-current')).toBeNull()
    fireEvent.click(within(menu).getByRole('button', { name: 'Birinci ekran' }))
    expect(onSec.mock.calls).toEqual([['a']])
  })

  it('kapalı (dar ikon şeridi) hali yok: menüde yalnızca girişlerin düğmeleri var, adları hep görünüyor', () => {
    const { menu } = menuyuCiz()
    expect(within(menu).getAllByRole('button').map((d) => d.textContent)).toEqual(['Birinci ekran', 'İkinci ekran'])
    expect(menu.querySelector('[aria-expanded]')).toBeNull()
  })

  it('menü grafit (#1F2933)', () => {
    expect(menuyuCiz().menu.style.background).toBe('rgb(31, 41, 51)')
  })

  it('dar pencerede menü içeriğin üstüne geçiyor: ikisi sığmayınca alt satıra içerik iniyor', () => {
    // jsdom yerleşim hesaplamaz; burada A4'teki kural (sıra, sarma ve en az genişlikler) kontrol edilir.
    const { menu } = menuyuCiz()
    const ekran = screen.getByRole('main')
    expect(menu.nextElementSibling).toBe(ekran)
    expect(menu.parentElement!.style.flexWrap).toBe('wrap')
    expect([menu.style.flex, ekran.style.flex]).toEqual(['0 1 248px', '999 1 560px'])
  })

  it('imza birebir, tek satırda, yatay ve büyük harfe çevrilmeden görünüyor (G4)', () => {
    const { menu } = menuyuCiz()
    const imza = within(menu).getByText((_, o) => o?.tagName === 'SPAN' && o.textContent === 'Design by Barbaros ÇELİK')
    expect(imza.style.whiteSpace).toBe('nowrap')
    expect(imza.style.textTransform).toBe('none')
    expect(menu.innerHTML).not.toContain('writing-mode')
  })

  it('onaylı logo dosyası kullanılıyor (G5)', () => {
    const { menu } = menuyuCiz()
    const logo = within(menu).getByRole('img', { name: 'ARGE Proje Takip Programı' }) as HTMLImageElement
    expect(logo.src).toMatch(/ortak\/arayuz\/logo\/arge_logo\.svg$/)
  })
})
