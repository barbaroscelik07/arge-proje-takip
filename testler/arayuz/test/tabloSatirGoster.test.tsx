// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MetinGirisi, Tablo, type TabloOzellikleri } from '../../../ortak/arayuz'

// jsdom'da yerleşim ve kaydırma yoktur: satırın ekrandaki yeri burada verilir, kaydırma isteği sayılır.
let ust = 0
const kaydirilan: (string | null)[] = []
beforeEach(() => {
  kaydirilan.length = 0
  ust = 5000 // ekranın altında
  Element.prototype.scrollIntoView = function (this: Element) {
    kaydirilan.push(this.textContent)
  }
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => ({ top: ust, bottom: ust + 40, left: 0, right: 100, width: 100, height: 40, x: 0, y: ust, toJSON: () => null }))
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  delete (Element.prototype as Partial<Element>).scrollIntoView
})

const onSatirSec = vi.fn()
const tablo = (ek: Partial<TabloOzellikleri<string>> = {}) => (
  <Tablo
    ad="Tedarik"
    satirlar={['a', 'b', 'c']}
    satirKimligi={(s) => s}
    sutunlar={[{ kimlik: 'ad', baslik: 'Madde', hucre: (s) => `Madde ${s}`, duzenle: (s, g) => <MetinGirisi {...g} deger={s} /> }]}
    onDuzenle={() => {}}
    onSatirSec={onSatirSec}
    ayrinti={() => 'Ayrıntı metni'}
    {...ek}
  />
)

describe('Tablo: satırı görünür hale getirme (F2-11r)', () => {
  beforeEach(() => onSatirSec.mockClear())

  it('verilen satır bir kez kaydırılıp seçiliyor; düzenleme ve ayrıntı açılmıyor', () => {
    const { rerender } = render(tablo())
    rerender(tablo({ gosterilecekSatir: 'b' }))
    expect(kaydirilan).toEqual(['Madde b'])
    expect(onSatirSec.mock.calls).toEqual([[['b']]])
    expect(document.activeElement?.textContent).toBe('Madde b')
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByText('Ayrıntı metni')).toBeNull()
    // Arkadan yenilenen tablo ekranı yeniden oynatmıyor.
    rerender(tablo({ gosterilecekSatir: 'b', satirlar: ['c', 'b', 'a'] }))
    expect(kaydirilan).toHaveLength(1)
    // Arada boşaltılınca aynı satır yeniden gösterilebiliyor.
    rerender(tablo())
    rerender(tablo({ gosterilecekSatir: 'b' }))
    expect(kaydirilan).toHaveLength(2)
  })

  it('tablo açılırken verilmiş satır hemen, sonradan gelen satır tabloya gelince gösteriliyor', () => {
    const { unmount } = render(tablo({ gosterilecekSatir: 'c' }))
    expect(kaydirilan).toEqual(['Madde c'])
    unmount()
    const { rerender } = render(tablo({ gosterilecekSatir: 'yeni' }))
    expect(kaydirilan).toHaveLength(1)
    rerender(tablo({ gosterilecekSatir: 'yeni', satirlar: ['a', 'yeni'] }))
    expect(kaydirilan).toEqual(['Madde c', 'Madde yeni'])
  })

  it('satır ekrandaysa yalnızca seçiliyor, ekran oynamıyor', () => {
    ust = 100
    render(tablo({ gosterilecekSatir: 'b' }))
    expect(kaydirilan).toEqual([])
    expect(onSatirSec.mock.calls).toEqual([[['b']]])
  })

  it('verilmezse hiçbir satır seçilmiyor ve kaydırılmıyor', () => {
    render(tablo())
    expect(kaydirilan).toEqual([])
    expect(onSatirSec).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(document.body)
  })
})
