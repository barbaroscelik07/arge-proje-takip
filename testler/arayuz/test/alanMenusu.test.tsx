// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Alan, BolumBasligi, type Islem } from '../../../ortak/arayuz'

function ciz(kapaliIslemler?: readonly Islem[]) {
  const onIslem = vi.fn()
  const onDegis = vi.fn()
  render(
    <>
      <button type="button">Önceki</button>
      <Alan tur="kisaMetin" ad="Doz" deger="10 mg" onDegis={onDegis} onIslem={onIslem} kapaliIslemler={kapaliIslemler} />
      <button type="button">Sonraki</button>
    </>
  )
  return { onIslem, onDegis, kisi: userEvent.setup() }
}
const menu = () => screen.getByRole('button', { name: 'Doz: alan işlemleri' })
const deger = () => screen.getByRole('button', { name: 'Doz 10 mg' })
const gorunuyor = () => menu().closest<HTMLElement>('[data-menu]')!.style.opacity === '1'

afterEach(cleanup)

describe('Alan menüsü (F2-11i)', () => {
  it('yalnızca fare alanın üstündeyken görünüyor', async () => {
    const { kisi } = ciz()
    expect(gorunuyor()).toBe(false)
    await kisi.hover(deger())
    expect(gorunuyor()).toBe(true)
    await kisi.hover(screen.getByRole('button', { name: 'Sonraki' }))
    expect(gorunuyor()).toBe(false)
  })

  it('klavyeyle alana gelince görünüyor, çıkınca gizleniyor', async () => {
    const { kisi } = ciz()
    screen.getByRole('button', { name: 'Önceki' }).focus()
    await kisi.tab()
    expect(document.activeElement).toBe(menu())
    expect(gorunuyor()).toBe(true)
    await kisi.tab()
    expect(document.activeElement).toBe(deger())
    expect(gorunuyor()).toBe(true)
    await kisi.tab()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Sonraki' }))
    expect(gorunuyor()).toBe(false)
  })

  it('dört seçenek fareyle ve klavyeyle doğru olayı veriyor; alan düzenlemeye açılmıyor', async () => {
    const { onIslem, kisi } = ciz()
    for (const ad of ['Yeniden adlandır', 'Yukarı taşı', 'Aşağı taşı', 'Sil']) {
      await kisi.click(menu())
      await kisi.click(screen.getByRole('menuitem', { name: ad }))
    }
    for (let i = 0; i < 4; i++) await kisi.keyboard(`{Enter}${'{ArrowDown}'.repeat(i)}{Enter}`)
    const hepsi = [['yenidenAdlandir'], ['yukariTasi'], ['asagiTasi'], ['sil']]
    expect(onIslem.mock.calls).toEqual([...hepsi, ...hepsi])
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('soluk seçenek fareyle ve klavyeyle olay vermiyor; ötekiler veriyor', async () => {
    const { onIslem, kisi } = ciz(['yenidenAdlandir', 'sil'])
    await kisi.click(menu())
    await kisi.click(screen.getByRole('menuitem', { name: 'Sil' }))
    await kisi.keyboard('{Home}{Enter}')
    expect(onIslem).not.toHaveBeenCalled()
    expect(screen.getAllByRole('menuitem').map((s) => s.getAttribute('aria-disabled'))).toEqual(['true', 'false', 'false', 'true'])
    await kisi.keyboard('{ArrowDown}{Enter}')
    expect(onIslem.mock.calls).toEqual([['yukariTasi']])
  })

  it('bölüm başlığındaki menüde de soluk seçenek olay vermiyor', async () => {
    const kisi = userEvent.setup()
    const onIslem = vi.fn()
    render(<BolumBasligi ad="Genel" eklenen="alan" onIslem={onIslem} kapaliIslemler={['sil']} />)
    await kisi.click(screen.getByRole('button', { name: 'Genel: bölüm işlemleri' }))
    await kisi.keyboard('{End}{Enter}')
    expect(onIslem).not.toHaveBeenCalled()
    await kisi.keyboard('{Home}{Enter}')
    expect(onIslem.mock.calls).toEqual([['yenidenAdlandir']])
  })

  it('düzenleme sürerken menüye basınca yazılan değer kaybolmuyor', async () => {
    const { onDegis, kisi } = ciz()
    await kisi.click(deger())
    await kisi.keyboard('0')
    await kisi.click(menu())
    expect(onDegis.mock.calls).toEqual([['10 mg0']])
    expect(screen.getByRole('menu')).toBeTruthy()
  })

  it('menü verilmeyen alan değişmiyor', () => {
    const { container } = render(<Alan tur="kisaMetin" ad="Doz" deger="10 mg" />)
    expect(container.querySelector('[data-menu]')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
  })
})

describe('alan menüsünde ek seçenek (F2-11n)', () => {
  const HEPSI = ['Yeniden adlandır', 'Yukarı taşı', 'Aşağı taşı', 'Sil']
  const yazilar = () => screen.getAllByRole('menuitem').map((s) => s.textContent)
  const cizEk = (ad?: string) => {
    const onIslem = vi.fn()
    const onSec = vi.fn()
    render(<Alan tur="kisaMetin" ad="Doz" deger="10 mg" onDegis={() => {}} onIslem={onIslem} kapaliIslemler={['yukariTasi']} ekIslem={ad === undefined ? undefined : { ad, onSec }} />)
    return { onIslem, onSec, kisi: userEvent.setup() }
  }

  it('verilince programın yazısıyla görünüyor; fareyle ve klavyeyle yalnızca kendi olayını veriyor', async () => {
    for (const ad of ['Seçenekleri düzenle', 'Birimleri düzenle']) {
      const { onIslem, onSec, kisi } = cizEk(ad)
      await kisi.click(menu())
      expect(yazilar()).toEqual([HEPSI[0], ad, ...HEPSI.slice(1)])
      await kisi.click(screen.getByRole('menuitem', { name: ad }))
      expect(screen.queryByRole('menu')).toBeNull()
      expect(document.activeElement).toBe(menu())
      await kisi.keyboard('{Enter}{ArrowDown}{Enter}')
      expect(onSec).toHaveBeenCalledTimes(2)
      expect(onIslem).not.toHaveBeenCalled()
      cleanup()
    }
  })

  it('ek seçenek varken öteki dördü kendi olayını veriyor; soluk olan soluk kalıyor', async () => {
    const { onIslem, onSec, kisi } = cizEk('Seçenekleri düzenle')
    await kisi.click(menu())
    expect(screen.getAllByRole('menuitem').map((s) => s.getAttribute('aria-disabled'))).toEqual(['false', 'false', 'true', 'false', 'false'])
    await kisi.keyboard('{Escape}')
    for (const ad of HEPSI) {
      if (screen.queryByRole('menu') === null) await kisi.click(menu())
      await kisi.click(screen.getByRole('menuitem', { name: ad }))
    }
    expect(onIslem.mock.calls).toEqual([['yenidenAdlandir'], ['asagiTasi'], ['sil']])
    expect(onSec).not.toHaveBeenCalled()
  })

  it('verilmeyince menü bugünkü dört seçenek', async () => {
    const { kisi } = cizEk()
    await kisi.click(menu())
    expect(yazilar()).toEqual(HEPSI)
  })
})
