// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GeriAlmaSonucu } from '../../../kullanici_programi/src/kopru'
import { ctrlZ, kart, kartiGoster, kopruKur, seciliSekme, sekmeAc } from './yardimci/kart'
import { bas, bekle, hucreler, menuden, satirlar, yaz, yazilar } from './yardimci/kartSahnesi'

// F2-41c: Proje kartında Ctrl+Z'nin ekran tarafı: değişen yerin sekmesi açılır ve yer gösterilir.
const kaydirilan: string[] = []
beforeEach(() => {
  kaydirilan.length = 0
  HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) {
    kaydirilan.push(this.getAttribute('data-yer') ?? this.textContent ?? '')
  }
  // Satır her zaman ekranın dışında: tablo onu kaydırır.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ top: -100, bottom: -50, left: 0, right: 0, width: 0, height: 50, x: 0, y: -100, toJSON: () => '' })
  kopruKur()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})
const alan = (ad: string): HTMLElement => screen.getByRole('button', { name: new RegExp(`^${ad}( \\*)? `) })
const dozYaz = async (deger: string): Promise<void> => {
  await bas(alan('Doz'))
  await yaz(deger)
}
const siparisEkle = async (ad: string): Promise<void> => {
  await bas(screen.getByRole('button', { name: '+ Sipariş ekle' }))
  fireEvent.keyDown(screen.getByRole('combobox', { name: 'Kategori' }), { key: 'Escape' }) // kategori boş bırakıldı
  await bekle()
  fireEvent.doubleClick(hucreler(satirlar('Tedarik').at(-1)!)[1])
  await yaz(ad)
}

describe('proje kartında geri alma: ekran (F2-41c)', () => {
  it('Bitti: başka sekmedeyken geri alınca program o sekmeye geçiyor, değişen alan ortalanıyor ve bölümü listede vurgulanıyor', async () => {
    await kartiGoster()
    await dozYaz('10 mg')
    await sekmeAc('Milestone')
    await ctrlZ()
    expect(seciliSekme()).toBe('Bilgiler')
    expect(alan('Doz').textContent).toBe('—')
    expect(kaydirilan).toEqual(['genel/doz'])
    expect(within(screen.getByRole('navigation', { name: 'Bölümler' })).getByRole('button', { current: true }).textContent).toBe('Genel Proje Bilgileri')
  })

  it('Bitti: silinen görev geri gelince grubu açılıyor, satır eski yerinde, ekrana getiriliyor ve seçiliyor', async () => {
    await kartiGoster()
    await sekmeAc('Görevler')
    const [grup] = within(screen.getByRole('tabpanel')).getAllByRole('button', { expanded: false })
    await bas(grup)
    const once = satirlar(/^1 · /).map(yazilar)
    await menuden(satirlar(/^1 · /)[1], /satır: işlemler/, 'Sil')
    await bas(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sil' }))
    expect(satirlar(/^1 · /)).toHaveLength(once.length - 1)
    await sekmeAc('Tedarik')
    await ctrlZ()
    expect(seciliSekme()).toBe('Görevler')
    expect(satirlar(/^1 · /).map(yazilar)).toEqual(once)
    expect(kaydirilan).toHaveLength(1)
    expect(kaydirilan[0]).toContain(once[1][1])
    // Sekmeler gezilip dönülünce aynı satır yeniden gösterilmiyor
    await sekmeAc('Tedarik')
    await sekmeAc('Görevler')
    await bas(within(screen.getByRole('tabpanel')).getAllByRole('button', { expanded: false })[0])
    expect(kaydirilan).toHaveLength(1)
  })

  it('Art arda Ctrl+Z işlemleri sondan başa geri alıyor; kart kapanıp açılsa da sürüyor; aynı satır yeniden gösteriliyor', async () => {
    await kartiGoster()
    await sekmeAc('Tedarik')
    await siparisEkle('Laktoz')
    for (const lot of ['L-1', 'L-2']) {
      const sutun = screen.getAllByRole('columnheader').findIndex((h) => h.textContent === 'Lot')
      fireEvent.doubleClick(satirlar('Tedarik')[0].children[sutun])
      await yaz(lot)
    }
    expect(satirlar('Tedarik')[0].textContent).toContain('L-2')
    cleanup()
    await kartiGoster()
    await ctrlZ()
    expect(seciliSekme()).toBe('Tedarik')
    expect(satirlar('Tedarik')[0].textContent).toContain('L-1')
    await ctrlZ()
    expect(satirlar('Tedarik')[0].textContent).not.toContain('L-1')
    expect(kaydirilan).toHaveLength(2)
    await ctrlZ()
    expect(satirlar('Tedarik')).toHaveLength(0)
    const kayit = kart.degisiklik.mock.calls.length
    await ctrlZ()
    expect(kart.degisiklik).toHaveBeenCalledTimes(kayit)
  })

  it('Bitti: metin kutusunda, pencere açıkken ve Shift ile Ctrl+Z karttaki değişikliği geri almıyor', async () => {
    await kartiGoster()
    await dozYaz('10 mg')
    await bas(alan('Doz'))
    await ctrlZ(screen.getByRole('textbox'))
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' })
    await ctrlZ(document.body, { shiftKey: true })
    await ctrlZ(document.body, { repeat: true })
    await bas(screen.getByRole('button', { name: '+ Bölüm ekle' }))
    await ctrlZ()
    await bas(within(screen.getByRole('dialog')).getByRole('button', { name: 'Vazgeç' }))
    expect(alan('Doz').textContent).toBe('10 mg')
    await ctrlZ()
    expect(alan('Doz').textContent).toBe('—')
  })

  it('Bitti: alanı başkası değiştirdiyse çakışma soruları alınıyor; geri alınamazsa uyarı çıkıyor', async () => {
    const yanit = (cakisma: boolean): GeriAlmaSonucu => {
      const { son: dosyalar } = kart
      return { durum: 'alındı', dosyalar, gorunum: { bolumler: [], gorevler: { gruplar: [] }, dokumanlar: [] } as never, ust: { etkinMaddeler: [], genelIlerleme: {}, pmIlerlemesi: null, siradakiAdim: null } as never, islem: { tur: 'deger', bolum: 'genel', alan: 'doz', deger: 'x' }, cakisma }
    }
    const kartiGeriAl = vi.fn(async (): Promise<GeriAlmaSonucu> => yanit(false))
    kopruKur(undefined, { kartiGeriAl })
    await kartiGoster()
    const kez = (): number => vi.mocked(window.arge.cakismalar).mock.calls.length
    const ilk = kez()
    await ctrlZ()
    expect(kez()).toBe(ilk)
    kartiGeriAl.mockResolvedValueOnce(yanit(true))
    await ctrlZ()
    expect(kez()).toBe(ilk + 1)
    kartiGeriAl.mockResolvedValueOnce({ durum: 'yazılmadı', hata: 'DEGISTI' })
    await ctrlZ()
    expect(screen.getByText('Son değişiklik yazılamadı; değer eski halinde duruyor.')).toBeTruthy()
  })
})
