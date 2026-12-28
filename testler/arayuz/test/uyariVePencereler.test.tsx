// @vitest-environment jsdom
import { cleanup, createEvent, fireEvent, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CakismaPenceresi, OnayPenceresi, UyariSeridi } from '../../../ortak/arayuz'
import { renkSiniflari } from './yardimci/renkSinifi'

afterEach(cleanup)

// Tarayıcı, açık bir <dialog> içinde Esc'ye basılınca "cancel" olayı verir.
function esc() {
  const olay = createEvent('cancel', screen.getByRole('dialog'), { cancelable: true })
  fireEvent(screen.getByRole('dialog'), olay)
  return olay
}

describe('UyariSeridi (F2-11)', () => {
  it('verilen metni gösteriyor, düğmesi seçimi dışarı veriyor', () => {
    const onSec = vi.fn()
    render(<UyariSeridi tur="uyari" eylem={{ ad: 'Yeniden dene', onSec }}>Ağ klasörüne ulaşılamıyor.</UyariSeridi>)
    expect(screen.getByRole('alert').textContent).toContain('Ağ klasörüne ulaşılamıyor.')
    fireEvent.click(screen.getByRole('button', { name: 'Yeniden dene' }))
    expect(onSec).toHaveBeenCalledTimes(1)
  })

  it('düğme verilmezse görünmüyor', () => {
    render(<UyariSeridi tur="bilgi">Not</UyariSeridi>)
    expect(screen.getByRole('note').textContent).toBe('Not')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('iki tür alt alta gelince de sarının yanında kırmızı yok, lacivert var (G2, G3)', () => {
    const siniflar = renkSiniflari(
      renderToStaticMarkup(
        <>
          <UyariSeridi tur="uyari">Uyarı</UyariSeridi>
          <UyariSeridi tur="bilgi">Bilgi</UyariSeridi>
        </>
      )
    )
    expect([siniflar.has('sarı'), siniflar.has('lacivert'), siniflar.has('kırmızı')]).toEqual([true, true, false])
  })
})

describe('OnayPenceresi (F2-11)', () => {
  function ac() {
    const onOnay = vi.fn()
    const onVazgec = vi.fn()
    render(
      <OnayPenceresi baslik="Görev silinsin mi?" onayAdi="Sil" onOnay={onOnay} onVazgec={onVazgec}>
        Bu görev bir Milestone adımına bağlı.
      </OnayPenceresi>
    )
    return { onOnay, onVazgec }
  }

  it('verilen metinleri gösteriyor; odak "Vazgeç" düğmesinde', () => {
    ac()
    expect(screen.getByRole('dialog', { name: 'Görev silinsin mi?' }).textContent).toContain('Bu görev bir Milestone adımına bağlı.')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Vazgeç' }))
  })

  it('onay ve vazgeçme ayrı ayrı dışarı veriliyor; Esc vazgeçmek demek', () => {
    const { onOnay, onVazgec } = ac()
    fireEvent.click(screen.getByRole('button', { name: 'Sil' }))
    expect([onOnay.mock.calls.length, onVazgec.mock.calls.length]).toEqual([1, 0])
    fireEvent.click(screen.getByRole('button', { name: 'Vazgeç' }))
    expect(esc().defaultPrevented).toBe(true)
    expect([onOnay.mock.calls.length, onVazgec.mock.calls.length]).toEqual([1, 2])
  })

  it('vazgeçme düğmesinin adı verilebiliyor (F3-52): odak onda; Enter ve Esc yine vazgeçiyor', async () => {
    const [onOnay, onVazgec] = [vi.fn(), vi.fn()]
    render(
      <OnayPenceresi baslik="Program kapatılsın mı?" onayAdi="Kapat" vazgecAdi="Geri dön" onOnay={onOnay} onVazgec={onVazgec}>
        Penceredeki bilgiler kaydedilmedi.
      </OnayPenceresi>
    )
    expect(screen.getAllByRole('button').map((d) => d.textContent)).toEqual(['Geri dön', 'Kapat'])
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Geri dön' }))
    await userEvent.keyboard('{Enter}')
    esc()
    expect([onOnay.mock.calls.length, onVazgec.mock.calls.length]).toEqual([0, 2])
  })
})

describe('CakismaPenceresi (F2-11)', () => {
  it('alanı ve iki değeri gösteriyor; seçimi dışarı veriyor; seçmeden kapatılabiliyor', () => {
    const onSec = vi.fn()
    const onKapat = vi.fn()
    render(<CakismaPenceresi alan="Hedef bitiş" sizinDegeriniz="15.03.2027" digerDeger="" onSec={onSec} onKapat={onKapat} />)
    expect(screen.getByRole('dialog').textContent).toContain('Hedef bitiş')
    const sizin = screen.getByRole('button', { name: /^Sizin değeriniz/ })
    const diger = screen.getByRole('button', { name: /^Diğer değer/ })
    expect(sizin.textContent).toBe('Sizin değeriniz15.03.2027')
    expect(diger.textContent).toBe('Diğer değer(boş)')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Sonra karar ver' })) // yanlışlıkla seçilmesin

    fireEvent.click(sizin)
    fireEvent.click(diger)
    expect(onSec.mock.calls).toEqual([['sizin'], ['diger']])
    expect(onKapat).not.toHaveBeenCalled()
    esc()
    fireEvent.click(screen.getByRole('button', { name: 'Sonra karar ver' }))
    expect(onKapat).toHaveBeenCalledTimes(2)
    expect(onSec).toHaveBeenCalledTimes(2)
  })
})
