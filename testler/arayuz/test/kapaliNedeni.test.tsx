// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DosyaBaglantiPenceresi, KapaliNedeni, OnayPenceresi } from '../../../ortak/arayuz'

afterEach(cleanup)
const NEDEN = 'Şu an kaydedilemez: proje çöp kutusuna taşındı.'
const pencere = (neden: string | null | undefined, onayKapali: boolean, onOnay = vi.fn()) => {
  const p = (
    <OnayPenceresi baslik="Alan ekle" onayAdi="Ekle" onayKapali={onayKapali} onOnay={onOnay} onVazgec={() => {}}>
      <input aria-label="Ad" />
    </OnayPenceresi>
  )
  return neden === undefined ? p : <KapaliNedeni.Provider value={neden}>{p}</KapaliNedeni.Provider>
}
const durum = () => screen.getByRole('status')
const ekle = () => screen.getByRole('button', { name: 'Ekle' }) as HTMLButtonElement

describe('Pencerede "neden kaydedilemiyor" (F3-49)', () => {
  it('pencere açıkken neden gelince yazıyor, yazılan duruyor; neden kalkınca siliniyor ve düğme açılıyor', async () => {
    const onOnay = vi.fn()
    const { rerender } = render(pencere(null, false, onOnay))
    await userEvent.type(screen.getByRole('textbox'), 'Yarım yazı')
    const oge = durum()
    expect([oge.textContent, ekle().disabled]).toEqual(['', false])
    rerender(pencere(NEDEN, true, onOnay))
    expect([durum() === oge, oge.textContent, ekle().disabled, (screen.getByRole('textbox') as HTMLInputElement).value]).toEqual([true, NEDEN, true, 'Yarım yazı'])
    // Düğmelerin üstünde
    expect(oge.compareDocumentPosition(ekle()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    rerender(pencere(null, false, onOnay))
    expect([oge.textContent, ekle().disabled]).toEqual(['', false])
    await userEvent.click(ekle())
    expect(onOnay).toHaveBeenCalledOnce()
  })

  it('düğme açıkken neden, neden verilmemişken de kapalı düğme için bir şey yazmıyor', () => {
    const { rerender } = render(pencere(NEDEN, false))
    expect(durum().childElementCount).toBe(0)
    rerender(pencere(undefined, true))
    expect(durum().childElementCount).toBe(0)
  })

  it('OnayPenceresi kullanan ortak pencerelerde de görünüyor', () => {
    render(
      <KapaliNedeni.Provider value={NEDEN}>
        <DosyaBaglantiPenceresi baslik="Belge" kapali dosya={null} dokumanlar={[]} onDosyaSec={() => {}} onOnay={() => {}} onVazgec={() => {}} />
      </KapaliNedeni.Provider>
    )
    expect(durum().textContent).toBe(NEDEN)
  })
})
