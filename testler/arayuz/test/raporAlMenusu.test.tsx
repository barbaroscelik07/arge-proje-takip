// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IslemMenusu, RaporAlMenusu, SecimSatiri, Tablo } from '../../../ortak/arayuz'

afterEach(cleanup)
const dugme = (name = 'Rapor al') => screen.getByRole<HTMLButtonElement>('button', { name })
const satirlar = () => screen.getAllByRole('menuitem').map((s) => [...s.childNodes].map((c) => c.textContent).filter(Boolean))
const odakta = () => document.activeElement?.textContent
const UC_RAPOR = [['Proje Raporu', 'Excel'], ['Milestone Raporu', 'Excel'], ['Durum Raporu', 'PDF']]

describe('"Rapor al" düğmesi (F4-11a)', () => {
  it('basılınca üç rapor, sağlarında biçimi; seçilen bildirilip menü kapanıyor, odak düğmede', async () => {
    const onRapor = vi.fn()
    render(<RaporAlMenusu onRapor={onRapor} />)
    expect([dugme().getAttribute('aria-haspopup'), dugme().getAttribute('aria-expanded'), screen.queryByRole('menu')]).toEqual(['menu', 'false', null])
    for (const ad of ['Proje Raporu Excel', 'Milestone Raporu Excel', 'Durum Raporu PDF']) {
      await userEvent.click(dugme())
      expect(satirlar()).toEqual(UC_RAPOR)
      await userEvent.click(screen.getByRole('menuitem', { name: new RegExp(ad.replace(' Excel', '').replace(' PDF', '')) }))
      expect([screen.queryByRole('menu'), document.activeElement]).toEqual([null, dugme()])
    }
    expect(onRapor.mock.calls).toEqual([['proje'], ['milestone'], ['durum']])
  })

  it('klavye öteki menülerle aynı: aşağı ok açıyor, oklar, Home ve End geziyor, Esc kapatıp düğmeye dönüyor', async () => {
    const onRapor = vi.fn()
    render(<RaporAlMenusu onRapor={onRapor} />)
    dugme().focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(odakta()).toBe('Proje RaporuExcel')
    await userEvent.keyboard('{ArrowUp}')
    expect(odakta()).toBe('Durum RaporuPDF')
    await userEvent.keyboard('{Home}{ArrowDown}')
    expect(odakta()).toBe('Milestone RaporuExcel')
    await userEvent.keyboard('{Escape}')
    expect([screen.queryByRole('menu'), document.activeElement, onRapor.mock.calls]).toEqual([null, dugme(), []])
    await userEvent.keyboard('{Enter}{End}{Enter}')
    expect(onRapor.mock.calls).toEqual([['durum']])
  })

  it('dışarı tıklamak kapatıyor', async () => {
    render(<RaporAlMenusu onRapor={() => {}} />)
    await userEvent.click(dugme())
    await userEvent.click(document.body)
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('rapor hazırlanırken düğme soluk ve basılamıyor', async () => {
    render(<RaporAlMenusu hazirlaniyor onRapor={() => {}} />)
    expect([dugme().disabled, dugme().style.color]).toEqual([true, 'rgb(148, 163, 184)'])
    await userEvent.click(dugme())
    expect(screen.queryByRole('menu')).toBeNull()
  })
})

describe('"⋯" menüsündeki "Rapor al" (F4-11a)', () => {
  const ciz = (kapali: 'raporAl'[] = []) => {
    const [onSec, onRapor] = [vi.fn(), vi.fn()]
    render(<IslemMenusu ad="Proje işlemleri" islemler={['raporAl', 'copeTasi']} kapali={kapali} onSec={onSec} onRapor={onRapor} />)
    return { onSec, onRapor }
  }

  it('seçilince aynı menüde üç rapor görünüyor; seçilen rapor onRapor ile bildiriliyor', async () => {
    const { onSec, onRapor } = ciz()
    await userEvent.click(dugme('Proje işlemleri'))
    expect(satirlar().flat()).toEqual(['Rapor al', 'Çöp kutusuna taşı'])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Rapor al' }))
    expect([satirlar(), screen.getByRole('menu').getAttribute('aria-label'), odakta()]).toEqual([UC_RAPOR, 'Rapor al', 'Proje RaporuExcel'])
    await userEvent.click(screen.getByRole('menuitem', { name: /Milestone/ }))
    expect([onRapor.mock.calls, onSec.mock.calls, screen.queryByRole('menu')]).toEqual([[['milestone']], [], null])
    await userEvent.click(dugme('Proje işlemleri')) // yeniden açılınca baştan
    await userEvent.click(screen.getByRole('menuitem', { name: 'Çöp kutusuna taşı' }))
    expect(onSec.mock.calls).toEqual([['copeTasi']])
  })

  it('klavye: sağ ok ya da Enter alt satırları açıyor, sol ok ve Esc geri dönüyor, ikinci Esc kapatıyor', async () => {
    const { onRapor } = ciz()
    dugme('Proje işlemleri').focus()
    await userEvent.keyboard('{Enter}{ArrowRight}')
    expect(odakta()).toBe('Proje RaporuExcel')
    await userEvent.keyboard('{ArrowLeft}')
    expect([odakta(), satirlar().length]).toEqual(['Rapor al', 2])
    await userEvent.keyboard('{Enter}{ArrowDown}{Escape}')
    expect(odakta()).toBe('Rapor al')
    await userEvent.keyboard('{Escape}')
    expect([screen.queryByRole('menu'), document.activeElement]).toEqual([null, dugme('Proje işlemleri')])
    await userEvent.keyboard('{Enter}{Enter}{End}{Enter}')
    expect(onRapor.mock.calls).toEqual([['durum']])
  })

  it('hazırlanırken satır soluk: ne tıklama ne sağ ok açıyor', async () => {
    ciz(['raporAl'])
    await userEvent.click(dugme('Proje işlemleri'))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Rapor al' }))
    await userEvent.keyboard('{ArrowRight}')
    expect(satirlar().flat()).toEqual(['Rapor al', 'Çöp kutusuna taşı'])
  })

  it('tablo satırının menüsünde satırın kimliğiyle bildiriliyor', async () => {
    const onRapor = vi.fn()
    render(
      <Tablo
        ad="Projeler"
        satirlar={['a', 'b']}
        satirKimligi={(s) => s}
        sutunlar={[{ kimlik: 'ad', baslik: 'Proje', hucre: (s) => `Ürün ${s}` }]}
        satirMenusu={{ islemler: ['raporAl'], onSec: () => {}, onRapor }}
      />
    )
    await userEvent.click(dugme('2. satır: işlemler'))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Rapor al' }))
    await userEvent.click(screen.getByRole('menuitem', { name: /Durum/ }))
    expect(onRapor.mock.calls).toEqual([['b', 'durum']])
  })
})

describe('Seçim satırında "Rapor al" (F4-11b)', () => {
  const dugmeler = () => screen.getAllByRole('button').map((d) => d.textContent)

  it('menü düğmelerin solunda; seçilen rapor bildiriliyor', async () => {
    const onRapor = vi.fn()
    render(<SecimSatiri ad="Seçilen projeler" metin="2 proje seçili" menu={<RaporAlMenusu onRapor={onRapor} />} eylemler={[{ ad: 'Çöp kutusuna taşı', onSec: () => {} }]} />)
    expect(dugmeler()).toEqual(['Rapor al', 'Çöp kutusuna taşı'])
    await userEvent.click(dugme())
    await userEvent.click(screen.getByRole('menuitem', { name: /Durum/ }))
    expect(onRapor.mock.calls).toEqual([['durum']])
  })

  it('düğme olmadan da görünüyor; verilmezse satır eskisi gibi', () => {
    const { rerender } = render(<SecimSatiri ad="Seçilen projeler" metin="2 proje seçili" menu={<RaporAlMenusu onRapor={() => {}} />} />)
    expect(dugmeler()).toEqual(['Rapor al'])
    rerender(<SecimSatiri ad="Seçilen projeler" metin="2 proje seçili" />)
    expect([screen.queryAllByRole('button'), screen.getByRole('region').children.length]).toEqual([[], 1])
  })
})
