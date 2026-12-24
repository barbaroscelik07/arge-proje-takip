// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { YerindeBaslik } from '../../../ortak/arayuz'

afterEach(cleanup)

function kur(ek: { kalem?: boolean; kapali?: boolean } = {}) {
  const onDegis = vi.fn()
  function Ekran() {
    const [ad, setAd] = useState('Madde X 10 mg Tablet')
    return (
      <>
        <h1>
          <YerindeBaslik ad="Ürün adı" deger={ad} zorunlu kalem={ek.kalem ?? true} onDegis={ek.kapali ? undefined : (d) => (onDegis(d), setAd(d))} />
        </h1>
        <p>Dışarısı</p>
      </>
    )
  }
  render(<Ekran />)
  return { onDegis, kisi: userEvent.setup() }
}
const adDugmesi = () => screen.getByRole('button', { name: /^Ürün adı: Madde/ })
const kalem = () => screen.queryByRole('button', { name: 'Ürün adı: düzenle' })
const kutu = () => screen.queryByRole('textbox', { name: 'Ürün adı' }) as HTMLInputElement | null

describe('başlıkta yerinde düzenlenen ad (F2-11t)', () => {
  it('kalem fare üzerinde değilken de görünüyor; ada ya da kaleme basınca kutu açılıyor', async () => {
    const { onDegis, kisi } = kur()
    expect(kalem()!.closest('[style*="opacity"]')).toBeNull()
    for (const dugme of [kalem, adDugmesi]) {
      await kisi.click(dugme()!)
      expect(document.activeElement).toBe(kutu())
      expect(kutu()!.value).toBe('Madde X 10 mg Tablet')
      expect(kalem()).toBeNull()
      await kisi.keyboard('{Escape}')
      expect(kutu()).toBeNull()
    }
    expect(onDegis).not.toHaveBeenCalled()
  })

  it('Enter kaydediyor, odak ada dönüyor; Esc vazgeçiyor; değişmeyen ad kaydedilmiyor', async () => {
    const { onDegis, kisi } = kur()
    await kisi.click(kalem()!)
    await kisi.clear(kutu()!)
    await kisi.keyboard('  Madde Y 20 mg  {Enter}')
    expect(onDegis.mock.calls).toEqual([['Madde Y 20 mg']])
    expect(screen.getByRole('heading').textContent).toBe('Madde Y 20 mg')
    expect(document.activeElement).toBe(adDugmesi())
    await kisi.click(kalem()!)
    await kisi.keyboard('başka{Escape}')
    await kisi.click(kalem()!)
    await kisi.keyboard('{Enter}')
    expect(onDegis).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('heading').textContent).toBe('Madde Y 20 mg')
  })

  it('boş ad kabul edilmiyor: Enter ve dışarı tıklama kutuyu açık bırakıyor', async () => {
    const { onDegis, kisi } = kur()
    await kisi.click(kalem()!)
    await kisi.clear(kutu()!)
    await kisi.keyboard('   {Enter}')
    expect(screen.getByRole('alert').textContent).toBe('Bu alan boş bırakılamaz.')
    await kisi.click(screen.getByText('Dışarısı'))
    expect(kutu()).not.toBeNull()
    expect(onDegis).not.toHaveBeenCalled()
  })

  it('dışarı tıklamak yazılanı kaydediyor', async () => {
    const { onDegis, kisi } = kur()
    await kisi.click(kalem()!)
    await kisi.keyboard(' 2')
    await kisi.click(screen.getByText('Dışarısı'))
    expect(onDegis.mock.calls).toEqual([['Madde X 10 mg Tablet 2']])
    expect(kutu()).toBeNull()
  })

  it('kaydetme verilmezse yalnızca yazı; kalem istenmezse kalem yok', () => {
    kur({ kapali: true })
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Madde X 10 mg Tablet' })).toBeTruthy()
    cleanup()
    kur({ kalem: false })
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })
})
