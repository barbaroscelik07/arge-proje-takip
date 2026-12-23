// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IslemMenusu, MetinGirisi, SATIR_ISLEMLERI, Tablo, type TabloOzellikleri } from '../../../ortak/arayuz'

interface Satir {
  id: string
  ad: string
}
const SATIRLAR: Satir[] = ['a', 'b', 'c'].map((id) => ({ id, ad: `Madde ${id}` }))

function tablo(ek: Partial<TabloOzellikleri<Satir>> = {}) {
  return (
    <Tablo
      ad="Maddeler"
      satirlar={SATIRLAR}
      satirKimligi={(s) => s.id}
      sutunlar={[
        { kimlik: 'no', baslik: 'No', hucre: (s) => s.id },
        { kimlik: 'ad', baslik: 'Ad', hucre: (s) => s.ad, duzenle: (s, g) => <MetinGirisi {...g} deger={s.ad} /> },
        { kimlik: 'not', baslik: 'Not', hucre: () => '—', duzenle: (_, g) => <MetinGirisi {...g} deger="" /> }
      ]}
      onDuzenle={() => {}}
      {...ek}
    />
  )
}
const menu = (sira: number) => screen.getByRole('button', { name: `${sira}. satır: işlemler` })
const secenek = (name: string) => screen.getByRole('menuitem', { name })

afterEach(cleanup)

describe('Tablo satır menüsü (F2-11h)', () => {
  it('dört seçenek fareyle doğru satırı ve olayı veriyor; ayrıntı açılmıyor, hücre seçilmiyor', async () => {
    const kisi = userEvent.setup()
    const onSec = vi.fn()
    const onHucreSec = vi.fn()
    render(tablo({ satirMenusu: { islemler: SATIR_ISLEMLERI, onSec }, onHucreSec, ayrinti: () => 'Ayrıntı metni' }))
    const adlar = ['Çoğalt', 'Yukarı taşı', 'Aşağı taşı', 'Sil']
    for (const ad of adlar) {
      await kisi.click(menu(2))
      expect(screen.getAllByRole('menuitem').map((s) => s.textContent)).toEqual(adlar)
      await kisi.click(secenek(ad))
      expect(screen.queryByRole('menu')).toBeNull()
    }
    expect(onSec.mock.calls).toEqual([['b', 'cogalt'], ['b', 'yukariTasi'], ['b', 'asagiTasi'], ['b', 'sil']])
    expect(screen.queryByText('Ayrıntı metni')).toBeNull()
    expect(onHucreSec).not.toHaveBeenCalled()
  })

  it('dört seçenek klavyeyle çalışıyor: hücreden Tab ile menüye, oklarla seçeneğe', async () => {
    const kisi = userEvent.setup()
    const onSec = vi.fn()
    render(tablo({ satirMenusu: { islemler: SATIR_ISLEMLERI, onSec } }))
    await kisi.click(screen.getByText('Madde b'))
    await kisi.tab()
    expect(document.activeElement).toBe(menu(2))
    for (let i = 0; i < 4; i++) await kisi.keyboard(`{Enter}${'{ArrowDown}'.repeat(i)}{Enter}`)
    expect(onSec.mock.calls).toEqual([['b', 'cogalt'], ['b', 'yukariTasi'], ['b', 'asagiTasi'], ['b', 'sil']])
    expect(document.activeElement).toBe(menu(2))
    await kisi.keyboard('{Enter}{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(onSec).toHaveBeenCalledTimes(4)
  })

  it('görünecek seçenekleri program veriyor; ilk satır yukarı, son satır aşağı taşınamıyor; program başkasını da kapatabiliyor', async () => {
    const kisi = userEvent.setup()
    const onSec = vi.fn()
    render(tablo({ satirMenusu: { islemler: ['yukariTasi', 'asagiTasi', 'sil'], onSec, kapali: (s) => (s === 'c' ? ['sil'] : []) } }))
    const soluklar = async (sira: number) => {
      await kisi.click(menu(sira))
      const s = screen.getAllByRole('menuitem').filter((m) => m.getAttribute('aria-disabled') === 'true')
      for (const m of s) await kisi.click(m)
      const adlar = s.map((m) => m.textContent)
      await kisi.keyboard('{Escape}')
      return adlar
    }
    expect(await soluklar(1)).toEqual(['Yukarı taşı'])
    expect(await soluklar(2)).toEqual([])
    expect(await soluklar(3)).toEqual(['Aşağı taşı', 'Sil'])
    expect(onSec).not.toHaveBeenCalled()
  })

  it('menü verilmeyen tablo değişmiyor: menü sütunu yok; çoğaltma düğmesi hiçbir tabloda yok', () => {
    const { rerender } = render(tablo())
    expect(screen.queryAllByRole('button')).toEqual([])
    expect(screen.getAllByRole('columnheader')).toHaveLength(3)
    rerender(tablo({ satirMenusu: { islemler: SATIR_ISLEMLERI, onSec: () => {} } }))
    expect(screen.getAllByRole('button')).toHaveLength(3)
    expect(screen.queryByRole('button', { name: /çoğalt/i })).toBeNull()
  })

  it('satır ayrıntısı açıkken menü düğmesinde Esc: önce menü, sonra ayrıntı kapanıyor', async () => {
    const kisi = userEvent.setup()
    render(tablo({ satirMenusu: { islemler: SATIR_ISLEMLERI, onSec: () => {} }, ayrinti: () => 'Ayrıntı metni' }))
    await kisi.click(screen.getByText('b'))
    await kisi.click(menu(2))
    await kisi.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(screen.getByText('Ayrıntı metni')).toBeTruthy()
    await kisi.keyboard('{Escape}')
    expect(screen.queryByText('Ayrıntı metni')).toBeNull()
  })
})

describe('Tablo: yeni satırın ilk hücresini düzenlemeye açma (F2-11h)', () => {
  const yeni = { id: 'y', ad: '' }

  it('satır gelince düzenlenebilen ilk hücresi bir kez açılıyor; değer girilip Tab ile yandaki hücreye geçiliyor', async () => {
    const kisi = userEvent.setup()
    const onDuzenle = vi.fn()
    const { rerender } = render(tablo({ onDuzenle, duzenlenecekSatir: 'y' }))
    expect(screen.queryByRole('textbox')).toBeNull() // satır henüz tabloda değil
    const satirlar = [...SATIRLAR, yeni]
    rerender(tablo({ onDuzenle, duzenlenecekSatir: 'y', satirlar }))
    const kutu = screen.getByRole('textbox', { name: 'Ad' })
    expect(document.activeElement).toBe(kutu)
    expect(screen.getAllByRole('row')[4].contains(kutu)).toBe(true)

    await kisi.keyboard('Yeni{Tab}')
    expect(onDuzenle.mock.calls).toEqual([['y', 'ad', 'Yeni']])
    expect(within(screen.getAllByRole('row')[4]).getAllByRole('gridcell')[2]).toBe(document.activeElement)

    rerender(tablo({ onDuzenle, duzenlenecekSatir: 'y', satirlar: [...satirlar] })) // liste yenilendi: yeniden açılmıyor
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('istek kaldırılıp yeniden verilince yeniden açılıyor; salt okunur tabloda açılmıyor', async () => {
    const kisi = userEvent.setup()
    const { rerender } = render(tablo({ duzenlenecekSatir: 'a' }))
    await kisi.keyboard('{Escape}')
    rerender(tablo())
    rerender(tablo({ duzenlenecekSatir: 'a' }))
    expect(screen.getByRole('textbox')).toBeTruthy()
    cleanup()
    render(tablo({ duzenlenecekSatir: 'a', onDuzenle: undefined }))
    expect(screen.queryByRole('textbox')).toBeNull()
  })
})

describe('işlem menüsü: fare ve yer (F2-11h)', () => {
  it('klavyeyle açılan menünün altında duran fare seçimi değiştirmiyor; hareket edince değiştiriyor', () => {
    render(tablo({ satirMenusu: { islemler: SATIR_ISLEMLERI, onSec: () => {} } }))
    fireEvent.click(menu(1))
    // Tarayıcı, menü duran farenin altında açılınca yalnızca "üzerine geldi" olayı verir.
    fireEvent.mouseOver(secenek('Sil'))
    expect(document.activeElement).toBe(secenek('Çoğalt'))
    fireEvent.mouseMove(secenek('Sil'))
    expect(document.activeElement).toBe(secenek('Sil'))
  })

  it.each([
    ['sag', 900, { right: '100px' }],
    ['sag', 60, { left: '34px' }],
    ['sol', 60, { left: '34px' }],
    ['sol', 990, { right: '10px' }]
  ] as const)('%s hizalı menü, düğmenin sağ kenarı %i px iken pencerenin içinde kalıyor', (hiza, sagKenar, beklenen) => {
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1000)
    render(<IslemMenusu kucuk hiza={hiza} ad="İşlemler" onSec={() => {}} />)
    const dugme = screen.getByRole('button', { name: 'İşlemler' })
    vi.spyOn(dugme, 'getBoundingClientRect').mockReturnValue({ left: sagKenar - 26, right: sagKenar, top: 10, bottom: 36, width: 26, height: 26 } as DOMRect)
    fireEvent.click(dugme)
    expect(screen.getByRole('menu').style).toMatchObject({ left: '', right: '', ...beklenen, width: '170px' })
    vi.restoreAllMocks()
  })
})
