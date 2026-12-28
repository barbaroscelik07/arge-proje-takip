// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EtkinMaddeKarti, MetinEkleme } from '../../../ortak/arayuz'

afterEach(cleanup)
const ALANLAR = [{ kimlik: 'siparis', ad: 'Etkin madde siparişi' }, { kimlik: 'patent', ad: 'Patent' }]
const dugmeler = () => screen.queryAllByRole('button').map((d) => d.textContent)

describe('MetinEkleme (F4-23)', () => {
  it('boş alanlar yalnızca düğme; basınca kutu yazmaya açılıyor', async () => {
    render(<MetinEkleme cerceveli alanlar={ALANLAR} onEkle={() => {}} />)
    expect([dugmeler(), screen.queryByRole('textbox')]).toEqual([['+ Etkin madde siparişi', '+ Patent'], null])
    await userEvent.click(screen.getByRole('button', { name: '+ Patent' }))
    expect([dugmeler(), document.activeElement]).toEqual([['+ Etkin madde siparişi'], screen.getByRole('textbox', { name: 'Patent' })])
  })

  it('boş bırakılınca ve Esc ile yeniden düğmeye dönüyor, bir şey bildirilmiyor; klavyede odak düğmede', async () => {
    const onEkle = vi.fn()
    render(<MetinEkleme alanlar={ALANLAR} onEkle={onEkle} />)
    await userEvent.click(screen.getByRole('button', { name: '+ Patent' }))
    await userEvent.keyboard('yazı{Escape}')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '+ Patent' }))
    await userEvent.keyboard('{Enter}  ')
    await userEvent.click(document.body)
    await waitFor(() => expect(dugmeler()).toHaveLength(2))
    expect(onEkle).not.toHaveBeenCalled()
  })

  it('yazılan metin bildiriliyor ve kaydı bitene kadar yerinde görünüyor; arada başka kutu açılabiliyor', async () => {
    let bitir = () => {}
    const onEkle = vi.fn(() => new Promise<void>((r) => (bitir = r)))
    const { rerender } = render(<MetinEkleme alanlar={ALANLAR} onEkle={onEkle} />)
    await userEvent.click(screen.getByRole('button', { name: '+ Patent' }))
    await userEvent.keyboard('2031 yılına kadar')
    await userEvent.click(screen.getByRole('button', { name: '+ Etkin madde siparişi' }))
    expect(onEkle.mock.calls).toEqual([['patent', '2031 yılına kadar']])
    expect([screen.getByText('2031 yılına kadar').tagName, screen.getByRole('textbox').getAttribute('aria-label')]).toEqual(['SPAN', 'Etkin madde siparişi'])
    rerender(<MetinEkleme alanlar={[ALANLAR[0]]} onEkle={onEkle} />)
    await act(async () => bitir())
    expect(screen.queryByText('2031 yılına kadar')).toBeNull()
  })

  it('boş alan yoksa hiçbir şey yok', () => {
    const { container } = render(<MetinEkleme alanlar={[]} onEkle={() => {}} />)
    expect(container.innerHTML).toBe('')
  })
})

describe('EtkinMaddeKarti (F4-23)', () => {
  it('etikette "API" yazıyor', () => {
    render(<EtkinMaddeKarti ad="Madde A">alanlar</EtkinMaddeKarti>)
    expect(screen.getByRole('region', { name: 'Madde A' }).textContent).toBe('APIMadde Aalanlar')
  })
})
