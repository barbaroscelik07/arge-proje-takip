// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ayinHaftalari, ayKaydir, RENKLER } from '../../../ortak/arayuz'
import { TakvimOrnegi } from './yardimci/takvimOrnegi'

// Proje, görev ve malzeme adları uydurmadır.
afterEach(cleanup)

const ciz = (ilkAy?: string) => {
  const bildir = vi.fn()
  render(<TakvimOrnegi bildir={bildir} ilkAy={ilkAy} />)
  return bildir
}
const ay = () => screen.getByRole('heading', { level: 2 }).textContent
// Görünen aydaki günün hücresi; ayın başındaki ve sonundaki öteki ay günleri (açık zeminli, soluk) sayılmaz.
const hucreler = () => screen.getAllByRole('cell')
const gun = (no: number) => {
  const ilk = hucreler().findIndex((h) => /^1(?!\d)/.test(h.textContent!))
  return hucreler()[ilk + no - 1]
}
const isler = (h: HTMLElement) => within(h).queryAllByRole('listitem').map((l) => l.textContent)

describe('ayın günleri (F6-03)', () => {
  it('haftalar pazartesiden başlıyor, ayın bütün günleri birer kez var', () => {
    for (let i = 0; i < 48; i++) {
      const a = ayKaydir('2026-01', i)
      const haftalar = ayinHaftalari(a)
      expect(haftalar.every((h) => h.length === 7 && new Date(h[0]).getUTCDay() === 1), a).toBe(true)
      const gunler = haftalar.flat()
      expect(new Set(gunler).size).toBe(gunler.length)
      const buAy = gunler.filter((g) => g.startsWith(a))
      expect(buAy).toHaveLength(new Date(Date.UTC(Number(a.slice(0, 4)), Number(a.slice(5)), 0)).getUTCDate())
      expect(haftalar[0].some((g) => g.startsWith(a)) && haftalar.at(-1)!.some((g) => g.startsWith(a)), a).toBe(true) // boş hafta yok
    }
  })

  it('artık yıl: Şubat 2028 29, 2027 ve 2100 28 gün', () => {
    const sonGun = (a: string) => ayinHaftalari(a).flat().filter((g) => g.startsWith(a)).at(-1)
    expect(['2028-02', '2027-02', '2100-02'].map(sonGun)).toEqual(['2028-02-29', '2027-02-28', '2100-02-28'])
  })

  it('dört, beş ve altı haftalı aylar', () => {
    expect(['2027-02', '2026-12', '2026-08'].map((a) => ayinHaftalari(a).length)).toEqual([4, 5, 6])
  })

  it('ay kaydırma yıl sınırını geçiyor', () => {
    expect([ayKaydir('2026-12', 1), ayKaydir('2027-01', -1), ayKaydir('2026-12', 0)]).toEqual(['2027-01', '2026-12', '2026-12'])
  })
})

describe('Takvim (F6-03)', () => {
  it('geri, ileri ve Bugün', async () => {
    ciz()
    expect(ay()).toBe('Aralık 2026')
    await userEvent.click(screen.getByRole('button', { name: 'Sonraki ay' }))
    expect([ay(), isler(gun(1)), document.querySelector('[aria-current="date"]')]).toEqual(['Ocak 2027', ['Ocak işiÜrün A'], null])
    await userEvent.click(screen.getByRole('button', { name: 'Sonraki ay' }))
    expect([ay(), hucreler().length]).toEqual(['Şubat 2027', 28])
    await userEvent.click(screen.getByRole('button', { name: 'Bugün' }))
    expect(ay()).toBe('Aralık 2026')
    await userEvent.click(screen.getByRole('button', { name: 'Önceki ay' }))
    expect(ay()).toBe('Kasım 2026')
  })

  it('bugün işaretli; öteki ayın günleri boş', () => {
    ciz()
    expect(screen.getAllByRole('columnheader').map((b) => b.textContent)).toEqual(['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cmt', 'Paz'])
    expect(document.querySelector('[aria-current="date"]')).toBe(gun(28))
    expect(gun(28).textContent).toBe('28Bugün')
    expect([hucreler()[0].textContent, hucreler()[32].textContent]).toEqual(['30', '1']) // 30 Kasım; 1 Ocak'ın işi burada görünmez
  })

  it('en çok 4 satır; geciken üstte, bitmiş altta; fazlası pencerede', async () => {
    const bildir = ciz()
    expect(isler(gun(8))).toEqual(['Görev k3Ürün A20 gün gecikti', 'Görev k6Ürün A20 gün gecikti', 'Hedef bitişÜrün A', 'Görev k5Ürün A'])
    await userEvent.click(within(gun(8)).getByRole('button', { name: '+3 daha: 8 Aralık 2026 Salı' }))
    const pencere = screen.getByRole('dialog', { name: '8 Aralık 2026 Salı' })
    expect(isler(pencere).map((m) => m!.split('Ürün')[0])).toEqual(['Görev k3', 'Görev k6', 'Hedef bitiş', 'Görev k5', 'Madde C', 'Görev k1', 'Madde B'])
    await userEvent.click(within(pencere).getByRole('button', { name: /Madde C/ }))
    expect([bildir.mock.calls, screen.queryByRole('dialog')]).toEqual([[['ac', 'k7']], null])
  })

  it('tam 4 işi olan günde "daha" yok', async () => {
    ciz()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Sipariş gelişi' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Hedef bitiş' }))
    expect([isler(gun(8)).length, within(gun(8)).queryByText(/daha/)]).toEqual([4, null])
  })

  it('türler biçim ve renkle ayrılıyor; onay kutuları açıp kapatıyor', async () => {
    const bildir = ciz()
    const isaretler = ['gorev', 'siparis', 'hedef'].map((t) => gun(8).querySelector(`[data-isaret="${t}"]`) ?? document.querySelector(`td [data-isaret="${t}"]`)!)
    expect(new Set(isaretler.map((i) => i.getAttribute('style'))).size).toBe(3)
    expect(isler(gun(31))).toEqual(['Hedef bitişÜrün A', 'LaktozÜrün A'])
    await userEvent.click(screen.getByRole('checkbox', { name: 'Hedef bitiş' }))
    expect(isler(gun(31))).toEqual(['LaktozÜrün A'])
    await userEvent.click(screen.getByRole('checkbox', { name: 'Görev bitişi' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Hedef bitiş' }))
    expect(bildir.mock.calls.map((c) => c[1])).toEqual([['gorev', 'siparis'], ['siparis'], ['siparis', 'hedef']])
    expect(isler(gun(1))).toEqual([])
  })

  it('biten iş gri ve işaretli, kırmızı yazmıyor; satıra tıklayınca açılıyor', async () => {
    const bildir = ciz()
    const biten = within(gun(1)).getByRole('button')
    expect([biten.style.background, within(biten).getByRole('img', { name: 'Tamamlandı' }) !== null]).toEqual([rgb(RENKLER.sayfaZemini), true])
    expect(within(gun(4)).queryByRole('img')).toBeNull()
    expect(within(gun(4)).getByText('24 gün gecikti').style.color).toBe(rgb(RENKLER.gecikmeKirmizi))
    await userEvent.click(biten)
    expect(bildir.mock.calls).toEqual([['ac', '1']])
  })
})

function rgb(renk: string): string {
  return `rgb(${[1, 3, 5].map((i) => parseInt(renk.slice(i, i + 2), 16)).join(', ')})`
}
