// @vitest-environment jsdom
import { cleanup, createEvent, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AsamaBasligi, DosyaBirakmaKutusu, RENKLER } from '../../../ortak/arayuz'

afterEach(cleanup)
const rgb = (renk: string) => `rgb(${[1, 3, 5].map((i) => parseInt(renk.slice(i, i + 2), 16)).join(', ')})`

describe('AsamaBasligi (F3-14)', () => {
  it('biten, bulunulan ve sıradaki aşama ayrı görünüyor', () => {
    render(<AsamaBasligi ad="Aktarım aşamaları" asamalar={['Dosyalar', 'Önizleme', 'Aktarım']} secili={1} />)
    const asamalar = screen.getAllByRole('listitem')
    expect(asamalar.map((a) => a.textContent)).toEqual(['1Dosyalar', '2Önizleme', '3Aktarım'])
    expect(asamalar.map((a) => a.getAttribute('aria-current'))).toEqual([null, 'step', null])
    const daireler = ['1', '2', '3'].map((n) => screen.getByText(n).style.background)
    expect(daireler).toEqual([RENKLER.vurguZemini, RENKLER.grafit, RENKLER.cubukZemin].map(rgb))
  })
})

describe('DosyaBirakmaKutusu (F3-14)', () => {
  const kur = (ek: Partial<Parameters<typeof DosyaBirakmaKutusu>[0]> = {}) => {
    const [onBirak, onDosyaSec, onKlasorSec] = [vi.fn(), vi.fn(), vi.fn()]
    render(<DosyaBirakmaKutusu ad="Timeline dosyaları" aciklama="Süreç takibi olan dosyalar" dosyaSayisi={0} {...{ onBirak, onDosyaSec, onKlasorSec }} {...ek} />)
    return { onBirak, onDosyaSec, onKlasorSec, kutu: screen.getByRole('region', { name: 'Timeline dosyaları' }) }
  }
  const DOSYALAR = [new File([''], 'a.xlsx'), new File([''], 'b.xlsx')]
  // Olay kabul edildi mi? Edilmezse tarayıcı dosyayı kendisi açmaya çalışır.
  const olay = (tur: 'dragEnter' | 'dragOver' | 'drop', kutu: HTMLElement, types = ['Files'], files = DOSYALAR) => {
    const o = createEvent[tur](kutu, { dataTransfer: { types, files, dropEffect: '' } })
    fireEvent(kutu, o)
    return o.defaultPrevented
  }

  // jsdom sürükleme olayında relatedTarget taşımaz; elle eklenir.
  const ayril = (kutu: HTMLElement, relatedTarget: Element) => {
    const o = createEvent.dragLeave(kutu)
    Object.defineProperty(o, 'relatedTarget', { value: relatedTarget })
    fireEvent(kutu, o)
  }

  it('sürüklenirken çerçeve camgöbeği; bırakılan dosyalar veriliyor', () => {
    const { onBirak, kutu } = kur()
    const gorunus = () => [kutu.style.borderColor, kutu.style.background, screen.queryByText(/^Bırakın, eklensin/) !== null]
    const once = gorunus()
    expect(once[2]).toBe(false)
    expect(olay('dragEnter', kutu) && olay('dragOver', kutu)).toBe(true)
    expect(gorunus()).toEqual([rgb(RENKLER.camgobegi), rgb(RENKLER.seciliZemin), true])
    ayril(kutu, screen.getByText('Dosya seç')) // kutunun içindeki öğeye geçiş
    expect(gorunus()[2]).toBe(true)
    ayril(kutu, document.body)
    expect(gorunus()).toEqual(once)
    olay('dragOver', kutu)
    expect(olay('drop', kutu)).toBe(true)
    expect(onBirak.mock.calls).toEqual([[DOSYALAR]])
    expect(gorunus()).toEqual(once)
  })

  it('dosya olmayan sürükleme (seçili yazı) kabul edilmiyor', () => {
    const { onBirak, kutu } = kur()
    expect([olay('dragOver', kutu, ['text/plain'], []), olay('drop', kutu, ['text/plain'], [])]).toEqual([false, false])
    expect(screen.queryByText(/^Bırakın/)).toBeNull()
    expect(onBirak).not.toHaveBeenCalled()
  })

  it('"Dosya seç" ve "Klasör seç" kendi olayını veriyor; sayı satırı yalnızca dosya varken', async () => {
    const { onDosyaSec, onKlasorSec } = kur()
    expect(screen.getByRole('status').textContent).toBe('')
    await userEvent.click(screen.getByRole('button', { name: 'Dosya seç' }))
    await userEvent.click(screen.getByRole('button', { name: 'Klasör seç' }))
    expect([onDosyaSec.mock.calls.length, onKlasorSec.mock.calls.length]).toEqual([1, 1])
    cleanup()
    kur({ dosyaSayisi: 5 })
    expect(screen.getByRole('status').textContent).toBe('5 dosya eklendi')
  })

  it('dosyalar okunurken düğmeler kapalı, bırakılan dosya alınmıyor ama tarayıcıya da kalmıyor', () => {
    const { onBirak, kutu } = kur({ okunuyor: true, dosyaSayisi: 5 })
    expect(screen.getByRole('status').textContent).toBe('Dosyalar okunuyor…')
    expect(screen.getAllByRole('button').map((d) => (d as HTMLButtonElement).disabled)).toEqual([true, true])
    expect(olay('dragOver', kutu) && olay('drop', kutu)).toBe(true)
    expect(screen.queryByText(/^Bırakın/)).toBeNull()
    expect(onBirak).not.toHaveBeenCalled()
  })
})
