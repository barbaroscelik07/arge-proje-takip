// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AdListesi, IslemMenusu, OnayPenceresi, SecimSatiri, Tablo, UyariSeridi, type SatirIslemi } from '../../../ortak/arayuz'
import { renkSiniflari } from './yardimci/renkSinifi'

afterEach(cleanup)
const adlar = (sayi: number) => Array.from({ length: sayi }, (_, i) => `Ürün ${i + 1}`)
const dugmeler = () => screen.getAllByRole('button').map((d) => d.textContent)

describe('Çöp kutusu parçaları (F3-16a)', () => {
  it('seçim satırı: tek seçimde yalnızca düğme, çok seçimde alanlar da görünüyor', async () => {
    const onSec = vi.fn()
    const satir = (sayi: number) => (
      <SecimSatiri ad="Seçilen projeler" metin={`${sayi} proje seçili`} eylemler={[{ ad: 'Çöp kutusuna taşı', onSec }]}>
        {sayi > 1 && <span>Durum alanı</span>}
      </SecimSatiri>
    )
    const { rerender } = render(satir(1))
    const bolum = screen.getByRole('region', { name: 'Seçilen projeler' })
    expect(bolum.textContent).toBe('1 proje seçiliÇöp kutusuna taşı')
    await userEvent.click(screen.getByRole('button', { name: 'Çöp kutusuna taşı' }))
    expect(onSec).toHaveBeenCalledOnce()
    rerender(satir(3))
    expect(bolum.textContent).toBe('3 proje seçiliDurum alanıÇöp kutusuna taşı')
  })

  it.each([
    [1, 1, null],
    [10, 10, null],
    [11, 10, 've 1 proje daha'],
    [15, 10, 've 5 proje daha']
  ])('ad listesi: %i projede %i ad, sonra %s', (sayi, gorunen, kalan) => {
    render(<AdListesi nesne="proje" adlar={adlar(sayi)} />)
    expect(screen.getAllByRole('listitem').map((o) => o.textContent)).toEqual([...adlar(gorunen), ...(kalan ? [kalan] : [])])
  })

  it('onay penceresi: adlar içeride, odak "Vazgeç"te, onay düğmesi "Çöp kutusuna taşı"', () => {
    render(
      <OnayPenceresi baslik="3 proje çöp kutusuna taşınsın mı?" onayAdi="Çöp kutusuna taşı" onOnay={() => {}} onVazgec={() => {}}>
        <AdListesi nesne="proje" adlar={adlar(3)} />
        Projeler silinmez, çöp kutusundan geri yüklenebilir.
      </OnayPenceresi>
    )
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(dugmeler()).toEqual(['Vazgeç', 'Çöp kutusuna taşı'])
    expect(document.activeElement?.textContent).toBe('Vazgeç')
  })

  it('bilgi şeridi birden çok düğme alıyor, her biri kendi işini bildiriyor', async () => {
    const [geriYukle, don] = [vi.fn(), vi.fn()]
    render(
      <UyariSeridi tur="bilgi" eylem={[{ ad: 'Geri yükle', onSec: geriYukle }, { ad: 'Projelere dön', onSec: don }]}>
        Bu proje çöp kutusuna taşındı (24.12.2026 16:10)
      </UyariSeridi>
    )
    expect(dugmeler()).toEqual(['Geri yükle', 'Projelere dön'])
    await userEvent.click(screen.getByRole('button', { name: 'Projelere dön' }))
    expect([geriYukle.mock.calls.length, don.mock.calls.length]).toEqual([0, 1])
  })

  it('işlem menüsünde "Çöp kutusuna taşı" seçilebiliyor', async () => {
    const onSec = vi.fn()
    render(<IslemMenusu ad="Proje işlemleri" islemler={['copeTasi']} onSec={onSec} />)
    await userEvent.click(screen.getByRole('button', { name: 'Proje işlemleri' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Çöp kutusuna taşı' }))
    expect(onSec.mock.calls).toEqual([['copeTasi']])
  })

  it('çöpteki projenin kart ve satır menüsünde yalnızca "Geri yükle" var, seçim bildiriliyor (F3-24a)', async () => {
    const [kart, satir] = [vi.fn(), vi.fn()]
    const islemler: SatirIslemi[] = ['geriYukle']
    render(
      <>
        <IslemMenusu ad="Kart menüsü" islemler={islemler} onSec={kart} />
        <Tablo ad="Projeler" satirlar={['p1']} satirKimligi={(s) => s} sutunlar={[{ kimlik: 'ad', baslik: 'Proje', hucre: () => 'Ürün 1' }]} satirMenusu={{ islemler, onSec: satir }} />
      </>
    )
    for (const d of screen.getAllByRole('button')) {
      await userEvent.click(d)
      expect(screen.getAllByRole('menuitem').map((m) => m.textContent)).toEqual(['Geri yükle'])
      await userEvent.click(screen.getByRole('menuitem'))
    }
    expect([kart.mock.calls, satir.mock.calls]).toEqual([[['geriYukle']], [['p1', 'geriYukle']]])
  })

  it('kırmızı yok', () => {
    const html = renderToStaticMarkup(
      <>
        <SecimSatiri ad="s" metin="1 proje seçili" eylemler={[{ ad: 'Çöp kutusuna taşı', onSec: () => {} }]} />
        <OnayPenceresi baslik="b" onayAdi="Çöp kutusuna taşı" onOnay={() => {}} onVazgec={() => {}}>
          <AdListesi nesne="proje" adlar={adlar(12)} />
        </OnayPenceresi>
        <UyariSeridi tur="bilgi" eylem={[{ ad: 'Geri yükle', onSec: () => {} }]}>
          Taşındı
        </UyariSeridi>
      </>
    )
    expect(renkSiniflari(html).has('kırmızı')).toBe(false)
  })
})
