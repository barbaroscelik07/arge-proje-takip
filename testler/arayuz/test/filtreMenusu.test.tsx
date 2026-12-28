// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FiltreCubugu, FiltreMenusu, type FiltreSecenegi } from '../../../ortak/arayuz'

afterEach(cleanup)
const TURLER: FiltreSecenegi[] = [['Jenerik', 14], ['Lansman', 4], ['Pasif', 0], ['Türü yok', 1]].map(([ad, sayi]) => ({ kimlik: ad as string, ad: ad as string, sayi: sayi as number }))

function Deneme({ secenekler = TURLER, ilk = [], onDegis }: { secenekler?: FiltreSecenegi[]; ilk?: string[]; onDegis?: (s: string[]) => void }) {
  const [secili, setSecili] = useState<string[]>(ilk)
  return (
    <FiltreCubugu sayi="14 proje" onTemizle={secili.length > 0 ? () => setSecili([]) : undefined} sag={<button>Çöp kutusu (2)</button>}>
      <FiltreMenusu
        ad="Tür"
        secenekler={secenekler}
        secili={secili}
        onDegis={(s) => {
          setSecili(s)
          onDegis?.(s)
        }}
      />
    </FiltreCubugu>
  )
}
const dugme = () => screen.getByRole('button', { name: /^Tür/ })
const satirlar = () => screen.queryAllByRole('option').map((s) => `${s.getAttribute('aria-selected') === 'true' ? '✓' : ''}${s.textContent}`)

describe('FiltreMenusu ve FiltreCubugu (F4-20)', () => {
  it('birden çok seçiliyor, her seçim hemen bildiriliyor; menü açık kalıyor, düğme seçimi yazıyor', async () => {
    const onDegis = vi.fn()
    render(<Deneme onDegis={onDegis} />)
    expect(dugme().textContent).toBe('Tür')
    await userEvent.click(dugme())
    expect(satirlar()).toEqual(['Jenerik14', 'Lansman4', 'Pasif0', 'Türü yok1'])
    await userEvent.click(screen.getByRole('option', { name: /Lansman/ }))
    expect(dugme().textContent).toBe('Tür: Lansman')
    await userEvent.click(screen.getByRole('option', { name: /Jenerik/ }))
    expect([dugme().textContent, onDegis.mock.calls]).toEqual(['Tür: 2 seçili', [[['Lansman']], [['Jenerik', 'Lansman']]]])
    expect(satirlar().slice(0, 2)).toEqual(['✓Jenerik14', '✓Lansman4'])
    await userEvent.click(screen.getByRole('option', { name: /Lansman/ }))
    expect(dugme().textContent).toBe('Tür: Jenerik')
  })

  it('klavye: ok açıyor, geziyor; Boşluk ve Enter işaretliyor; Esc kapatıp düğmeye dönüyor', async () => {
    const onDegis = vi.fn()
    render(<Deneme onDegis={onDegis} />)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowDown}{ArrowDown} {End}{Enter}{Home}{ArrowUp} ')
    expect(onDegis.mock.calls.map((c) => c[0])).toEqual([['Lansman'], ['Lansman', 'Türü yok'], ['Jenerik', 'Lansman', 'Türü yok']])
    await userEvent.keyboard('{Escape}')
    expect([satirlar(), document.activeElement]).toEqual([[], dugme()])
  })

  it('dışarı tıklayınca ve düğmeye yeniden basınca kapanıyor', async () => {
    render(<Deneme />)
    await userEvent.click(dugme())
    await userEvent.click(screen.getByRole('button', { name: 'Çöp kutusu (2)' }))
    expect(satirlar()).toEqual([])
    await userEvent.click(dugme())
    await userEvent.click(dugme())
    expect(satirlar()).toEqual([])
  })

  it('10 seçenekte arama yok, 11 seçenekte var: Türkçe harf farkı sayılmıyor, bulunan Enter ile işaretleniyor', async () => {
    const kisiler = Array.from({ length: 11 }, (_, i) => ({ kimlik: `k${i}`, ad: i === 7 ? 'Ç. Işık' : `Kişi ${i}`, sayi: 1 }))
    const { unmount } = render(<Deneme secenekler={kisiler.slice(0, 10)} />)
    await userEvent.click(dugme())
    expect(screen.queryByRole('combobox')).toBeNull()
    unmount()
    const onDegis = vi.fn()
    render(<Deneme secenekler={kisiler} onDegis={onDegis} />)
    await userEvent.click(dugme())
    expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Tür ara' }))
    await userEvent.keyboard('isik')
    expect(satirlar()).toEqual(['Ç. Işık1'])
    await userEvent.keyboard('{Enter}')
    expect(onDegis).toHaveBeenCalledWith(['k7'])
    await userEvent.keyboard('zz')
    expect(screen.getByText('Aramaya uyan seçenek yok.')).toBeTruthy()
  })

  it('"Temizle" yalnızca seçim varken var; basınca kalkıyor, odak kaybolmuyor', async () => {
    render(<Deneme ilk={['Jenerik', 'Lansman']} />)
    expect(screen.getByRole('status').textContent).toBe('14 proje')
    await userEvent.click(screen.getByRole('button', { name: 'Temizle' }))
    expect([dugme().textContent, screen.queryByRole('button', { name: 'Temizle' }), document.activeElement]).toEqual(['Tür', null, dugme()])
  })

  it('artık listede olmayan seçim düğmede sayılıyor ve başka seçimle silinmiyor', async () => {
    const onDegis = vi.fn()
    render(<Deneme ilk={['Eski tür']} onDegis={onDegis} />)
    expect(dugme().textContent).toBe('Tür: 1 seçili')
    await userEvent.click(dugme())
    await userEvent.click(screen.getByRole('option', { name: /Jenerik/ }))
    expect(onDegis).toHaveBeenCalledWith(['Eski tür', 'Jenerik'])
  })
})
