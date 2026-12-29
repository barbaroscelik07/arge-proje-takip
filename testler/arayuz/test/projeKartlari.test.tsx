// @vitest-environment jsdom
import { act, cleanup, createEvent, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { KartProjesi } from '../../../ortak/arayuz'
import { PROJELER, ProjeKartlariOrnegi } from './yardimci/projeKartlariOrnegi'
import { renkSiniflari } from './yardimci/renkSinifi'

// Proje adları uydurmadır.
beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const ciz = (o: { ilk?: KartProjesi[]; ilkSutunlar?: 'durum' | 'oncelik' } = {}) => {
  const bildir = vi.fn()
  render(<ProjeKartlariOrnegi bildir={bildir} {...o} />)
  return bildir
}
const sutun = (ad: string) => screen.getByRole('region', { name: ad })
const genisler = () => [...document.querySelectorAll('[data-sutun]')].map((s) => s.getAttribute('aria-label'))
const dar = (ad: RegExp) => screen.getByRole('button', { name: ad })
const adlar = (ad: string) => within(sutun(ad)).queryAllByRole('article').map((k) => k.getAttribute('aria-label'))
const kart = (ad: string) => screen.getByRole('article', { name: ad })

// jsdom'da DataTransfer yoktur.
const surukle = (tur: 'dragStart' | 'dragOver' | 'drop' | 'dragEnd' | 'dragLeave', oge: Element) => {
  const olay = createEvent[tur](oge)
  Object.defineProperty(olay, 'dataTransfer', { value: { setData: () => {}, effectAllowed: '' } })
  fireEvent(oge, olay)
  return olay.defaultPrevented
}

describe('sütunlar (F6-04)', () => {
  it('Durum: dört geniş, iki dar sütun; girilmemiş durum yoksa sütunu da yok', () => {
    ciz()
    expect(genisler()).toEqual(['Başlamadı', 'Devam ediyor', 'Beklemede', 'Tamamlandı'])
    expect([dar(/^Yarım kaldı/), dar(/^İptal edildi/)].map((d) => [d.getAttribute('aria-label'), d.getAttribute('aria-expanded')])).toEqual([
      ['Yarım kaldı, 0 proje', 'false'],
      ['İptal edildi, 1 proje', 'false']
    ])
  })

  it('durumu girilmemiş proje varsa en solda "Durum girilmemiş"', () => {
    ciz({ ilk: [...PROJELER, { ...PROJELER[0], kimlik: 'x', ad: 'Ürün X', durum: null }] })
    expect(genisler()[0]).toBe('Durum girilmemiş')
    expect(adlar('Durum girilmemiş')).toEqual(['Ürün X'])
  })

  it('dar sütun tıklayınca açılıyor, yeniden tıklayınca kapanıyor', async () => {
    ciz()
    await userEvent.click(dar(/^İptal edildi/))
    expect(adlar('İptal edildi')).toEqual(['Ürün G'])
    await userEvent.click(within(sutun('İptal edildi')).getByRole('button', { name: /^İptal edildi/ }))
    expect(screen.queryByRole('region', { name: 'İptal edildi' })).toBeNull()
  })

  it('Öncelik: 1–5 ve Belirlenmedi, boş sütun dar', async () => {
    ciz()
    await userEvent.click(screen.getByRole('tab', { name: 'Öncelik' }))
    expect(genisler()).toEqual(['Öncelik 1', 'Öncelik 3', 'Belirlenmedi'])
    expect([dar(/^Öncelik 2/), dar(/^Öncelik 4/), dar(/^Öncelik 5/)].map((d) => d.getAttribute('aria-label'))).toEqual(['Öncelik 2, 0 proje', 'Öncelik 4, 0 proje', 'Öncelik 5, 0 proje'])
  })

  it('sütunda sıra önceliğe, sonra ada göre (Türkçe); belirlenmemiş en altta', () => {
    ciz()
    expect(adlar('Devam ediyor')).toEqual(['Ürün B 10 mg', 'Ürün A 10 mg', 'Ürün H', 'Ürün Ç 5 mg'])
  })
})

describe('kart (F6-04)', () => {
  it('içeriği', () => {
    ciz()
    expect(kart('Ürün A 10 mg').textContent).toBe('Ürün A 10 mg3Genel%41Milestone5/16Hammadde analizleri20.01.20272 geciken görev')
    expect(kart('Ürün Ç 5 mg').textContent).toBe('Ürün Ç 5 mgBelirlenmediGenel%41Milestone5/16Tarihsiz görev')
    expect(within(kart('Ürün D')).getByRole('progressbar', { name: 'Genel ilerleme' }).getAttribute('aria-valuetext')).toBe('—')
  })

  it('Tamamlandı ve İptal edildi projede sıradaki görev ve gecikme yok', async () => {
    ciz()
    await userEvent.click(dar(/^İptal edildi/))
    for (const ad of ['Ürün F', 'Ürün G']) expect(kart(ad).textContent).toBe(`${ad}3Genel%41Milestone5/16`)
  })

  it('kartın içinde sarı yok; sarı yalnızca "Beklemede" başlığının noktasında', () => {
    const belge = new DOMParser().parseFromString(renderToStaticMarkup(<ProjeKartlariOrnegi bildir={() => {}} />), 'text/html')
    const kartlar = [...belge.querySelectorAll('article')]
    expect(kartlar).toHaveLength(7)
    expect(kartlar.some((k) => renkSiniflari(k.outerHTML).has('sarı'))).toBe(false)
    expect([...belge.querySelectorAll('section')].filter((s) => renkSiniflari(s.outerHTML).has('sarı')).map((s) => s.getAttribute('aria-label'))).toEqual(['Beklemede'])
  })

  it('bir tıklama (kartın herhangi bir yeri ya da adı) proje kartını bir kez açıyor', async () => {
    const bildir = ciz()
    await userEvent.click(within(kart('Ürün A 10 mg')).getByText('Hammadde analizleri'))
    await userEvent.click(within(kart('Ürün B 10 mg')).getByRole('button', { name: 'Ürün B 10 mg' }))
    expect(bildir.mock.calls).toEqual([['ac', 'a'], ['ac', 'b']])
  })
})

describe('sürükleme (F6-04)', () => {
  it('başka sütuna bırakınca yalnızca o projenin durumu bildiriliyor', () => {
    const bildir = ciz()
    surukle('dragStart', kart('Ürün A 10 mg'))
    expect(surukle('dragOver', sutun('Beklemede'))).toBe(true)
    expect(sutun('Beklemede').querySelector('[data-birakma]')).not.toBeNull()
    surukle('drop', sutun('Beklemede'))
    surukle('dragEnd', kart('Ürün A 10 mg'))
    expect(bildir.mock.calls).toEqual([['durum', 'a', 'Beklemede']])
    expect(adlar('Beklemede')).toEqual(['Ürün A 10 mg', 'Ürün E'])
    expect(document.querySelector('[data-birakma]')).toBeNull()
  })

  it('kendi sütununa, "Durum girilmemiş"e bırakılamıyor; vazgeçilince bir şey olmuyor', () => {
    const bildir = ciz({ ilk: [...PROJELER, { ...PROJELER[0], kimlik: 'x', ad: 'Ürün X', durum: null }] })
    surukle('dragStart', kart('Ürün A 10 mg'))
    expect([surukle('dragOver', sutun('Devam ediyor')), surukle('dragOver', sutun('Durum girilmemiş'))]).toEqual([false, false])
    surukle('dragOver', sutun('Beklemede'))
    surukle('dragEnd', kart('Ürün A 10 mg'))
    expect([bildir.mock.calls, document.querySelector('[data-birakma]')]).toEqual([[], null])
  })

  it('dar sütunun üzerinde beklenince açılıyor; bırakılınca açık kalıyor, vazgeçilince kapanıyor', () => {
    const bildir = ciz()
    surukle('dragStart', kart('Ürün A 10 mg'))
    surukle('dragOver', dar(/^Yarım kaldı/))
    expect(screen.queryByRole('region', { name: 'Yarım kaldı' })).toBeNull()
    act(() => void vi.advanceTimersByTime(700))
    expect(sutun('Yarım kaldı')).toBeTruthy()
    surukle('dragEnd', kart('Ürün A 10 mg'))
    expect(screen.queryByRole('region', { name: 'Yarım kaldı' })).toBeNull()

    surukle('dragStart', kart('Ürün A 10 mg'))
    surukle('dragOver', dar(/^Yarım kaldı/))
    act(() => void vi.advanceTimersByTime(700))
    surukle('drop', sutun('Yarım kaldı'))
    expect([bildir.mock.calls, adlar('Yarım kaldı')]).toEqual([[['durum', 'a', 'Yarım kaldı']], ['Ürün A 10 mg']])
  })

  it('beklemeden dar sütuna da bırakılıyor', () => {
    const bildir = ciz()
    surukle('dragStart', kart('Ürün A 10 mg'))
    surukle('dragOver', dar(/^İptal edildi/))
    surukle('drop', dar(/^İptal edildi/))
    expect([bildir.mock.calls, dar(/^İptal edildi/).getAttribute('aria-label')]).toEqual([[['durum', 'a', 'İptal edildi']], 'İptal edildi, 2 proje'])
  })

  it('Öncelik sütunlarında öncelik değişiyor; Belirlenmedi null', () => {
    const bildir = ciz({ ilkSutunlar: 'oncelik' })
    surukle('dragStart', kart('Ürün B 10 mg'))
    surukle('dragOver', sutun('Belirlenmedi'))
    surukle('drop', sutun('Belirlenmedi'))
    expect(bildir.mock.calls).toEqual([['oncelik', 'b', null]])
  })

  it('kilitli projenin kartı sürüklenmiyor, menüsü yok; tıklayınca yine açılıyor', async () => {
    const bildir = ciz()
    expect([kart('Ürün H').draggable, kart('Ürün A 10 mg').draggable]).toEqual([false, true])
    expect(within(kart('Ürün H')).getAllByRole('button')).toHaveLength(1)
    await userEvent.click(kart('Ürün H'))
    expect(bildir.mock.calls).toEqual([['ac', 'h']])
  })
})

describe('klavye yolu (F6-04)', () => {
  const menudenSec = async (ad: string, islem: string) => {
    within(kart(ad)).getByRole('button', { name: `${ad}: proje işlemleri` }).focus()
    await userEvent.keyboard('{Enter}')
    screen.getByRole('menuitem', { name: islem }).focus()
    await userEvent.keyboard('{Enter}')
  }

  it('"Durumu değiştir": listeden seçilince kart öteki sütunda, odak yine onda; dar sütunsa açılıyor', async () => {
    const bildir = ciz()
    await menudenSec('Ürün A 10 mg', 'Durumu değiştir')
    expect(screen.getAllByRole('option').map((s) => s.textContent)).toEqual(['Başlamadı', 'Devam ediyor', 'Beklemede', 'Yarım kaldı', 'Tamamlandı', 'İptal edildi'])
    await userEvent.keyboard('{Control>}a{/Control}yarım{ArrowDown}{Enter}')
    expect([bildir.mock.calls, adlar('Yarım kaldı')]).toEqual([[['durum', 'a', 'Yarım kaldı']], ['Ürün A 10 mg']])
    expect(document.activeElement).toBe(within(kart('Ürün A 10 mg')).getByRole('button', { name: 'Ürün A 10 mg' }))
  })

  it('"Önceliği değiştir" ve Esc', async () => {
    const bildir = ciz()
    await menudenSec('Ürün A 10 mg', 'Önceliği değiştir')
    expect(screen.getAllByRole('option').map((s) => s.textContent)).toEqual(['1', '2', '3', '4', '5', 'Belirlenmedi'])
    await userEvent.keyboard('{Escape}')
    expect([bildir.mock.calls, screen.queryByRole('listbox'), document.activeElement?.textContent]).toEqual([[], null, 'Ürün A 10 mg'])
    await menudenSec('Ürün A 10 mg', 'Önceliği değiştir')
    await userEvent.click(screen.getByRole('option', { name: 'Belirlenmedi' }))
    expect(bildir.mock.calls).toEqual([['oncelik', 'a', null]])
  })
})
