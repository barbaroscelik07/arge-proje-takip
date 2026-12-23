// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Alan, MetinGirisi, OnayPenceresi, Tablo, type TabloOzellikleri } from '../../../ortak/arayuz'

interface Gorev {
  id: string
  ad: string
  sure: number | null
}
const GOREVLER: Gorev[] = [
  { id: '1', ad: 'Görev A', sure: 5 },
  { id: '2', ad: 'Görev B', sure: 7 },
  { id: '3', ad: 'Görev C', sure: null }
]

function ciz(ek: Partial<TabloOzellikleri<Gorev>> = {}) {
  const onSure = vi.fn()
  const onDuzenle = vi.fn()
  function Ekran(p: Partial<TabloOzellikleri<Gorev>>) {
    const [secili, setSecili] = useState<string[]>([])
    return (
      <Tablo
        ad="Görevler"
        satirlar={GOREVLER}
        satirKimligi={(g) => g.id}
        sutunlar={[
          { kimlik: 'ad', baslik: 'Görev', hucre: (g) => g.ad },
          { kimlik: 'no', baslik: 'No', hucre: (g) => `No ${g.id}`, duzenle: (g, k) => <MetinGirisi {...k} deger={g.id} /> },
          { kimlik: 'ac', baslik: 'Belge', hucre: () => <button type="button">Aç</button> }
        ]}
        onDuzenle={onDuzenle}
        seciliSatirlar={secili}
        onSatirSec={setSecili}
        ayrinti={(g) => <Alan tur="sayi" ad={`Süre ${g.id}`} deger={g.sure} onDegis={(d) => onSure(g.id, d)} />}
        {...ek}
        {...p}
      />
    )
  }
  const { rerender } = render(<Ekran />)
  return { onSure, onDuzenle, yenile: (p: Partial<TabloOzellikleri<Gorev>>) => rerender(<Ekran {...p} />) }
}

const hucre = (metin: string) => screen.getByText(metin).closest('td') as HTMLElement
// Gerçek tıklamadaki gibi önce basma, sonra tıklama olayı.
const tikla = (oge: HTMLElement, ek = {}) => {
  fireEvent.mouseDown(oge, ek)
  fireEvent.mouseUp(oge, ek)
  fireEvent.click(oge, ek)
}
const tus = (key: string, ek = {}) => fireEvent.keyDown(document.activeElement!, { key, ...ek })
const ayrintilar = () => screen.queryAllByRole('group', { name: 'Ayrıntı' }).map((a) => a.textContent)

afterEach(cleanup)

describe('Tablo: satır altı ayrıntı (F2-11c)', () => {
  it('tıklanınca satırın hemen altında açılıyor, verilen içeriği gösteriyor; yeniden tıklanınca kapanıyor', () => {
    ciz()
    expect(ayrintilar()).toEqual([])
    tikla(hucre('Görev B'))
    expect(ayrintilar()).toEqual(['Süre 27'])
    const satir = hucre('Görev B').closest('tr')!
    expect(satir.getAttribute('aria-expanded')).toBe('true')
    expect(satir.nextElementSibling!.contains(screen.getByRole('group', { name: 'Ayrıntı' }))).toBe(true)
    expect((satir.nextElementSibling!.firstElementChild as HTMLTableCellElement).colSpan).toBe(3)
    tikla(hucre('Görev B'))
    expect(ayrintilar()).toEqual([])
    expect(satir.getAttribute('aria-expanded')).toBe('false')
  })

  it('aynı anda tek ayrıntı açık: başka satıra tıklanınca önceki kapanıyor', () => {
    ciz()
    tikla(hucre('Görev A'))
    tikla(hucre('Görev C'))
    expect(ayrintilar()).toEqual(['Süre 3—'])
  })

  it('davranış verilmezse görünmüyor: tıklama ve Enter bir şey açmıyor', () => {
    ciz({ ayrinti: undefined })
    tikla(hucre('Görev A'))
    tus('Enter')
    expect(ayrintilar()).toEqual([])
    expect(document.querySelector('[aria-expanded]')).toBeNull()
    expect(screen.getAllByRole('row')).toHaveLength(4)
  })

  it('Esc kapatıyor; alan düzenlenirken ilk Esc düzenlemeden vazgeçiyor, ikincisi ayrıntıyı kapatıp satıra dönüyor', () => {
    const { onSure } = ciz()
    tikla(hucre('Görev A'))
    tus('Escape')
    expect(ayrintilar()).toEqual([])

    tikla(hucre('Görev A'))
    fireEvent.click(screen.getByRole('button', { name: /Süre 1/ }))
    fireEvent.change(document.activeElement!, { target: { value: '9' } })
    tus('Escape')
    expect(ayrintilar()).toEqual(['Süre 15'])
    tus('Escape')
    expect(ayrintilar()).toEqual([])
    expect(document.activeElement).toBe(hucre('Görev A'))
    expect(onSure).not.toHaveBeenCalled()
  })

  it('ayrıntıdaki alanın değeri, başka satıra tıklanınca kaybolmadan veriliyor', () => {
    const { onSure } = ciz()
    tikla(hucre('Görev A'))
    fireEvent.click(screen.getByRole('button', { name: /Süre 1/ }))
    fireEvent.change(document.activeElement!, { target: { value: '9' } })
    tikla(hucre('Görev B'))
    expect(onSure.mock.calls).toEqual([['1', 9]])
    expect(ayrintilar()).toEqual(['Süre 27'])
  })

  it('geçersiz değer varken ayrıntı kapanmıyor, yazılan kaybolmuyor, odak kutuya dönüyor', () => {
    const { onSure } = ciz()
    tikla(hucre('Görev A'))
    fireEvent.click(screen.getByRole('button', { name: /Süre 1/ }))
    const kutu = document.activeElement as HTMLInputElement
    fireEvent.change(kutu, { target: { value: 'dokuz' } })
    tikla(hucre('Görev B'))
    expect(kutu.isConnected).toBe(true)
    expect(kutu.value).toBe('dokuz')
    expect(document.activeElement).toBe(kutu)
    expect(within(screen.getByRole('group', { name: 'Ayrıntı' })).getByRole('alert')).toBeTruthy()
    expect(onSure).not.toHaveBeenCalled()
  })

  it('klavye: Enter salt okunur hücrede ayrıntıyı, düzenlenebilir hücrede düzenlemeyi açıyor', () => {
    ciz()
    fireEvent.mouseDown(hucre('Görev A'))
    tus('Enter')
    expect(ayrintilar()).toHaveLength(1)
    tus('Enter')
    expect(ayrintilar()).toHaveLength(0)
    tus('ArrowRight')
    tus('Enter')
    expect(screen.getByRole('textbox')).toBeTruthy()
    expect(ayrintilar()).toHaveLength(0)
  })

  it('seçim tıklamaları, çift tıklamanın ikincisi ve hücredeki düğmeler ayrıntıyı değiştirmiyor', () => {
    ciz({ satirMenusu: { islemler: ['cogalt'], onSec: vi.fn() } })
    tikla(hucre('Görev A'), { ctrlKey: true })
    tikla(hucre('Görev B'), { shiftKey: true })
    fireEvent.click(screen.getAllByRole('button', { name: 'Aç' })[0])
    fireEvent.click(screen.getByRole('button', { name: '1. satır: işlemler' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Çoğalt' }))
    expect(ayrintilar()).toEqual([])
    tikla(hucre('Görev A'))
    fireEvent.click(hucre('Görev A'), { detail: 2 })
    expect(ayrintilar()).toHaveLength(1)
  })

  it('liste yenilenip sırası değişince ayrıntı satırıyla kalıyor; satır silinince kayboluyor', () => {
    const { yenile } = ciz()
    tikla(hucre('Görev A'))
    yenile({ satirlar: [GOREVLER[2], GOREVLER[0]] })
    expect(hucre('Görev A').closest('tr')!.nextElementSibling!.textContent).toBe('Süre 15')
    yenile({ satirlar: [GOREVLER[1]] })
    expect(ayrintilar()).toEqual([])
  })

  it('ayrıntının içinde açılan pencerede Esc ayrıntıyı kapatmıyor', () => {
    ciz({ ayrinti: () => <OnayPenceresi baslik="Silinsin mi?" onayAdi="Sil" onOnay={() => {}} onVazgec={() => {}}>Metin</OnayPenceresi> })
    tikla(hucre('Görev A'))
    fireEvent.keyDown(screen.getByRole('button', { name: 'Vazgeç' }), { key: 'Escape' })
    expect(ayrintilar()).toHaveLength(1)
  })

  it('görünüş Tedarik A4 ekranındaki satır altı çerçevesiyle aynı (BT-024)', () => {
    ciz()
    tikla(hucre('Görev A'))
    const kutu = screen.getByRole('group', { name: 'Ayrıntı' })
    const zemin = 'rgb(248, 252, 253)' // #F8FCFD
    expect(hucre('Görev A').style.background).toBe(zemin)
    expect(kutu.parentElement!.style.background).toBe(zemin)
    expect(kutu.parentElement!.style.padding).toBe('4px 16px 16px')
    expect(kutu.style.border).toBe('1px solid rgb(190, 231, 239)') // #BEE7EF
    expect(kutu.style.borderRadius).toBe('10px')
  })
})

describe('düzenlenebilen hücreye tıklama (F2-11q, BT-041)', () => {
  it('yalnızca hücreyi seçiyor: ayrıntıyı açmıyor, açık ayrıntıyı kapatmıyor; öteki hücre açıyor', () => {
    ciz()
    tikla(hucre('No 1'))
    expect(ayrintilar()).toEqual([])
    expect(document.activeElement).toBe(hucre('No 1'))
    tikla(hucre('Görev A'))
    expect(ayrintilar()).toEqual(['Süre 15'])
    tikla(hucre('No 1'))
    tikla(hucre('No 2'))
    expect(ayrintilar()).toEqual(['Süre 15'])
    expect([hucre('No 1').style.cursor, hucre('Görev A').style.cursor]).toEqual(['default', 'pointer'])
  })

  it('çift tıklama düzenlemeyi açıyor, ayrıntıyı açmıyor', () => {
    ciz()
    const h = hucre('No 2')
    tikla(h, { detail: 1 })
    tikla(h, { detail: 2 })
    fireEvent.doubleClick(h)
    expect(screen.getByRole('textbox', { name: 'No' })).toBeTruthy()
    expect(ayrintilar()).toEqual([])
  })

  it('tablo düzenlemeye kapalıyken (onDuzenle yok) her hücre ayrıntıyı açıyor', () => {
    ciz({ onDuzenle: undefined })
    tikla(hucre('No 1'))
    expect(ayrintilar()).toEqual(['Süre 15'])
  })
})
