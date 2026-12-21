// @vitest-environment jsdom
import { cleanup, createEvent, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DurumEtiketi, GirisHatasi, IlerlemeCubugu, MetinGirisi, Tablo, type TabloOzellikleri, type TabloSutunu } from '../../../ortak/arayuz'
import { renkSiniflari } from './yardimci/renkSinifi'

interface Satir {
  id: string
  ad: string
  miktar: string
}

const SATIRLAR: Satir[] = [
  { id: 'a', ad: 'Madde A', miktar: '1' },
  { id: 'b', ad: 'Madde B', miktar: '2' },
  { id: 'c', ad: 'Madde C', miktar: '3' }
]
const SUTUNLAR: TabloSutunu<Satir>[] = [
  { kimlik: 'ad', baslik: 'Ad', hucre: (s) => s.ad, duzenle: (s, g) => <MetinGirisi {...g} deger={s.ad} zorunlu />, siralanir: true, satirBasligi: true },
  { kimlik: 'miktar', baslik: 'Miktar', hucre: (s) => s.miktar, duzenle: (s, g) => <MetinGirisi {...g} deger={s.miktar} />, siralanir: true },
  { kimlik: 'not', baslik: 'Not', hucre: () => 'sabit' }
]

function ciz(ek: Partial<TabloOzellikleri<Satir>> = {}) {
  const olaylar = { onDuzenle: vi.fn(), onSirala: vi.fn(), onSatirSec: vi.fn(), onHucreSec: vi.fn() }
  function Ekran(p: Partial<TabloOzellikleri<Satir>>) {
    const [secili, setSecili] = useState<string[]>([])
    return (
      <Tablo
        ad="Maddeler"
        sutunlar={SUTUNLAR}
        satirlar={SATIRLAR}
        satirKimligi={(s) => s.id}
        {...olaylar}
        seciliSatirlar={secili}
        onSatirSec={(s) => {
          olaylar.onSatirSec(s)
          setSecili(s)
        }}
        {...ek}
        {...p}
      />
    )
  }
  const { rerender } = render(<Ekran />)
  return { ...olaylar, yenile: (p: Partial<TabloOzellikleri<Satir>>) => rerender(<Ekran {...p} />) }
}

const hucre = (metin: string) => screen.getByText(metin).closest('td, th') as HTMLElement
const tus = (key: string, ek = {}) => fireEvent.keyDown(document.activeElement!, { key, ...ek })
const kutu = () => screen.getByRole('textbox') as HTMLInputElement
const seciliSatirlar = () => within(screen.getByRole('grid')).getAllByRole('row').filter((r) => r.getAttribute('aria-selected') === 'true').length

afterEach(cleanup)

describe('Tablo: gezinme ve seçim (F2-09)', () => {
  it('oklar, Home ve End ile geziliyor; kenarda duruluyor', () => {
    const { onHucreSec } = ciz()
    fireEvent.mouseDown(hucre('Madde A'))
    expect(document.activeElement).toBe(hucre('Madde A'))
    tus('ArrowDown')
    tus('ArrowRight')
    expect(document.activeElement).toBe(hucre('2'))
    tus('Home')
    expect(document.activeElement).toBe(hucre('Madde B'))
    tus('ArrowLeft')
    expect(document.activeElement).toBe(hucre('Madde B'))
    tus('End')
    expect(onHucreSec).toHaveBeenLastCalledWith({ satirlar: ['b'], sutunlar: ['not'] })
  })

  it('Shift+ok, Shift+tıklama ve fareyle sürükleme çoklu hücre seçiyor', () => {
    const { onHucreSec, onSatirSec } = ciz()
    fireEvent.mouseDown(hucre('2'))
    tus('ArrowUp', { shiftKey: true })
    tus('ArrowLeft', { shiftKey: true })
    expect(onHucreSec).toHaveBeenLastCalledWith({ satirlar: ['a', 'b'], sutunlar: ['ad', 'miktar'] })
    expect(onSatirSec).toHaveBeenLastCalledWith(['a', 'b'])
    expect(document.querySelectorAll('tbody [aria-selected="true"]:is(td, th)')).toHaveLength(4)

    fireEvent.mouseDown(hucre('3'), { shiftKey: true })
    expect(onHucreSec).toHaveBeenLastCalledWith({ satirlar: ['b', 'c'], sutunlar: ['miktar'] })

    fireEvent.mouseDown(hucre('Madde A'))
    fireEvent.mouseEnter(hucre('2'), { buttons: 1 })
    expect(onHucreSec).toHaveBeenLastCalledWith({ satirlar: ['a', 'b'], sutunlar: ['ad', 'miktar'] })
    fireEvent.mouseUp(hucre('2'))
    const cagri = onHucreSec.mock.calls.length
    fireEvent.mouseEnter(hucre('3'), { buttons: 0 })
    expect(onHucreSec).toHaveBeenCalledTimes(cagri)
  })

  it('satır seçimi: tıklanan satır; Ctrl+tıklama ve Ctrl+Boşluk satır ekleyip çıkarıyor', () => {
    const { onSatirSec } = ciz()
    fireEvent.mouseDown(hucre('Madde C'))
    expect(onSatirSec).toHaveBeenLastCalledWith(['c'])
    fireEvent.mouseDown(hucre('Madde A'), { ctrlKey: true })
    expect(onSatirSec).toHaveBeenLastCalledWith(['a', 'c']) // tablodaki sırayla
    expect(seciliSatirlar()).toBe(2)
    tus(' ', { ctrlKey: true })
    expect(onSatirSec).toHaveBeenLastCalledWith(['c'])
  })

  it('satırların sırası değişince ya da liste yenilenince seçim aynı hücrede kalıyor', () => {
    const { yenile, onHucreSec } = ciz()
    fireEvent.mouseDown(hucre('Madde A'))
    yenile({ satirlar: [SATIRLAR[2], SATIRLAR[0], SATIRLAR[1]] })
    tus('ArrowDown')
    expect(onHucreSec).toHaveBeenLastCalledWith({ satirlar: ['b'], sutunlar: ['ad'] })
    yenile({ satirlar: [SATIRLAR[2]] }) // seçili satır silindi
    expect(document.querySelectorAll('tbody [aria-selected="true"]:is(td, th)')).toHaveLength(0)
    yenile({ satirlar: [] })
    expect(screen.getAllByRole('row')).toHaveLength(1)
  })
})

describe('Tablo: hücre içi düzenleme (F2-09)', () => {
  it('çift tıklama açıyor; Enter değeri veriyor ve alt hücreye geçiyor', () => {
    const { onDuzenle } = ciz()
    fireEvent.mouseDown(hucre('1'))
    fireEvent.doubleClick(hucre('1'))
    expect(kutu().value).toBe('1')
    expect(document.activeElement).toBe(kutu())
    fireEvent.change(kutu(), { target: { value: '10' } })
    tus('Enter')
    expect(onDuzenle.mock.calls).toEqual([['a', 'miktar', '10']])
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(document.activeElement).toBe(hucre('2'))
  })

  it('yazmaya başlamak eski değerin yerine geçiyor; Tab yana geçiyor; Esc vazgeçiyor', () => {
    const { onDuzenle } = ciz()
    fireEvent.mouseDown(hucre('Madde B'))
    tus('Y')
    expect(kutu().value).toBe('Y')
    tus('Tab')
    expect(onDuzenle.mock.calls).toEqual([['b', 'ad', 'Y']])
    expect(document.activeElement).toBe(hucre('2'))

    tus('F2')
    fireEvent.change(kutu(), { target: { value: '99' } })
    tus('Escape')
    expect(onDuzenle).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(hucre('2'))
  })

  it('başka hücreye tıklayınca değer bir kez veriliyor; değişmeyen değer verilmiyor', () => {
    const { onDuzenle } = ciz()
    fireEvent.mouseDown(hucre('1'))
    tus('Enter')
    fireEvent.change(kutu(), { target: { value: '5' } })
    fireEvent.mouseDown(hucre('Madde C'))
    expect(onDuzenle.mock.calls).toEqual([['a', 'miktar', '5']])
    expect(document.activeElement).toBe(hucre('Madde C'))

    tus('Enter')
    tus('Enter')
    expect(onDuzenle).toHaveBeenCalledTimes(1)
  })

  it('geçersiz değerde kutu açık kalıyor, değer verilmiyor', () => {
    const { onDuzenle } = ciz()
    fireEvent.mouseDown(hucre('Madde A'))
    tus('Enter')
    fireEvent.change(kutu(), { target: { value: '  ' } })
    tus('Enter')
    expect(screen.getByRole('alert').textContent).toBe('Bu alan boş bırakılamaz.')
    expect(document.activeElement).toBe(kutu())
    expect(onDuzenle).not.toHaveBeenCalled()
    // Yanındaki hücrede sarı "Beklemede" etiketi olabilir: hata yazısı kırmızı değildir (G2).
    expect(renkSiniflari(renderToStaticMarkup(<GirisHatasi metin="Hata" />))).toEqual(new Set(['lacivert']))
  })

  it('salt okunur sütun ve onDuzenle verilmeyen tablo düzenlenmiyor; kısayollar düzenlemeyi açmıyor', () => {
    const { yenile } = ciz()
    fireEvent.mouseDown(screen.getAllByText('sabit')[0])
    tus('Enter')
    tus('x')
    expect(screen.queryByRole('textbox')).toBeNull()
    fireEvent.mouseDown(hucre('1'))
    tus('c', { ctrlKey: true })
    expect(screen.queryByRole('textbox')).toBeNull()
    yenile({ onDuzenle: undefined })
    tus('Enter')
    expect(screen.queryByRole('textbox')).toBeNull()
  })
})

describe('Tablo: sütun başlığıyla sıralama (F2-09)', () => {
  it('tıklama istenen sırayı veriyor; yön ekranda ve ekran okuyucuda görünüyor', () => {
    const { onSirala, yenile } = ciz()
    fireEvent.click(screen.getByRole('button', { name: 'Miktar' }))
    expect(onSirala).toHaveBeenLastCalledWith({ sutun: 'miktar', yon: 'artan' })
    yenile({ siralama: { sutun: 'miktar', yon: 'artan' } })
    expect(screen.getByRole('columnheader', { name: 'Miktar' }).getAttribute('aria-sort')).toBe('ascending')
    fireEvent.click(screen.getByRole('button', { name: 'Miktar' }))
    expect(onSirala).toHaveBeenLastCalledWith({ sutun: 'miktar', yon: 'azalan' })
    expect(screen.queryByRole('button', { name: 'Not' })).toBeNull()
  })
})

describe('Tablo: isteğe bağlı davranışlar (F2-09, BT-021)', () => {
  // jsdom'da DataTransfer ve öğe boyutu yoktur; satır 0–40 px arasında sayılır.
  const aktarim = { setData: () => {}, effectAllowed: '' }
  function surukle(kaynak: number, hedef: number, y: number) {
    const satir = () => screen.getAllByRole('row')[hedef + 1]
    vi.spyOn(satir(), 'getBoundingClientRect').mockReturnValue({ top: 0, height: 40 } as DOMRect)
    fireEvent.dragStart(screen.getAllByRole('button', { name: 'Satırı taşı' })[kaynak], { dataTransfer: aktarim })
    const uzerinde = createEvent.dragOver(satir())
    Object.defineProperty(uzerinde, 'clientY', { value: y })
    fireEvent(satir(), uzerinde)
    fireEvent.drop(satir())
  }

  it('kapalıyken düğmeleri ve tutamaçları görünmüyor', () => {
    ciz()
    expect(screen.queryByRole('button', { name: 'Satırı çoğalt' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Satırı taşı' })).toBeNull()
    expect(document.querySelector('[draggable]')).toBeNull()
    expect(screen.getAllByRole('columnheader')).toHaveLength(3)
  })

  it('çoğaltma hangi satır olduğunu veriyor', () => {
    const onCogalt = vi.fn()
    ciz({ onCogalt })
    fireEvent.click(screen.getAllByRole('button', { name: 'Satırı çoğalt' })[1])
    expect(onCogalt.mock.calls).toEqual([['b']])
  })

  it('sürükleme satırı ve yeni sırasını veriyor; yerinde bırakma olay vermiyor', () => {
    const onTasi = vi.fn()
    ciz({ onTasi })
    surukle(0, 2, 35) // A, C'nin altına
    surukle(2, 0, 5) // C, A'nın üstüne
    surukle(0, 2, 5) // A, C'nin üstüne
    expect(onTasi.mock.calls).toEqual([['a', 2], ['c', 0], ['a', 1]])
    surukle(0, 1, 5) // A, B'nin üstüne: yeri aynı
    surukle(1, 1, 35)
    expect(onTasi).toHaveBeenCalledTimes(3)
  })

  it('klavyeyle taşıma: tutamaçta Alt+ok; ilk satır yukarı taşınmıyor', () => {
    const onTasi = vi.fn()
    ciz({ onTasi })
    const tutamac = screen.getAllByRole('button', { name: 'Satırı taşı' })[0]
    fireEvent.keyDown(tutamac, { key: 'ArrowDown', altKey: true })
    fireEvent.keyDown(tutamac, { key: 'ArrowUp', altKey: true })
    fireEvent.keyDown(tutamac, { key: 'ArrowDown' })
    expect(onTasi.mock.calls).toEqual([['a', 1]])
  })
})

describe('seçili satır görünüşü (F2-09)', () => {
  it('seçili satırın, içindeki etiketin ve çubuğun zemini A4 ile aynı', () => {
    ciz()
    fireEvent.mouseDown(hucre('Madde A'))
    expect(hucre('1').style.background).toBe('rgb(236, 247, 249)') // #ECF7F9
    expect(hucre('2').style.background).toBe('rgb(255, 255, 255)')
    expect(renderToStaticMarkup(<DurumEtiketi gorunus="suruyor" metin="Devam ediyor" seciliSatirda />)).toContain('background:#DCE7FB')
    expect(renderToStaticMarkup(<DurumEtiketi gorunus="beklemede" metin="Beklemede" seciliSatirda />)).toContain('background:#FFF1BF')
    expect(renderToStaticMarkup(<IlerlemeCubugu ad="Genel" tur="genel" yuzde={5} seciliSatirda />)).toContain('background:#DDE3ED')
  })
})
