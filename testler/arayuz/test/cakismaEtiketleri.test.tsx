// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CakismaPenceresi, zamanYaz, type CakismaPenceresiOzellikleri } from '../../../ortak/arayuz'

// Yerel saatle oluşturulan zaman: test hangi saat diliminde çalışırsa çalışsın aynı yazılır.
const ZAMAN_1 = new Date(2026, 11, 22, 9, 5).toISOString()
const ZAMAN_2 = new Date(2026, 11, 22, 10, 40).toISOString()

function ciz(ek: Partial<CakismaPenceresiOzellikleri> = {}) {
  const onSec = vi.fn()
  render(<CakismaPenceresi alan="Hedef bitiş" sizinDegeriniz="15.03.2027" digerDeger="30.04.2027" onSec={onSec} onKapat={() => {}} {...ek} />)
  return onSec
}
const secenekler = () => screen.getAllByRole('button').slice(0, 2).map((d) => [...d.children].map((c) => c.textContent))

afterEach(cleanup)

describe('CakismaPenceresi etiketleri (F2-11f)', () => {
  it('verilen etiketler ve kayıt tarihi satırları görünüyor; seçim yine birinci/ikinci değeri veriyor', () => {
    const onSec = ciz({ etiketler: ['Değer 1', 'Değer 2'], kayitZamanlari: [ZAMAN_1, ZAMAN_2] })
    expect(secenekler()).toEqual([
      ['Değer 1', '15.03.2027', 'kaydedildi 22.12.2026 09:05'],
      ['Değer 2', '30.04.2027', 'kaydedildi 22.12.2026 10:40']
    ])
    fireEvent.click(screen.getByRole('button', { name: /^Değer 2/ }))
    fireEvent.click(screen.getByRole('button', { name: /^Değer 1/ }))
    expect(onSec.mock.calls).toEqual([['diger'], ['sizin']])
  })

  it('etiket verilmeyince eski etiketler görünüyor, tarih satırı yok', () => {
    ciz()
    expect(secenekler()).toEqual([
      ['Sizin değeriniz', '15.03.2027'],
      ['Diğer değer', '30.04.2027']
    ])
    expect(screen.queryByText(/kaydedildi/)).toBeNull()
  })

  it('tarih satırı yalnızca verilen değerde görünüyor; "önce/sonra" yazmıyor', () => {
    ciz({ kayitZamanlari: [null, ZAMAN_2] })
    expect(secenekler()).toEqual([
      ['Sizin değeriniz', '15.03.2027'],
      ['Diğer değer', '30.04.2027', 'kaydedildi 22.12.2026 10:40']
    ])
    expect(screen.getByRole('dialog').textContent).not.toMatch(/önce|sonra(?! karar)/i)
  })

  it('sıra bilgisi verildiğinde görünüyor, verilmediğinde görünmüyor', () => {
    ciz({ sira: { no: 2, toplam: 3 } })
    expect(screen.getByText('Alan 2 / 3')).toBeTruthy()
    cleanup()
    ciz()
    expect(screen.queryByText(/^Alan \d/)).toBeNull()
  })

  it('kayıt zamanı GG.AA.YYYY SS:DD yazılıyor; okunamayan zaman olduğu gibi kalıyor', () => {
    expect(zamanYaz(new Date(2027, 0, 3, 7, 0).toISOString())).toBe('03.01.2027 07:00')
    expect(zamanYaz('bozuk')).toBe('bozuk')
  })
})
