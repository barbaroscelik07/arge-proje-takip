// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { bugununGorunumu, RENKLER, type Aralik } from '../../../ortak/arayuz'
import { ZamanCizelgesiOrnegi } from './yardimci/zamanCizelgesiOrnegi'

// Proje, görev ve kişi adları uydurmadır.
afterEach(cleanup)

const ciz = (o: { ilkAcik?: string[]; ilkAralik?: Aralik; bugun?: string; karttan?: boolean } = {}) => {
  const bildir = vi.fn()
  render(<ZamanCizelgesiOrnegi bildir={bildir} {...o} />)
  return bildir
}
const satir = (ad: string) => screen.getByRole('rowheader', { name: new RegExp(ad) }).closest('tr')!
const adlar = () => screen.getAllByRole('rowheader').map((h) => h.textContent)
// Çubuğun yeri: soldan yüzde ve genişlik, bir ondalık.
const cubuk = (ad: string, tur: 'planlanan' | 'gerceklesen') => {
  const c = satir(ad).querySelector<HTMLElement>(`[data-cubuk="${tur}"]`)
  return c && [c.style.left, c.style.width].map((x) => Number(Number.parseFloat(x).toFixed(1)))
}
const yuzde = (gun: number, toplam = 365) => Number(((gun / toplam) * 100).toFixed(1))

describe('aralık (F6-05)', () => {
  it('açılışta bugün, aralığın ilk dörtte biri dolayında', () => {
    expect([6, 12, 24].map((a) => bugununGorunumu('2026-12-28', a as Aralik).baslangic)).toEqual(['2026-11', '2026-10', '2026-07'])
    for (const aralik of [6, 12, 24] as const) {
      for (let g = 0; g < 400; g += 3) {
        const bugun = new Date(Date.UTC(2027, 0, 1 + g)).toISOString().slice(0, 10)
        const ilk = Date.parse(`${bugununGorunumu(bugun, aralik).baslangic}-01`)
        const oran = (Date.parse(bugun) - ilk) / 86_400_000 / (aralik * 30.4)
        expect(Math.abs(oran - 0.25), `${bugun} ${aralik}`).toBeLessThan(0.6 / aralik)
      }
    }
  })

  it('geri, Bugün, ileri; süre değişince bugün görünüyorsa yerinde kalıyor, görünmüyorsa ilk ay değişmiyor', async () => {
    const bildir = ciz()
    const bas = (ad: string) => userEvent.click(screen.getByRole('button', { name: ad }))
    await bas('İleri')
    await userEvent.click(screen.getByRole('tab', { name: '24 ay' }))
    await bas('Geri')
    await bas('Bugün')
    await userEvent.click(screen.getByRole('tab', { name: '6 ay' }))
    expect(bildir.mock.calls.map((c) => c.slice(1))).toEqual([['2027-01', 12], ['2027-01', 24], ['2026-07', 24], ['2026-07', 24], ['2026-11', 6]])
  })

  it('ay adları; 24 ayda üç ayda bir', async () => {
    ciz()
    const aylar = () => [...document.querySelectorAll('[data-ay]')].map((a) => a.textContent)
    expect(aylar()).toEqual(['Eki', 'Kas', 'Ara', 'Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl'])
    await userEvent.click(screen.getByRole('tab', { name: '24 ay' }))
    expect(aylar()).toEqual(['Tem', 'Eki', 'Oca', 'Nis', 'Tem', 'Eki', 'Oca', 'Nis'])
  })

  it('bugün aralıkta değilse çizgisi ve yazısı yok', async () => {
    ciz()
    expect(document.querySelectorAll('[data-bugun]').length).toBe(screen.getAllByRole('rowheader').length)
    await userEvent.click(screen.getByRole('button', { name: 'İleri' }))
    expect(document.querySelectorAll('[data-bugun]').length).toBe(0)
    expect(screen.getByRole('columnheader', { name: 'Takvim' }).textContent).not.toContain('Bugün')
  })
})

describe('satırlar (F6-05)', () => {
  it('proje → grup → görev; sağda ilerleme, sayı ve sorumlu; ok ile açılıp kapanıyor', async () => {
    ciz({ ilkAcik: [] })
    expect(adlar()).toEqual(['Ürün A 10 mg%72', 'Ürün B 50 mg%35', 'Ürün C%0', 'Ürün D Film Tablet%46'])
    const ac = (ad: RegExp) => userEvent.click(screen.getByRole('button', { name: ad }))
    await ac(/Ürün B/)
    await ac(/Analitik geliştirme/)
    expect(adlar().slice(1, 6)).toEqual(['Ürün B 50 mg%35', '1 · Patent ve kaynak araştırmaları1 / 2', '4 · Analitik geliştirme1 / 4', '5 · Hammadde analizleriA. Deneme', '7 · Analitik metot geliştirmeA. Deneme'])
    expect(screen.getByRole('button', { name: /Ürün B/ }).getAttribute('aria-expanded')).toBe('true')
    await ac(/Ürün B/)
    expect(adlar()).toHaveLength(4)
  })

  it('görevleri henüz okunmamış proje açılınca "Okunuyor…"; ana projenin altında dozu', () => {
    ciz({ ilkAcik: ['a', 'ana'] })
    expect(screen.getAllByRole('status').map((d) => d.textContent)).toEqual(['Okunuyor…'])
    expect(adlar().at(-1)).toBe('Ürün D 10 mg%46')
  })

  it('karttan gelince "Bütün projeleri göster"', async () => {
    const bildir = ciz({ karttan: true })
    await userEvent.click(screen.getByRole('button', { name: 'Bütün projeleri göster' }))
    expect(bildir.mock.calls).toEqual([['butun']])
    cleanup()
    ciz()
    expect(screen.queryByRole('button', { name: 'Bütün projeleri göster' })).toBeNull()
  })
})

// 12 ay: 01.10.2026'dan 365 gün.
describe('çubuklar (F6-05)', () => {
  it('planlanan ve gerçekleşen; süren görev bugünün çizgisinde bitiyor', () => {
    ciz()
    expect(cubuk('7 · Analitik', 'planlanan')).toEqual([yuzde(18), yuzde(43)]) // 19.10 – 30.11, bitiş günü dahil
    expect(cubuk('7 · Analitik', 'gerceklesen')).toEqual([yuzde(18), yuzde(47)])
    expect(cubuk('5 · Hammadde', 'gerceklesen')).toEqual([yuzde(50), yuzde(38)]) // 20.11 – bugün (88. gün)
    expect(document.querySelector<HTMLElement>('[data-bugun]')!.style.left).toMatch(/^24\.1/)
    expect(cubuk('10 · Analitik', 'gerceklesen')).toBeNull()
  })

  it('aralıktan taşan çubuk kenarda kesiliyor, dışındaki çizilmiyor; tek tarihli bir günlük', () => {
    ciz()
    expect(cubuk('Ürün A', 'planlanan')![0]).toBe(0)
    expect([cubuk('24 · Aralığın', 'planlanan'), within(satir('24 · Aralığın')).queryByText('Tarih girilmemiş')]).toEqual([null, null])
    expect(cubuk('23 · Yalnızca', 'planlanan')).toEqual([yuzde(132), yuzde(1)])
  })

  it('renkler tasarımdaki gibi', () => {
    ciz()
    const renk = (tur: string) => document.querySelector<HTMLElement>(`[data-cubuk="${tur}"]`)!.style.background
    expect([RENKLER.planlanan, RENKLER.baglanti]).toEqual(['#BFE7EE', '#0E7490'])
    expect([renk('planlanan'), renk('gerceklesen')]).toEqual(['rgb(191, 231, 238)', 'rgb(14, 116, 144)'])
  })

  it('hedef bitiş baklavası, gecikme yazısı ve "Tarih girilmemiş"', () => {
    ciz()
    expect(within(satir('Ürün A')).getByRole('img', { name: 'Hedef bitiş 30.04.2027' })).toBeTruthy()
    const gecikme = within(satir('5 · Hammadde')).getByText('20 gün gecikti')
    expect(gecikme.style.color).toBe('rgb(180, 35, 24)')
    expect(within(satir('Ürün C')).getByText('Tarih girilmemiş')).toBeTruthy()
    expect(screen.getAllByText('Tarih girilmemiş')).toHaveLength(2)
  })
})

describe('küçük pencere (F6-05)', () => {
  const ac = (ad: RegExp) => userEvent.click(screen.getByRole('button', { name: ad }))
  const icerik = () => [...screen.getByRole('dialog').querySelectorAll('dd')].map((d) => d.textContent)

  it('Durum, Sorumlu, Planlanan, Gerçekleşen ve "Görevi aç"', async () => {
    const bildir = ciz()
    await ac(/^5 · .*ayrıntı/)
    expect(screen.getByRole('dialog', { name: '5 · Hammadde analizleri' })).toBeTruthy()
    expect(icerik()).toEqual(['Devam ediyor', 'A. Deneme', '18.11.2026 – 08.12.2026', '20.11.2026 – sürüyor'])
    await ac(/^Görevi aç$/)
    expect(bildir.mock.calls).toEqual([['gorevAc', 'g5']])
  })

  it('girilmemiş bilgiler "—"; tarihsiz görev de açılıyor', async () => {
    ciz()
    await ac(/^10 · .*ayrıntı/)
    expect(icerik()).toEqual(['Başlamadı', '—', '11.01.2027 – 15.04.2027', '—'])
    await userEvent.keyboard('{Escape}')
    await ac(/^23 · .*ayrıntı/)
    expect(icerik()[2]).toBe('— – 10.02.2027')
    await userEvent.keyboard('{Escape}')
    await ac(/^22 · .*ayrıntı/)
    expect(icerik().slice(2)).toEqual(['—', '—'])
  })

  it('Esc kapatıp çubuğa dönüyor; dışarı tıklamak da kapatıyor', async () => {
    ciz()
    await ac(/^5 · .*ayrıntı/)
    await userEvent.keyboard('{Escape}')
    expect([screen.queryByRole('dialog'), document.activeElement?.getAttribute('aria-label')]).toEqual([null, '5 · Hammadde analizleri: ayrıntı'])
    await ac(/^5 · .*ayrıntı/)
    await userEvent.click(document.body)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('hiçbir çubuk sürüklenmiyor; tarih giriş kutusu yok', () => {
    ciz()
    expect(document.querySelectorAll('[draggable="true"], input, textarea')).toHaveLength(0)
  })
})
