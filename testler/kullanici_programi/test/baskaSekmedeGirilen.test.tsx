// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { kartIslemiUygula, type KartIslemi } from '@arge/veri'
import type { BilgiDosyalari } from '../../../kullanici_programi/src/kopru'
import { ctrlZ, GUN, kart, kartiGoster, kopruKur, seciliSekme, sekmeAc } from './yardimci/kart'
import { bas, dosyalar, hucreler, menuden, satirlar, yaz, yazilar } from './yardimci/kartSahnesi'

// F2-65: Başka sekmede girilen bilgiler (TASARIM.md aynı adlı bölüm). Kartın tamamıyla denenir. Veriler uydurmadır.
beforeEach(() => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
})
afterEach(() => {
  cleanup()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})

// 0.1.2'deki gibi, Bilgiler'den eklenmiş kayıtlar.
function kur(...islemler: KartIslemi[]): BilgiDosyalari {
  const d = dosyalar({ dokumanlar: { dokumanlar: {} } })
  for (const islem of islemler) {
    const s = kartIslemiUygula(Object.fromEntries(Object.entries(d).map(([ad, x]) => [ad, x.veri])), islem, GUN)
    if ('hata' in s) throw new Error(s.hata)
    for (const [ad, veri] of Object.entries(s.degisen)) d[ad] = { ...d[ad], veri }
  }
  return d
}
const ac = async (d: BilgiDosyalari, duzenlemeAcik = true): Promise<void> => {
  kopruKur(d)
  await kartiGoster(duzenlemeAcik)
}
const bolum = (ad: string): HTMLElement => screen.getByRole('region', { name: ad })
const pencere = (): HTMLElement => screen.getByRole('dialog')
const pencerede = (ad: string): HTMLButtonElement => within(pencere()).getByRole('button', { name: ad }) as HTMLButtonElement
const alan = (ad: string): HTMLInputElement => within(pencere()).getByLabelText(ad) as HTMLInputElement
const gir = (ad: string, deger: string): void => void fireEvent.change(alan(ad), { target: { value: deger } })

// Bölümde ekleme düğmesi, satır menüsü, tutamaç ve hücre düzenleme yok; bölümün "⋯" menüsünde ad ve taşıma var.
async function saltOkunur(ad: string, tablo: string): Promise<void> {
  const b = within(bolum(ad))
  expect(b.queryByRole('button', { name: /ekle/i })).toBeNull()
  expect(b.queryByRole('button', { name: /satır: işlemler|taşı/ })).toBeNull()
  for (const h of hucreler(satirlar(tablo)[0])) {
    fireEvent.doubleClick(h)
    expect([b.queryByRole('textbox'), b.queryByRole('combobox')]).toEqual([null, null])
  }
  fireEvent.click(b.getByRole('button', { name: `${ad}: bölüm işlemleri` }))
  const soluk = (m: string): string | null => screen.getAllByRole('menuitem').find((x) => x.textContent === m)!.getAttribute('aria-disabled')
  expect([soluk('Yeniden adlandır'), soluk('Yukarı taşı'), soluk('Aşağı taşı'), soluk('Sil')].map((x) => x === 'true')).toEqual([false, false, false, true])
  fireEvent.click(b.getByRole('button', { name: `${ad}: bölüm işlemleri` }))
}
const kayitlar = (): string[] => (kart.degisiklik.mock.calls as unknown as [{ bolum: string }][]).map(([d]) => d.bolum)

describe('referans ürün yalnızca Tedarik\'ten (F2-65)', () => {
  const REFERANS = 'Referans Ürün Bilgileri'
  const urunler = (): string[][] => satirlar('Referans ürünler').map((s) => yazilar(s))
  const siparisler = (): HTMLElement[] => satirlar('Tedarik')
  const urun = (satir: string, ad: string, ek: Record<string, string> = {}): KartIslemi[] => {
    const yer = { tur: 'bilgi', bolum: 'referans', tablo: 'referans_urunler' } as const
    return [{ tur: 'satirEkle', yer, satir, sutun: 'referans_urun', deger: ad }, ...Object.entries(ek).map(([sutun, deger]): KartIslemi => ({ tur: 'satirDeger', yer, satir, sutun, deger }))]
  }
  const siparis = (satir: string, urunu?: string): KartIslemi[] => [
    { tur: 'satirEkle', yer: { tur: 'tedarik' }, satir, sutun: 'kategori', deger: 'referans_urun' },
    ...(urunu === undefined ? [] : [{ tur: 'referansBagla', satir, urun: urunu } as const])
  ]

  it('Bitti: Tedarik\'ten eklenen ürün bütün bilgileriyle Bilgiler\'de; orada düzenlenemiyor; sekmenin adı o sekmeyi açıyor', async () => {
    await ac(kur())
    expect(bolum(REFERANS).textContent).toContain('Bu bilgiler Tedarik sekmesinde girilir.')
    await bas(within(bolum(REFERANS)).getByRole('button', { name: 'Tedarik' }))
    expect(seciliSekme()).toBe('Tedarik')
    await bas(screen.getByRole('button', { name: '+ Sipariş ekle' }))
    await yaz('Referans ürün')
    await bas(screen.getByRole('option', { name: '+ Yeni referans ürün' }))
    expect(within(pencere()).getAllByRole('textbox').map((k) => within(pencere()).getByText((_, o) => o?.getAttribute('for') === k.id).textContent)).toEqual(['Ürün adı', 'Doz / form', 'Açıklama'])
    gir('Doz / form', '10 mg film tablet')
    expect(pencerede('Ekle').disabled).toBe(true) // ürün adı zorunlu
    gir('Ürün adı', 'Ürün X')
    gir('Açıklama', 'İki seri')
    await bas(pencerede('Ekle'))
    expect(yazilar(siparisler()[0]).slice(0, 2)).toEqual(['Referans ürün', 'Ürün X'])
    expect(yazilar(siparisler()[0])[9]).toBe('Sipariş edilecek') // sipariş verilmeden de satır açılır
    await sekmeAc('Bilgiler')
    expect(urunler()).toEqual([['Ürün X', '10 mg film tablet', 'Sipariş edilecek', 'İki seri']])
    await saltOkunur(REFERANS, 'Referans ürünler')
    expect(within(bolum(REFERANS)).queryByRole('button', { name: 'Sil' })).toBeNull() // siparişi var
    // Tedarik'te değişen durum ve tarihler
    await sekmeAc('Tedarik')
    fireEvent.doubleClick(hucreler(siparisler()[0])[6])
    await yaz('20.12.2026')
    await sekmeAc('Bilgiler')
    expect(urunler()[0][2]).toBe('Temin edildi20.12.2026')
    // Bölüm yeniden adlandırılınca da salt okunur
    await menuden(bolum(REFERANS), `${REFERANS}: bölüm işlemleri`, 'Yeniden adlandır')
    fireEvent.change(within(pencere()).getByRole('textbox'), { target: { value: 'Orijinal ürün' } })
    await bas(pencerede('Kaydet'))
    await saltOkunur('Orijinal ürün', 'Referans ürünler')
  })

  it('Kalem: bağlı satırda pencere dolu açılıyor; yalnızca değişen bilgi yazılıyor; ortak ürün iki siparişte de değişiyor; Ctrl+Z geri alıyor', async () => {
    await ac(kur(...urun('c0000001', 'Ürün X', { doz_form: '10 mg' }), ...siparis('e0000001', 'c0000001'), ...siparis('e0000002', 'c0000001'), ...siparis('e0000003')))
    await sekmeAc('Tedarik')
    const kalem = (i: number): HTMLElement | null => within(siparisler()[i]).queryByRole('button', { name: /ürün bilgisini düzenle/ })
    expect(kalem(2)).toBeNull() // ürün seçilmedi
    await bas(kalem(1)!)
    expect([alan('Ürün adı').value, alan('Doz / form').value, alan('Açıklama').value, pencerede('Kaydet').disabled]).toEqual(['Ürün X', '10 mg', '', true])
    expect(pencere().textContent).toContain('Bu bilgi 2 siparişte ortaktır.')
    gir('Ürün adı', ' ')
    expect(pencerede('Kaydet').disabled).toBe(true)
    gir('Ürün adı', 'Ürün Z')
    await bas(pencerede('Kaydet'))
    expect(kayitlar()).toEqual(['referans'])
    expect(siparisler().map((s) => yazilar(s)[1])).toEqual(['Ürün Z', 'Ürün Z', '—'])
    await sekmeAc('Bilgiler')
    expect(urunler().map((u) => u.slice(0, 2))).toEqual([['Ürün Z', '10 mg']])
    await ctrlZ()
    expect(seciliSekme()).toBe('Tedarik')
    expect(siparisler().map((s) => yazilar(s)[1])).toEqual(['Ürün X', 'Ürün X', '—'])
    // Tek siparişe bağlıyken ortak yazısı yok
    await menuden(siparisler()[1], /satır: işlemler/, 'Sil')
    await bas(pencerede('Sil'))
    await bas(kalem(0)!)
    expect(pencere().textContent).not.toContain('ortaktır')
  })

  it('Bitti: 0.1.2\'de eklenmiş bağsız ürün kaybolmuyor; Tedarik\'teki listeden yeniden bağlanıyor', async () => {
    await ac(kur(...urun('c0000001', 'Ürün X', { doz_form: '10 mg', aciklama: 'Eski kayıt' }), ...siparis('e0000001')))
    expect(urunler()).toEqual([['Ürün X', '10 mg', '—', 'Eski kayıt', 'Sil']])
    await saltOkunur(REFERANS, 'Referans ürünler')
    await sekmeAc('Tedarik')
    fireEvent.doubleClick(hucreler(siparisler()[0])[1])
    await bas(screen.getByRole('option', { name: 'Ürün X' }))
    await sekmeAc('Bilgiler')
    expect(urunler()).toEqual([['Ürün X', '10 mg', 'Sipariş edilecek', 'Eski kayıt']]) // "Sil" de kalktı
    // Sipariş silinince ürün kaydı duruyor
    await sekmeAc('Tedarik')
    await menuden(siparisler()[0], /satır: işlemler/, 'Sil')
    await bas(pencerede('Sil'))
    await sekmeAc('Bilgiler')
    expect(urunler()).toEqual([['Ürün X', '10 mg', '—', 'Eski kayıt', 'Sil']])
  })

  it('"Sil" yalnızca bağsız üründe; onay soruluyor; Ctrl+Z satırı geri getiriyor; bakımda düğme yok', async () => {
    const d = kur(...urun('c0000001', 'Ürün X'), ...urun('c0000002', 'Ürün Y'), ...siparis('e0000001', 'c0000001'))
    await ac(d)
    const dugmeler = (): (boolean | null)[] => satirlar('Referans ürünler').map((s) => within(s).queryByRole('button', { name: 'Sil' }) !== null)
    expect(dugmeler()).toEqual([false, true])
    const sil = (): Promise<void> => bas(within(satirlar('Referans ürünler')[1]).getByRole('button', { name: 'Sil' }))
    await sil()
    expect(pencere().textContent).toContain('"Ürün Y" silinecek. Silinen bilgi geçmişte durur.')
    await bas(pencerede('Vazgeç'))
    expect(kart.degisiklik).not.toHaveBeenCalled()
    await sil()
    await bas(pencerede('Sil'))
    expect(urunler().map((u) => u[0])).toEqual(['Ürün X'])
    await sekmeAc('Görevler')
    await ctrlZ()
    expect(seciliSekme()).toBe('Bilgiler')
    expect(urunler().map((u) => u[0])).toEqual(['Ürün X', 'Ürün Y'])
    cleanup()
    await ac(d, false)
    expect(dugmeler()).toEqual([false, false])
    await bas(within(bolum(REFERANS)).getByRole('button', { name: 'Tedarik' })) // bağlantı bakımda da çalışır
    expect(within(siparisler()[0]).queryByRole('button')).toBeNull()
  })
})
