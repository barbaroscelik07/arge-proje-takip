// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Sekmeler } from '../../../ortak/arayuz'
import { GorevlerOrnegi, TedarikOrnegi } from './yardimci/genelListeOrnegi'
import { renkSiniflari } from './yardimci/renkSinifi'

// Proje, görev ve kişi adları uydurmadır.
afterEach(cleanup)
const hucre = (satir: number, sutun: number) => (screen.getAllByRole('row')[satir] as HTMLTableRowElement).cells[sutun]

describe('sayılı görünüm düğmeleri (F6-02)', () => {
  it('ad ve sayı yazıyor (0 da), fare ve okla geçiliyor', async () => {
    render(<GorevlerOrnegi bildir={() => {}} />)
    const secili = () => screen.getAllByRole('tab').filter((s) => s.getAttribute('aria-selected') === 'true').map((s) => s.textContent)
    expect(screen.getAllByRole('tab').map((s) => s.textContent)).toEqual(['Bitmemiş 214', 'Geciken 11', 'Yaklaşan 0', 'Tamamlanan 312'])
    expect(secili()).toEqual(['Bitmemiş 214'])
    await userEvent.click(screen.getByRole('tab', { name: 'Geciken 11' }))
    await userEvent.keyboard('{ArrowRight}')
    expect([secili(), document.activeElement?.textContent]).toEqual([['Yaklaşan 0'], 'Yaklaşan 0'])
  })

  it('proje kartının sekmeleri değişmedi', () => {
    render(<Sekmeler ad="Bölümler" sekmeler={[{ kimlik: 'a', ad: 'Bilgiler' }]} secili="a" onSec={() => {}} />)
    const s = screen.getByRole('tab')
    expect([s.textContent, s.style.height, s.style.borderBottomWidth, s.parentElement!.style.background]).toEqual(['Bilgiler', '42px', '3px', ''])
  })
})

describe('sıralanan yoğun tablo (F6-02)', () => {
  it('başlığa basınca sıra dönüyor', async () => {
    render(<GorevlerOrnegi bildir={() => {}} />)
    const bitis = () => screen.getByRole('columnheader', { name: 'Planlanan bitiş' }).getAttribute('aria-sort')
    expect([bitis(), hucre(1, 5).textContent]).toEqual(['ascending', '01.12.202627 gün gecikti'])
    await userEvent.click(screen.getByRole('button', { name: 'Planlanan bitiş' }))
    expect([bitis(), hucre(1, 5).textContent]).toEqual(['descending', '28.12.2026'])
  })

  it('görev ve proje adı kendi yerine götürüyor; durum listeden değişiyor', async () => {
    const bildir = vi.fn()
    render(<GorevlerOrnegi bildir={bildir} />)
    await userEvent.click(hucre(2, 0).querySelector('button')!)
    await userEvent.click(hucre(2, 1).querySelector('button')!)
    fireEvent.doubleClick(hucre(2, 3))
    await userEvent.click(screen.getByRole('option', { name: 'Tamamlandı' }))
    expect(bildir.mock.calls).toEqual([['gorev', 'g29'], ['proje', 'Ürün 5 25 mg Tablet'], ['duzenle', 'g29', 'durum', 'Tamamlandı']])
  })

  it('Tab sırasında yalnızca üzerinde durulan satırın adları var', () => {
    render(<GorevlerOrnegi bildir={() => {}} />)
    const siradakiler = screen.getAllByRole('rowheader').filter((h) => h.querySelector('button')!.tabIndex === 0)
    expect(siradakiler).toHaveLength(1)
  })

  it('sarı "Beklemede" etiketinin yanındaki hücrelerde kırmızı yok (G2)', () => {
    render(<GorevlerOrnegi bildir={() => {}} />)
    const renkler = (h: Element) => renkSiniflari(h.innerHTML.replace(/rgb\((\d+), (\d+), (\d+)\)/g, (_, ...p) => `#${p.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`))
    let sari = 0
    let kirmizi = 0
    for (const s of screen.getAllByRole('row').slice(1) as HTMLTableRowElement[])
      [...s.cells].forEach((h, i) => {
        if (renkler(h).has('kırmızı')) kirmizi++
        if (!renkler(h).has('sarı')) return
        sari++
        for (const komsu of [s.cells[i - 1], h, s.cells[i + 1]]) expect(renkler(komsu).has('kırmızı')).toBe(false)
      })
    expect([sari, kirmizi > 0]).toEqual([20, true])
  })
})

describe('salt okunur satır (F6-02, etkin madde siparişi)', () => {
  it('tıklama, Enter ve yazma pencereyi istiyor, kutu açılmıyor; ötekiler düzenleniyor', async () => {
    const bildir = vi.fn()
    render(<TedarikOrnegi bildir={bildir} />)
    await userEvent.click(hucre(1, 3))
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard('5')
    expect(bildir.mock.calls).toEqual([['saltOkunur', 's1'], ['saltOkunur', 's1'], ['saltOkunur', 's1']])
    expect(screen.queryByRole('textbox')).toBeNull()
    bildir.mockClear()
    await userEvent.click(hucre(1, 1).querySelector('button')!) // proje adı bu satırda da çalışır
    await userEvent.click(hucre(2, 3))
    expect(bildir.mock.calls).toEqual([['proje', 's1']])
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('textbox')).toBeTruthy()
  })

  it('satır ötekilerle aynı görünüyor; ekran okuyucuya salt okunur denir', () => {
    render(<TedarikOrnegi bildir={() => {}} />)
    expect(hucre(1, 3).getAttribute('style')).toBe(hucre(2, 3).getAttribute('style'))
    expect([hucre(1, 3).getAttribute('aria-readonly'), hucre(2, 3).getAttribute('aria-readonly')]).toEqual(['true', 'false'])
  })
})
