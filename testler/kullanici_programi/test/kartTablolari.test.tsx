// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ArgeKopru, BilgiDosyalari } from '../../../kullanici_programi/src/kopru'
import { BilgilerSekmesi } from '../../../kullanici_programi/src/renderer/src/BilgilerSekmesi'
import { bas, bekle, degisiklik, dosyalar, menuden, Sahne, sahne, satirlar, yaz, yazilar } from './yardimci/kartSahnesi'

// F2-36: Bilgiler sekmesindeki tablolar ve açıklama kutuları.
const goster = (ilk: BilgiDosyalari, acik = true) => render(<Sahne ilk={ilk} acik={acik}>{(g, degistir) => <BilgilerSekmesi proje="P-0001" dokumanlar={g.dokumanlar} bolumler={g.bolumler} degistir={degistir} onSekme={() => undefined} />}</Sahne>)
const satirEkle = (bolum: string): HTMLElement => within(screen.getByRole('region', { name: bolum })).getByRole('button', { name: '+ Satır ekle' })
const ekle = (bolum: string): Promise<void> => bas(satirEkle(bolum))
const satirMenusu = (satir: HTMLElement, islem: string): Promise<void> => menuden(satir, /satır: işlemler/, islem)

beforeEach(() => {
  sahne.gun = 1
  degisiklik.mockClear()
  HTMLElement.prototype.scrollIntoView = vi.fn()
  ;(window as unknown as { arge: Partial<ArgeKopru> }).arge = { filtreSecenekleri: async () => ({ turler: [], kisiler: [], roller: { formulasyon_sorumlusu: [], analitik_sorumlusu: [], analist: [] } }) }
})
afterEach(() => {
  cleanup()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})

const GRLS = 'GRLS ve Alternatif Kaynaklar'

describe('Bilgiler tabloları (F2-36)', () => {
  it('Bitti: "+ Satır ekle" ile açılan satır ilk değerle kaydediliyor; hücre düzenleniyor; listeden ve serbest değer', async () => {
    goster(dosyalar())
    await ekle(GRLS)
    expect(degisiklik).not.toHaveBeenCalled()
    await yaz('Üretici K')
    expect(degisiklik).toHaveBeenCalledTimes(1)
    expect(yazilar(satirlar('Alternatif kaynaklar')[0]).slice(0, 5)).toEqual(['Üretici K', '—', '—', '—', '—'])
    fireEvent.doubleClick(within(satirlar('Alternatif kaynaklar')[0]).getAllByRole('gridcell')[3])
    await yaz('grls')
    expect(yazilar(satirlar('Alternatif kaynaklar')[0])[3]).toBe('GRLS')
    fireEvent.doubleClick(within(satirlar('Alternatif kaynaklar')[0]).getAllByRole('gridcell')[3])
    await yaz('Fuar')
    expect(yazilar(satirlar('Alternatif kaynaklar')[0])[3]).toBe('Fuar')
    expect(degisiklik).toHaveBeenCalledTimes(3)
  })

  it('Birim formül tablosunun altındaki "+ Satır ekle" satır açıyor', async () => {
    goster(dosyalar())
    await ekle('Formülasyon ve Üretim')
    await yaz('Laktoz')
    expect(yazilar(satirlar('Birim formül')[0])[0]).toBe('Laktoz')
  })

  it('Bitti: boş bırakılan yeni satır kaydedilmiyor ve ekrandan kalkıyor', async () => {
    goster(dosyalar())
    await ekle(GRLS)
    expect(satirlar('Alternatif kaynaklar')).toHaveLength(1)
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' })
    await bekle()
    expect(satirlar('Alternatif kaynaklar')).toHaveLength(1) // satırda kalındı: başka hücreye yazılabilir
    act(() => satirEkle(GRLS).focus())
    await bekle()
    expect(satirlar('Alternatif kaynaklar')).toHaveLength(0)
    expect(degisiklik).not.toHaveBeenCalled()
  })

  it('Bitti: satır menüsünün dört işlemi kaydediliyor; silmeden önce onay soruluyor', async () => {
    goster(dosyalar())
    for (const ad of ['Bir', 'İki']) {
      await ekle(GRLS)
      await yaz(ad)
    }
    const adlar = (): string[] => satirlar('Alternatif kaynaklar').map((s) => yazilar(s)[0])
    await satirMenusu(satirlar('Alternatif kaynaklar')[0], 'Çoğalt')
    expect(adlar()).toEqual(['Bir', 'Bir', 'İki'])
    await satirMenusu(satirlar('Alternatif kaynaklar')[2], 'Yukarı taşı')
    expect(adlar()).toEqual(['Bir', 'İki', 'Bir'])
    await satirMenusu(satirlar('Alternatif kaynaklar')[0], 'Aşağı taşı')
    expect(adlar()).toEqual(['İki', 'Bir', 'Bir'])
    const once = degisiklik.mock.calls.length
    await satirMenusu(satirlar('Alternatif kaynaklar')[0], 'Sil')
    expect(screen.getByRole('dialog').textContent).toContain('"İki" silinecek.')
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Vazgeç' }))
    expect(degisiklik).toHaveBeenCalledTimes(once)
    await satirMenusu(satirlar('Alternatif kaynaklar')[0], 'Sil')
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sil' }))
    await bekle()
    expect(adlar()).toEqual(['Bir', 'Bir'])
    expect(degisiklik).toHaveBeenCalledTimes(once + 1)
  })

  it('Bakımda ya da güncelleme gerekirken satır eklenemiyor, düzenlenemiyor ve menü yok', async () => {
    goster(dosyalar())
    await ekle(GRLS)
    await yaz('Üretici K')
    cleanup()
    goster(sahne.son, false)
    expect(screen.queryByRole('button', { name: /ekle$|işlemleri/ })).toBeNull()
    fireEvent.doubleClick(within(satirlar('Alternatif kaynaklar')[0]).getAllByRole('gridcell')[0])
    expect(screen.queryByRole('textbox')).toBeNull()
  })
})

describe('açıklama kutuları (F2-36)', () => {
  const kutuYaz = async (ad: string, metin: string): Promise<void> => {
    const bos = screen.queryByRole('button', { name: `+ ${ad}` }) // boş kutu düğmedir (F4-29)
    fireEvent.click(bos ?? within(screen.getByRole('region', { name: ad })).getByRole('button', { name: new RegExp(`^${ad}: (?!alan)`) }))
    const k = screen.getByRole('textbox', { name: ad })
    fireEvent.change(k, { target: { value: metin } })
    fireEvent.keyDown(k, { key: 'Enter', ctrlKey: true })
    await bekle()
  }

  it('Bitti: iki kutunun geçmişi ayrı; önceki açıklamalar basınca açılıyor, yeniden basınca kapanıyor ve salt okunur', async () => {
    goster(dosyalar())
    for (const [i, m] of ['F1', 'F2', 'F3'].entries()) {
      sahne.gun = i + 1
      await kutuYaz('Formülasyon', m)
    }
    await kutuYaz('Analitik', 'A1')
    const f = screen.getByRole('region', { name: 'Formülasyon' })
    expect(f.textContent).toContain('Son güncelleme 03.12.2026')
    expect(within(screen.getByRole('region', { name: 'Analitik' })).queryByRole('button', { name: /Önceki/ })).toBeNull()
    const dugme = within(f).getByRole('button', { name: 'Önceki açıklamalar (2)' })
    fireEvent.click(dugme)
    const liste = within(f).getByRole('list', { name: 'Formülasyon: önceki açıklamalar' })
    expect(within(liste).getAllByRole('listitem').map((l) => l.textContent)).toEqual(['02.12.2026F2', '01.12.2026F1'])
    expect(within(liste).queryByRole('button')).toBeNull()
    fireEvent.click(dugme)
    expect(within(f).queryByRole('list')).toBeNull()
  })
})
