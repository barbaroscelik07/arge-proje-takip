// @vitest-environment jsdom
import { cleanup, createEvent, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Alan, TasinabilirListe } from '../../../ortak/arayuz'

afterEach(cleanup)
const OGELER = ['a', 'b', 'c', 'd', 'e']

// jsdom yerleşim yapmaz; öğelerin yerleri burada verilir. Liste: 100×20'lik öğeler alt alta, aralarında 4 px. Izgara:
// 100×40'lık öğeler satırda üçer, aralarında 20 px.
type Yer = [sol: number, ust: number, gen: number, boy: number]
const LISTE = OGELER.map((_, i): Yer => [0, i * 24, 100, 20])
const IZGARA = OGELER.map((_, i): Yer => [(i % 3) * 120, Math.floor(i / 3) * 60, 100, 40])

function ciz(yerler: Yer[], ogeler = OGELER) {
  const onTasi = vi.fn()
  const { container } = render(
    <TasinabilirListe ogeler={ogeler} kimlik={(o) => o} onTasi={onTasi}>
      {(o, tutamac) => (
        <>
          {tutamac} Öğe {o}
        </>
      )}
    </TasinabilirListe>
  )
  const kap = container.firstElementChild as HTMLElement
  ;[...kap.children].forEach((o, i) => {
    const [left, top, width, height] = yerler[i]
    o.getBoundingClientRect = () => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => null })
  })
  return { kap, onTasi, tutamaclar: [...kap.querySelectorAll('[data-tutamac]')] }
}
// jsdom'un sürükleme olaylarında fare yeri yoktur; elle eklenir. Dönen değer: olay kabul edildi mi?
function olay(tur: 'dragOver' | 'drop', kap: HTMLElement, x: number, y: number): boolean {
  const o = createEvent[tur](kap)
  Object.defineProperties(o, { clientX: { value: x }, clientY: { value: y } })
  fireEvent(kap, o)
  return o.defaultPrevented
}
const basla = (tutamac: Element) => fireEvent.dragStart(tutamac, { dataTransfer: { setData: () => {} } })
function surukle({ kap, tutamaclar }: ReturnType<typeof ciz>, oge: number, x: number, y: number) {
  basla(tutamaclar[oge])
  olay('dragOver', kap, x, y)
  olay('drop', kap, x, y)
  fireEvent.dragEnd(tutamaclar[oge])
}

describe('TasinabilirListe (F2-11o)', () => {
  it('alt alta listede bırakılan yer doğru kimlik ve sırayı veriyor', () => {
    const l = ciz(LISTE)
    surukle(l, 0, 50, 24 * 2 + 15) // a, c'nin altına
    surukle(l, 4, 50, 5) // e en üste
    surukle(l, 0, 50, 24 * 2 + 5) // a, c'nin üstüne
    surukle(l, 1, 50, 900) // b listenin altındaki boşluğa: en sona
    expect(l.onTasi.mock.calls).toEqual([['a', 2], ['e', 0], ['a', 1], ['b', 4]])
  })

  it('ızgarada soldan sağa ve satırdan satıra taşınıyor; boş yere bırakınca en yakın öğenin yanına', () => {
    const l = ciz(IZGARA)
    surukle(l, 0, 200, 20) // a, b'nin sağına
    surukle(l, 4, 10, 20) // e, a'nın soluna
    surukle(l, 0, 130, 80) // a, ikinci satırdaki e'nin soluna
    surukle(l, 1, 330, 80) // b, ikinci satırın boş yerine: e en yakındır
    expect(l.onTasi.mock.calls).toEqual([['a', 1], ['e', 0], ['a', 3], ['b', 4]])
  })

  it('yeri değişmeyen öğe olay vermiyor', () => {
    const l = ciz(LISTE)
    surukle(l, 1, 50, 24 + 5) // kendi üstüne
    surukle(l, 1, 50, 15) // a'nın altına
    surukle(l, 1, 50, 24 * 2 + 5) // c'nin üstüne
    expect(l.onTasi).not.toHaveBeenCalled()
  })

  it('bırakma çizgisi listede yatay, ızgarada dikey; sürükleme bitince ya da dışarı çıkınca kalkıyor', () => {
    const cizgi = (kap: HTMLElement) => kap.querySelector<HTMLElement>('[data-birakma]')
    const l = ciz(LISTE)
    basla(l.tutamaclar[0])
    expect((l.kap.children[0] as HTMLElement).style.opacity).toBe('0.5')
    expect(olay('dragOver', l.kap, 50, 24 * 2 + 15)).toBe(true)
    expect(cizgi(l.kap)!.parentElement).toBe(l.kap.children[2])
    expect([cizgi(l.kap)!.style.height, cizgi(l.kap)!.style.bottom]).toEqual(['2px', '-2px'])
    fireEvent.dragLeave(l.kap)
    expect(cizgi(l.kap)).toBeNull()
    olay('dragOver', l.kap, 50, 5)
    fireEvent.dragEnd(l.tutamaclar[0])
    expect(cizgi(l.kap)).toBeNull()
    expect((l.kap.children[0] as HTMLElement).style.opacity).toBe('')
    cleanup()
    const g = ciz(IZGARA)
    basla(g.tutamaclar[0])
    olay('dragOver', g.kap, 130, 20)
    expect([cizgi(g.kap)!.style.width, cizgi(g.kap)!.style.left]).toEqual(['2px', '-8px'])
    expect(g.onTasi).not.toHaveBeenCalled()
  })

  it('başka listeden gelen öğe kabul edilmiyor', () => {
    const bir = ciz(LISTE)
    const iki = ciz(LISTE)
    basla(bir.tutamaclar[0])
    expect(olay('dragOver', iki.kap, 50, 30)).toBe(false)
    expect(olay('drop', iki.kap, 50, 30)).toBe(false)
    expect(iki.kap.querySelector('[data-birakma]')).toBeNull()
    expect(bir.onTasi.mock.calls.length + iki.onTasi.mock.calls.length).toBe(0)
  })

  it('onTasi verilmeyince tutamaç yok, öğeler görünüyor', () => {
    const { container } = render(
      <TasinabilirListe ogeler={OGELER} kimlik={(o) => o}>
        {(o, tutamac) => (
          <>
            {tutamac}
            <p>Öğe {o}</p>
          </>
        )}
      </TasinabilirListe>
    )
    expect(container.querySelector('[data-tutamac], [draggable]')).toBeNull()
    expect(screen.getAllByText(/^Öğe/)).toHaveLength(5)
  })
})

describe('Alan tutamacı (F2-11o)', () => {
  const gorunen = (ad: string) => screen.getByText(ad).parentElement!.parentElement!.querySelector('[data-tutamac]')!.parentElement!.style.opacity

  it('yalnızca fare alanın üstündeyken ya da odak içindeyken görünüyor; verilmezse yok', () => {
    render(
      <>
        <TasinabilirListe ogeler={['Doz', 'Form']} kimlik={(a) => a} onTasi={() => {}}>
          {(ad, tutamac) => <Alan tur="kisaMetin" ad={ad} deger="x" onDegis={() => {}} tutamac={tutamac} />}
        </TasinabilirListe>
        <Alan tur="kisaMetin" ad="Tutamaçsız" deger="x" onDegis={() => {}} />
      </>
    )
    expect(document.querySelectorAll('[data-tutamac]')).toHaveLength(2)
    expect([gorunen('Doz'), gorunen('Form')]).toEqual(['0', '0'])
    fireEvent.mouseEnter(screen.getByText('Doz').parentElement!.parentElement!)
    expect([gorunen('Doz'), gorunen('Form')]).toEqual(['1', '0'])
    fireEvent.mouseLeave(screen.getByText('Doz').parentElement!.parentElement!)
    expect(gorunen('Doz')).toBe('0')
    const deger = screen.getByRole('button', { name: 'Form x' })
    fireEvent.focus(deger)
    expect(gorunen('Form')).toBe('1')
    fireEvent.blur(deger)
    expect(gorunen('Form')).toBe('0')
  })
})
