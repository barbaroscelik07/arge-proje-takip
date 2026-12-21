// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BolumBasligi, IslemMenusu, Tablo, type BolumBasligiOzellikleri } from '../../../ortak/arayuz'

function ciz(ek: Partial<BolumBasligiOzellikleri> = {}) {
  const onEkle = vi.fn()
  const onIslem = vi.fn()
  render(<BolumBasligi ad="Genel Bilgiler" kimlik="genel" eklenen="alan" onEkle={onEkle} onIslem={onIslem} {...ek} />)
  return { onEkle, onIslem }
}
const menuDugmesi = () => screen.getByRole('button', { name: 'Genel Bilgiler: bölüm işlemleri' })
const tus = (key: string) => fireEvent.keyDown(document.activeElement!, { key })
const odaktaki = () => document.activeElement?.textContent

afterEach(cleanup)

describe('BolumBasligi (F2-11d)', () => {
  it('başlığı gösteriyor; "+" ekleme olayını veriyor', () => {
    const { onEkle, onIslem } = ciz()
    expect(screen.getByRole('heading', { level: 2, name: 'Genel Bilgiler' }).id).toBe('genel')
    fireEvent.click(screen.getByRole('button', { name: 'Genel Bilgiler: alan ekle' }))
    expect(onEkle).toHaveBeenCalledTimes(1)
    expect(onIslem).not.toHaveBeenCalled()
  })

  it('"⋯" menüsünün dört seçeneği doğru olayları veriyor; seçince menü kapanıyor', () => {
    const { onIslem } = ciz()
    const adlar = ['Yeniden adlandır', 'Yukarı taşı', 'Aşağı taşı', 'Sil']
    expect(screen.queryByRole('menu')).toBeNull()
    for (const ad of adlar) {
      fireEvent.click(menuDugmesi())
      expect(screen.getAllByRole('menuitem').map((s) => s.textContent)).toEqual(adlar)
      fireEvent.click(screen.getByRole('menuitem', { name: ad }))
      expect(screen.queryByRole('menu')).toBeNull()
      expect(document.activeElement).toBe(menuDugmesi())
    }
    expect(onIslem.mock.calls).toEqual([['yenidenAdlandir'], ['yukariTasi'], ['asagiTasi'], ['sil']])
  })

  it('menü klavyeyle kullanılabiliyor: oklar, Home, End, Esc', () => {
    const { onIslem } = ciz()
    menuDugmesi().focus()
    tus('ArrowDown')
    expect(menuDugmesi().getAttribute('aria-expanded')).toBe('true')
    expect(odaktaki()).toBe('Yeniden adlandır')
    tus('ArrowDown')
    expect(odaktaki()).toBe('Yukarı taşı')
    tus('End')
    expect(odaktaki()).toBe('Sil')
    tus('ArrowDown')
    expect(odaktaki()).toBe('Yeniden adlandır')
    tus('ArrowUp')
    expect(odaktaki()).toBe('Sil')
    tus('Home')
    expect(odaktaki()).toBe('Yeniden adlandır')
    tus('Escape')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(document.activeElement).toBe(menuDugmesi())
    expect(onIslem).not.toHaveBeenCalled()
  })

  it('odak dışarı çıkınca (dışarı tıklamak, Tab) menü kapanıyor', () => {
    ciz()
    fireEvent.click(menuDugmesi())
    act(() => (document.activeElement as HTMLElement).blur())
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('yapılamayan işlem seçilemiyor (ör. ilk bölümde Yukarı taşı)', () => {
    const { onIslem } = ciz({ kapaliIslemler: ['yukariTasi'] })
    fireEvent.click(menuDugmesi())
    const yukari = screen.getByRole('menuitem', { name: 'Yukarı taşı' })
    expect(yukari.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(yukari)
    expect(onIslem).not.toHaveBeenCalled()
    expect(screen.getByRole('menu')).toBeTruthy()
  })

  it('olayları verilmeyen düğmeler görünmüyor (salt okunur)', () => {
    ciz({ onEkle: undefined, onIslem: undefined })
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('tablolu bölümde "+" satır ekler; menüde kırmızı yok (Sil dahil)', () => {
    ciz({ eklenen: 'satır' })
    expect(screen.getByRole('button', { name: 'Genel Bilgiler: satır ekle' })).toBeTruthy()
    fireEvent.click(menuDugmesi())
    const lacivert = 'rgb(15, 27, 45)' // #0F1B2D
    expect(screen.getAllByRole('menuitem').map((o) => o.style.color)).toEqual([lacivert, lacivert, lacivert, lacivert])
  })
})

describe('IslemMenusu tablo satırında (F2-11d)', () => {
  it('tuşları ve tıklamaları tabloya karışmıyor: hücrede gezinme ya da ayrıntı açılması yok', () => {
    const onSec = vi.fn()
    const onHucreSec = vi.fn()
    render(
      <Tablo
        ad="Satırlar"
        satirlar={['1', '2']}
        satirKimligi={(s) => s}
        sutunlar={[{ kimlik: 'm', baslik: 'İşlem', hucre: (s) => <IslemMenusu ad={`Satır ${s} işlemleri`} onSec={(i) => onSec(s, i)} /> }]}
        onHucreSec={onHucreSec}
        ayrinti={(s) => `Ayrıntı ${s}`}
      />
    )
    const dugme = screen.getByRole('button', { name: 'Satır 1 işlemleri' })
    fireEvent.mouseDown(dugme)
    fireEvent.click(dugme)
    tus('ArrowDown')
    const secenek = screen.getByRole('menuitem', { name: 'Aşağı taşı' })
    fireEvent.mouseDown(secenek)
    fireEvent.click(secenek)
    expect(onSec.mock.calls).toEqual([['1', 'asagiTasi']])
    expect(onHucreSec).not.toHaveBeenCalled()
    expect(screen.queryByText('Ayrıntı 1')).toBeNull()
  })
})
