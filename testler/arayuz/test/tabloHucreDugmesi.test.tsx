// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MetinGirisi, Tablo } from '../../../ortak/arayuz'

// Tuşlar user-event ile basılır: tarayıcı gibi, tablo tuşu tutmazsa (preventDefault) düğmeyi çalıştırır.
function ciz(ayrintili = true) {
  const onAc = vi.fn()
  const onBag = vi.fn()
  const onDuzenle = vi.fn()
  const onHucreSec = vi.fn()
  render(
    <Tablo
      ad="Satırlar"
      satirlar={['1', '2']}
      satirKimligi={(s) => s}
      sutunlar={[
        { kimlik: 'ad', baslik: 'Ad', hucre: (s) => `Satır ${s}` },
        { kimlik: 'not', baslik: 'Not', hucre: (s) => `Not ${s}`, duzenle: (s, g) => <MetinGirisi {...g} deger={`Not ${s}`} /> },
        {
          kimlik: 'islem',
          baslik: 'İşlem',
          hucre: (s) => (
            <>
              <button type="button" onClick={() => onAc(s)}>{`Aç ${s}`}</button>
              <a
                href="#belge"
                onClick={(o) => {
                  o.preventDefault()
                  onBag(s)
                }}
              >{`Belge ${s}`}</a>
            </>
          ),
          duzenle: (_, g) => <MetinGirisi {...g} deger="" />
        }
      ]}
      onDuzenle={onDuzenle}
      onHucreSec={onHucreSec}
      ayrinti={ayrintili ? (s) => `Ayrıntı ${s}` : undefined}
    />
  )
  return { onAc, onBag, onHucreSec, kisi: userEvent.setup() }
}
const ayrintiAcik = () => screen.queryByRole('group', { name: 'Ayrıntı' }) !== null
const hucre = (metin: string) => screen.getByText(metin).closest('td') as HTMLElement

afterEach(cleanup)

describe('Tablo: hücre içindeki düğme ve bağlantılar klavyeyle (F2-11e)', () => {
  it.each([true, false])('düğme Enter ve Boşluk ile, bağlantı Enter ile çalışıyor; tablo tuşu kullanmıyor (ayrıntılı: %s)', async (ayrintili) => {
    const { onAc, onBag, onHucreSec, kisi } = ciz(ayrintili)
    screen.getByRole('button', { name: 'Aç 1' }).focus()
    await kisi.keyboard('{Enter}')
    expect(onAc.mock.calls).toEqual([['1']])
    await kisi.keyboard(' ')
    expect(onAc).toHaveBeenCalledTimes(2)
    screen.getByRole('link', { name: 'Belge 1' }).focus()
    await kisi.keyboard('{Enter}')
    expect(onBag.mock.calls).toEqual([['1']])

    expect(ayrintiAcik()).toBe(false)
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(onHucreSec).not.toHaveBeenCalled()
  })

  it('odak düğmedeyken harfler ve oklar da tabloya gitmiyor; Esc açık ayrıntıyı yine kapatıyor', async () => {
    const { onHucreSec, kisi } = ciz()
    await kisi.click(hucre('Satır 1'))
    expect(ayrintiAcik()).toBe(true)
    onHucreSec.mockClear()
    const dugme = screen.getByRole('button', { name: 'Aç 1' })
    dugme.focus()
    await kisi.keyboard('x{F2}{ArrowDown}')
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(onHucreSec).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(dugme)
    await kisi.keyboard('{Escape}')
    expect(ayrintiAcik()).toBe(false)
  })

  it('düğme olmayan hücrelerde Enter eskisi gibi: salt okunurda ayrıntı, düzenlenebilirde düzenleme', async () => {
    const { kisi } = ciz()
    await kisi.click(hucre('Satır 1')) // tıklama ayrıntıyı açar
    await kisi.keyboard('{Enter}')
    expect(ayrintiAcik()).toBe(false)
    await kisi.keyboard('{Enter}')
    expect(ayrintiAcik()).toBe(true)
    await kisi.keyboard('{ArrowRight}{Enter}')
    expect(screen.getByRole('textbox')).toBeTruthy()
  })
})
