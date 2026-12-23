// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Alan } from '../../../ortak/arayuz'

// Listeyi klavyeyle açar.
async function ac() {
  const kisi = userEvent.setup()
  const onDegis = vi.fn()
  render(<Alan tur="liste" serbest ad="Sorumlu" deger="Demir" secenekler={['Akın', 'Demir', 'Kaya']} onDegis={onDegis} />)
  await kisi.tab()
  await kisi.keyboard('{Enter}')
  return { kisi, onDegis }
}
const secenek = (name: string) => screen.getByRole('option', { name })
const vurgulu = () => screen.queryByRole('option', { selected: true })?.textContent

afterEach(cleanup)

describe('açılır liste: duran fare (F2-11k)', () => {
  // Liste duran farenin altında açılınca tarayıcı yalnızca "üzerine geldi" olayı verir, "hareket etti" vermez.
  it('klavyeyle açılan listenin üstünde duran fare vurguyu değiştirmiyor; Enter değeri değiştirmiyor', async () => {
    const { kisi, onDegis } = await ac()
    fireEvent.mouseOver(secenek('Akın'))
    expect(vurgulu()).toBeUndefined()
    await kisi.keyboard('{Enter}')
    expect(onDegis).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Sorumlu Demir' })).toBeTruthy()
  })

  it('oklarla seçerken duran fare araya girmiyor', async () => {
    const { kisi, onDegis } = await ac()
    await kisi.keyboard('{ArrowUp}')
    fireEvent.mouseOver(secenek('Akın'))
    expect(vurgulu()).toBe('Kaya')
    await kisi.keyboard('{Enter}')
    expect(onDegis.mock.calls).toEqual([['Kaya']])
  })

  it('fare hareket edince vurguluyor; Enter vurgulananı veriyor', async () => {
    const { kisi, onDegis } = await ac()
    fireEvent.mouseMove(secenek('Akın'))
    expect(vurgulu()).toBe('Akın')
    await kisi.keyboard('{Enter}')
    expect(onDegis.mock.calls).toEqual([['Akın']])
  })

  it('tıklayınca seçiyor', async () => {
    const { kisi, onDegis } = await ac()
    await kisi.click(secenek('Kaya'))
    expect(onDegis.mock.calls).toEqual([['Kaya']])
  })
})
