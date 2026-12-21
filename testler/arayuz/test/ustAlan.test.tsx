// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AgDurumu, AramaKutusu, DurumOzeti, DurumOzetKarti, FiltreDugmesi, KenarMenu, UstAlan } from '../../../ortak/arayuz'
import { renkSiniflari } from './yardimci/renkSinifi'

afterEach(cleanup)

describe('üst alan (F2-08)', () => {
  it('arama metni ve filtre olayı dışarı veriliyor', () => {
    const onArama = vi.fn()
    const onFiltre = vi.fn()
    function Ekran() {
      const [metin, setMetin] = useState('')
      const degis = (m: string) => {
        onArama(m)
        setMetin(m)
      }
      return (
        <UstAlan baslik="Ekran başlığı" aciklama="Açıklama">
          <AramaKutusu metin={metin} onDegis={degis} ipucu="Proje ara" />
          <FiltreDugmesi acik={false} onTikla={onFiltre} />
        </UstAlan>
      )
    }
    render(<Ekran />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Ekran başlığı')

    const kutu = screen.getByRole('searchbox', { name: 'Ara' }) as HTMLInputElement
    expect(kutu.placeholder).toBe('Proje ara')
    fireEvent.change(kutu, { target: { value: 'ışık' } })
    expect(onArama.mock.calls).toEqual([['ışık']])
    expect(kutu.value).toBe('ışık')

    const dugme = screen.getByRole('button', { name: 'Filtrele' })
    expect(dugme.getAttribute('aria-expanded')).toBe('false')
    expect(onFiltre).not.toHaveBeenCalled()
    fireEvent.click(dugme)
    expect(onFiltre).toHaveBeenCalledTimes(1)
  })
})

describe('ağ durumu satırı (F2-08)', () => {
  it('iki hali doğru gösteriyor', () => {
    const { container, rerender } = render(<AgDurumu durum={{ bagli: true, saniye: 12.4 }} />)
    expect(container.textContent).toBe('Ağ klasörü bağlı · 12 sn önce yenilendi')
    rerender(<AgDurumu durum={{ bagli: false }} />)
    expect(container.textContent).toBe('Ağ klasörüne ulaşılamıyor')
  })

  it('kenar menüde görünüyor; verilmezse görünmüyor', () => {
    const ozellikler = { girisler: [], secili: '', onSec: () => {} }
    const { rerender } = render(<KenarMenu {...ozellikler} agDurumu={{ bagli: false }} />)
    const menu = screen.getByRole('navigation')
    expect(within(menu).getByText('Ağ klasörüne ulaşılamıyor')).toBeTruthy()
    rerender(<KenarMenu {...ozellikler} />)
    expect(within(menu).queryByText('Ağ klasörüne ulaşılamıyor')).toBeNull()
  })
})

describe('durum özet kartı (F2-08)', () => {
  it('programın verdiği adı ve sayıyı gösteriyor', () => {
    render(
      <DurumOzeti>
        <DurumOzetKarti ad="Toplam proje" sayi={28} />
        <DurumOzetKarti ad="Beklemede" sayi={0} nokta="beklemede" />
      </DurumOzeti>
    )
    const ozet = screen.getByRole('region', { name: 'Durum özeti' })
    expect([...ozet.children].map((k) => [...k.children].map((o) => o.textContent))).toEqual([
      ['Toplam proje', '28'],
      ['Beklemede', '0']
    ])
  })

  it('"Başlamadı" kartının noktası gri ve içi boş, ötekilerinki dolu', () => {
    const ciz = (nokta: 'baslamadi' | 'suruyor') => renderToStaticMarkup(<DurumOzetKarti ad="Kart" sayi={1} nokta={nokta} />)
    expect(ciz('baslamadi')).toContain('border-radius:4px;border:2px solid #94A3B8"')
    expect(ciz('suruyor')).toContain('border-radius:4px;background:#2563EB"')
  })

  it('sarı noktanın yanında lacivert var, kırmızı yok (G2, G3)', () => {
    const siniflar = renkSiniflari(renderToStaticMarkup(<DurumOzetKarti ad="Beklemede" sayi={3} nokta="beklemede" />))
    expect(siniflar.has('sarı')).toBe(true)
    expect(siniflar.has('lacivert')).toBe(true)
    expect(siniflar.has('kırmızı')).toBe(false)
  })
})
