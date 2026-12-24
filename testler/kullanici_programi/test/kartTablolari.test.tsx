// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { kartBilgiBolumleri, tedarikSatiriEkle } from '@arge/veri'
import type { ArgeKopru, BilgiDosyalari } from '../../../kullanici_programi/src/kopru'
import { BilgilerSekmesi } from '../../../kullanici_programi/src/renderer/src/BilgilerSekmesi'
import { bas, bekle, degisiklik, dosyalar, menuden, Sahne, sahne, satirlar, yaz, yazilar } from './yardimci/kartSahnesi'

// F2-36: Bilgiler sekmesindeki tablolar ve açıklama kutuları.
const goster = (ilk: BilgiDosyalari, acik = true) => render(<Sahne ilk={ilk} acik={acik}>{(g, degistir) => <BilgilerSekmesi bolumler={g.bolumler} degistir={degistir} />}</Sahne>)
const ekle = (bolum: string): Promise<void> => bas(screen.getByRole('button', { name: `${bolum}: satır ekle` }))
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
  it('Bitti: "+" ile açılan satır ilk değerle kaydediliyor; hücre düzenleniyor; listeden ve serbest değer', async () => {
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

  it('Bitti: DMF hücresinde "Yok" seçilince belge bilgisi görünmüyor, yeniden "Var" seçilince geri geliyor', async () => {
    goster(dosyalar())
    await ekle('DMF / CEP Bilgileri')
    await yaz('Üretici A')
    const uretici = (): HTMLElement => satirlar('Üreticiler')[0]
    const varYok = async (deger: string, belgeyle = false): Promise<void> => {
      fireEvent.doubleClick(within(uretici()).getAllByRole('gridcell')[1])
      const secim = screen.getByRole('combobox', { name: /Var \/ Yok/ })
      fireEvent.change(secim, { target: { value: deger } })
      if (belgeyle) {
        fireEvent.change(screen.getByRole('textbox', { name: /Belge no/ }), { target: { value: 'A-DMF-07' } })
        fireEvent.change(screen.getByRole('textbox', { name: /Versiyon/ }), { target: { value: 'v2' } })
      }
      fireEvent.keyDown(secim, { key: 'Enter' })
      await bekle()
    }
    await varYok('Var', true)
    expect(yazilar(uretici())[1]).toBe('Var · A-DMF-07 / v2')
    await varYok('Yok')
    expect(yazilar(uretici())[1]).toBe('Yok')
    await varYok('Var')
    expect(yazilar(uretici())[1]).toBe('Var · A-DMF-07 / v2')
    fireEvent.doubleClick(within(uretici()).getAllByRole('gridcell')[2])
    expect(screen.queryByRole('textbox', { name: /Versiyon/ })).toBeNull() // CEP'te versiyon yok
  })

  it('Birim formül tablosunun altındaki "+ Satır ekle" satır açıyor', async () => {
    goster(dosyalar())
    await bas(screen.getByRole('button', { name: '+ Satır ekle' }))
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
    act(() => screen.getByRole('button', { name: `${GRLS}: satır ekle` }).focus())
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

  it('Bitti: referans ürünün siparişi Tedarik\'ten geliyor ve burada düzenlenemiyor; silme onayında bağlı sipariş sayısı', async () => {
    const ilk = dosyalar()
    goster(ilk)
    await ekle('Referans Ürün Bilgileri')
    await yaz('Ürün X')
    const [satir] = kartBilgiBolumleri({ referans: sahne.son.referans.veri }).flatMap((b) => b.tablolar.flatMap((t) => t.satirlar))
    cleanup()
    const t = tedarikSatiriEkle({}, { kategori: 'referans_urun', siparis_tarihi: '2026-09-01', gelis_tarihi: '2026-10-05', skt: '2029-06' })
    t.veri.satirlar[t.kimlik].referans_urun = satir.kimlik
    goster({ ...sahne.son, tedarik: { dayanak: 'tedarik_r1_00000000.dat', veri: t.veri } })
    const hucre = within(satirlar('Referans ürünler')[0]).getAllByRole('gridcell').find((h) => h.textContent!.includes('Temin edildi'))!
    expect(hucre.textContent).toBe('Temin edildi05.10.2026 · SKT 06.2029')
    fireEvent.doubleClick(hucre)
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByRole('combobox')).toBeNull()
    await satirMenusu(satirlar('Referans ürünler')[0], 'Sil')
    expect(screen.getByRole('dialog').textContent).toContain('Bu ürüne bağlı 1 sipariş var.')
  })

  it('Bakımda ya da güncelleme gerekirken satır eklenemiyor, düzenlenemiyor ve menü yok', async () => {
    goster(dosyalar())
    await ekle(GRLS)
    await yaz('Üretici K')
    cleanup()
    goster(sahne.son, false)
    expect(screen.queryByRole('button', { name: /satır ekle|işlemleri/ })).toBeNull()
    fireEvent.doubleClick(within(satirlar('Alternatif kaynaklar')[0]).getAllByRole('gridcell')[0])
    expect(screen.queryByRole('textbox')).toBeNull()
  })
})

describe('açıklama kutuları (F2-36)', () => {
  const kutuYaz = async (ad: string, metin: string): Promise<void> => {
    fireEvent.click(within(screen.getByRole('region', { name: ad })).getByRole('button', { name: new RegExp(`^${ad}: (?!alan)`) }))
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
