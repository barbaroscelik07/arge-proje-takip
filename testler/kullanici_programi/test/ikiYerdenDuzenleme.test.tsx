// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { tedarikSatiriEkle, type TedarikVerisi } from '@arge/veri'
import type { ArgeKopru, BilgiDosyalari } from '../../../kullanici_programi/src/kopru'
import { BilgilerSekmesi } from '../../../kullanici_programi/src/renderer/src/BilgilerSekmesi'
import { TedarikSekmesi } from '../../../kullanici_programi/src/renderer/src/TedarikSekmesi'
import { bas, bekle, degisiklik, dosyalar, hucreler, Sahne, sahne, satirlar, yaz, yazilar } from './yardimci/kartSahnesi'

// F2-57: İki yerden düzenlenen bilgiler (TASARIM.md aynı adlı bölüm). İki sekme yan yana gösterilir. Veriler uydurmadır.
beforeEach(() => {
  degisiklik.mockClear()
  HTMLElement.prototype.scrollIntoView = vi.fn()
  ;(window as unknown as { arge: Partial<ArgeKopru> }).arge = { filtreSecenekleri: async () => ({ turler: [], kisiler: [], roller: { formulasyon_sorumlusu: [], analitik_sorumlusu: [], analist: [] } }) }
})
afterEach(() => {
  cleanup()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})

describe('referans ürünün sipariş durumu (F2-57)', () => {
  const goster = (ilk: BilgiDosyalari, acik = true) =>
    render(
      <Sahne ilk={ilk} acik={acik}>
        {(g, degistir) => (
          <>
            <BilgilerSekmesi bolumler={g.bolumler} degistir={degistir} />
            <TedarikSekmesi veri={g.tedarik} degistir={degistir} />
          </>
        )}
      </Sahne>
    )
  const urunler = (): HTMLElement[] => satirlar('Referans ürünler')
  const siparisler = (): HTMLElement[] => satirlar('Tedarik')
  const durumlar = (satir: HTMLElement): string[] => [...hucreler(satir)[2].querySelectorAll(':scope > span > span')].map((s) => s.textContent!)
  const urunEkle = async (ad: string): Promise<void> => {
    await bas(screen.getByRole('button', { name: 'Referans Ürün Bilgileri: satır ekle' }))
    await yaz(ad)
  }
  const durumYaz = async (satir: HTMLElement, deger: string): Promise<void> => {
    fireEvent.doubleClick(hucreler(satir)[2])
    await yaz(deger)
  }

  it('Bitti: siparişsiz üründe durum seçilince Tedarik\'te bağlı tek satır açılıyor; iki yönde de değişiklik ötekinde görünüyor', async () => {
    goster(dosyalar())
    await urunEkle('Ürün X')
    expect(yazilar(urunler()[0])[2]).toBe('—')
    fireEvent.doubleClick(hucreler(urunler()[0])[2])
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Sipariş edilecek', 'Sipariş edildi', 'Temin edildi', 'İptal'])
    await bas(screen.getByRole('option', { name: 'Sipariş edildi' }))
    expect(siparisler().map((s) => [yazilar(s)[0], yazilar(s)[1], yazilar(s)[9]])).toEqual([['Referans ürün', 'Ürün X', 'Sipariş edildi']])
    // Tedarik → Bilgiler
    fireEvent.doubleClick(hucreler(siparisler()[0])[6])
    await yaz('20.12.2026')
    fireEvent.doubleClick(hucreler(siparisler()[0])[9])
    await yaz('Temin edildi')
    expect(yazilar(urunler()[0])[2]).toBe('Temin edildi20.12.2026')
    // Bilgiler → Tedarik; yeni satır açılmıyor
    await durumYaz(urunler()[0], 'Kargoda')
    expect(siparisler().map((s) => yazilar(s)[9])).toEqual(['Kargoda'])
    expect(screen.getByText('Tarih, miktar, lot ve SKT Tedarik sekmesinde girilir.')).toBeTruthy()
    expect(screen.queryByText(/Tedarik'ten/)).toBeNull()
  })

  it('Birden çok siparişte çift tıklanan siparişin durumu değişiyor; durumu boş kayıt "Durum girilmedi" ve yeni satır açılmıyor', async () => {
    const ilk = dosyalar()
    goster(ilk)
    await urunEkle('Ürün X')
    const urun = Object.keys((sahne.son.referans.veri as { bilgiBolumleri: { referans: { tablolar: { referans_urunler: { satirlar: object } } } } }).bilgiBolumleri.referans.tablolar.referans_urunler.satirlar)[0]
    let tedarik: unknown = {}
    for (const s of [{ siparis_tarihi: '2026-12-01' }, { siparis_tarihi: '2026-11-01' }]) tedarik = tedarikSatiriEkle(tedarik, { kategori: 'referans_urun', ...s }).veri
    const kayitlar = Object.values((tedarik as TedarikVerisi).satirlar)
    for (const s of kayitlar) s.referans_urun = urun
    kayitlar[1].durum = { metin: '', elle: false }
    const referans = sahne.son.referans
    cleanup()
    goster({ ...dosyalar(), referans, tedarik: { ...ilk.tedarik, veri: tedarik } })
    expect(durumlar(urunler()[0])).toEqual(['Sipariş edildi', 'Durum girilmedi'])
    const ikinci = screen.getByText('Durum girilmedi')
    fireEvent.mouseDown(ikinci)
    fireEvent.mouseUp(ikinci)
    fireEvent.doubleClick(ikinci)
    expect((screen.getByRole('combobox') as HTMLInputElement).value).toBe('')
    expect(durumlar(urunler()[0])[0]).toBe('Sipariş edildi') // öteki sipariş yerinde
    await yaz('İptal')
    expect(durumlar(urunler()[0])).toEqual(['Sipariş edildi', 'İptal'])
    expect(siparisler().map((s) => yazilar(s)[9])).toEqual(['Sipariş edildi', 'İptal'])
  })

  it('Yeni ürün satırında ilk doldurulan hücre durumsa ürün ve sipariş birlikte açılıyor, satır kaybolmuyor', async () => {
    goster(dosyalar())
    await bas(screen.getByRole('button', { name: 'Referans Ürün Bilgileri: satır ekle' }))
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Referans ürün' }), { key: 'Escape' })
    await bekle()
    await durumYaz(urunler()[0], 'Sipariş edildi')
    expect([urunler().length, siparisler().length]).toEqual([1, 1])
    fireEvent.doubleClick(hucreler(urunler()[0])[0])
    await yaz('Ürün Y')
    expect(yazilar(siparisler()[0])[1]).toBe('Ürün Y')
  })

  it('Bakımda hücre düzenlenemiyor', async () => {
    goster(dosyalar(), false)
    expect(screen.queryByRole('button', { name: /satır ekle/ })).toBeNull()
  })
})
