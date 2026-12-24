// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { kartIslemiUygula, type KartIslemi } from '@arge/veri'
import type { BilgiDosyalari } from '../../../kullanici_programi/src/kopru'
import { EtkinMaddeSekmesi } from '../../../kullanici_programi/src/renderer/src/EtkinMaddeSekmesi'
import { TedarikSekmesi } from '../../../kullanici_programi/src/renderer/src/TedarikSekmesi'
import { bas, bekle, degisiklik, dosyalar, hucreler, menuden, Sahne, satirlar, yaz, yazilar } from './yardimci/kartSahnesi'

// F2-37, F2-38: Etkin Madde ve Tedarik sekmeleri. Veriler uydurmadır.
const DMF = { tur: 'bilgi', bolum: 'dmf_cep', tablo: 'ureticiler' } as const
const REFERANS = { tur: 'bilgi', bolum: 'referans', tablo: 'referans_urunler' } as const
// Kartın ilk verisi: işlemler sırayla uygulanır.
function kur(...islemler: ((eklenen: string[]) => KartIslemi)[]): BilgiDosyalari {
  const d = dosyalar()
  const eklenen: string[] = []
  for (const f of islemler) {
    const s = kartIslemiUygula(Object.fromEntries(Object.entries(d).map(([ad, x]) => [ad, x.veri])), f(eklenen), new Date(2026, 11, 1))
    if ('hata' in s) throw new Error(s.hata)
    for (const [ad, veri] of Object.entries(s.degisen)) d[ad] = { ...d[ad], veri }
    eklenen.push(s.eklenen ?? '')
  }
  return d
}
const dugme = (ad: string | RegExp): HTMLElement => screen.getByRole('button', { name: ad })
const pencere = (): HTMLElement => screen.getByRole('dialog')
const pencerede = (ad: string): HTMLButtonElement => within(pencere()).getByRole('button', { name: ad }) as HTMLButtonElement
const girdi = (etiket: string, deger: string): void => void fireEvent.change(within(pencere()).getByLabelText(etiket), { target: { value: deger } })
// Sayı + birim kutusunun sayısını yazıp bitirir.
const sayiYaz = async (deger: string): Promise<void> => {
  const kutu = screen.getByRole('textbox')
  fireEvent.change(kutu, { target: { value: deger } })
  fireEvent.keyDown(kutu, { key: 'Enter' })
  await bekle()
}
const duzenle = async (satir: HTMLElement, sutun: number, deger: string): Promise<void> => {
  fireEvent.doubleClick(hucreler(satir)[sutun])
  await yaz(deger)
}

beforeEach(() => void degisiklik.mockClear())
afterEach(cleanup)

describe('Etkin Madde sekmesi (F2-37)', () => {
  const goster = (ilk: BilgiDosyalari, acik = true) => render(<Sahne ilk={ilk} acik={acik}>{(g, degistir) => <EtkinMaddeSekmesi veri={g.etkinMadde} degistir={degistir} />}</Sahne>)
  const menseili = (): BilgiDosyalari =>
    kur(
      () => ({ tur: 'satirEkle', yer: DMF, satir: 'b0000001', sutun: 'uretici', deger: 'Üretici A' }),
      () => ({ tur: 'etkinMaddeEkle', ad: 'Madde A' }),
      (e) => ({ tur: 'menseiEkle', etkinMadde: e[1], uretici: { satir: 'b0000001' }, ulke: 'Hindistan' })
    )
  const lotlar = (): HTMLElement[] => satirlar('Üretici A: siparişler ve lotlar')

  it('Bitti: "+ Etkin madde ekle" yalnızca API adını soruyor (zorunlu); "+ Menşei ekle" üretici ve ülke soruyor', async () => {
    goster(kur(() => ({ tur: 'satirEkle', yer: DMF, satir: 'b0000001', sutun: 'uretici', deger: 'Üretici A' })))
    await bas(dugme('+ Etkin madde ekle'))
    expect(within(pencere()).getAllByRole('textbox')).toHaveLength(1)
    expect(pencerede('Ekle').disabled).toBe(true)
    girdi('API adı', 'Madde A')
    await bas(pencerede('Ekle'))
    expect(screen.getByRole('heading', { level: 2, name: 'Madde A' })).toBeTruthy()
    for (const [uretici, ulke] of [['Üretici A', 'Hindistan'], ['Üretici Z', '']]) {
      await bas(dugme('+ Menşei ekle'))
      expect(pencerede('Ekle').disabled).toBe(true)
      girdi('Üretici', uretici)
      girdi('Ülke', ulke)
      await bas(pencerede('Ekle'))
    }
    // Tablodaki üretici bağlanır: adı burada düzenlenmez. Serbest yazılan bağlanmaz: adı yerinde düzenlenir.
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Üretici A·Hindistan', 'Üretici Z·—'])
    expect(screen.getAllByRole('button', { name: /^Üretici: / }).map((b) => b.textContent)).toEqual(['Üretici Z'])
    await bas(dugme('Üretici: Üretici Z'))
    await yaz('Üretici Y')
    await bas(screen.getAllByRole('button', { name: /^Ülke: / })[1])
    await yaz('Çin')
    expect(screen.getAllByRole('heading', { level: 3 })[1].textContent).toBe('Üretici Y·Çin')
  })

  it('Bitti: geliş tarihi girilince satır "Temin edildi"; üst satırdaki sayılar; boş yeni satır kaydedilmiyor', async () => {
    goster(menseili())
    await bas(dugme('+ Sipariş / lot ekle'))
    expect(degisiklik).not.toHaveBeenCalled()
    await yaz('L001')
    expect(yazilar(lotlar()[0]).slice(0, 2)).toEqual(['L001', 'Sipariş edilecek'])
    await duzenle(lotlar()[0], 5, '26.06.2026')
    await duzenle(lotlar()[0], 8, '14,8')
    expect(yazilar(lotlar()[0])).toEqual(['L001', 'Temin edildi', '—', '—', '—', '26.06.2026', '—', '—', '14,8', '—', '—'])
    expect(screen.getByText('1 etkin madde · 1 menşei · 1 lot, 0 bekleyen sipariş · PSD değerleri µm')).toBeTruthy()
    const once = degisiklik.mock.calls.length
    await bas(dugme('+ Sipariş / lot ekle'))
    expect(lotlar()).toHaveLength(2)
    dugme('+ Etkin madde ekle').focus()
    await bas(dugme('+ Etkin madde ekle'))
    expect(lotlar()).toHaveLength(1)
    expect(degisiklik).toHaveBeenCalledTimes(once)
  })

  it('Bitti: miktar, SKT ve hedef PSD girilebiliyor; toplam gelen; "KG" yazılınca "kg"', async () => {
    goster(menseili())
    await bas(dugme('+ Sipariş / lot ekle'))
    await yaz('L001')
    fireEvent.doubleClick(hucreler(lotlar()[0])[2])
    const grup = screen.getByRole('group', { name: /Sipariş \/ gelen miktar/ })
    for (const [ad, deger] of [['Sipariş miktarı', '5'], ['Sipariş miktarı: birim', 'KG'], ['Gelen miktarı', '4,5']]) fireEvent.change(within(grup).getByLabelText(ad), { target: { value: deger } })
    fireEvent.keyDown(within(grup).getByLabelText('Gelen miktarı'), { key: 'Enter' })
    await duzenle(lotlar()[0], 6, '06.2029')
    expect(yazilar(lotlar()[0]).slice(0, 7)).toEqual(['L001', 'Sipariş edilecek', '5 kg / 4,5 kg', '—', '—', '—', '06.2029'])
    expect(screen.getByRole('region', { name: 'Menşei: Üretici A' }).textContent).toContain('Toplam gelen 4,5 kg')
    await bas(dugme(/^Hedef PSD/))
    for (const [ad, deger] of [['D10', '≤ 5'], ['D90', '≤ 45']]) fireEvent.change(screen.getByRole('textbox', { name: ad }), { target: { value: deger } })
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'D90' }), { key: 'Enter' })
    await bekle()
    expect(dugme(/^Hedef PSD/).textContent).toBe('≤ 5 · — · ≤ 45')
  })

  it('Bitti: DMF / CEP etiketi bağlı satırdan geliyor; etikete basınca bağ kaldırılıyor, kuruluyor; tablo boşsa yazı', async () => {
    const ilk = menseili()
    const s = kartIslemiUygula({ dmf_cep: ilk.dmf_cep.veri }, { tur: 'satirDeger', yer: DMF, satir: 'b0000001', sutun: 'dmf', deger: { durum: 'Var', belge_no: 'A-DMF-07', versiyon: 'v2' } }, new Date())
    if ('hata' in s) throw new Error(s.hata)
    goster({ ...ilk, dmf_cep: { ...ilk.dmf_cep, veri: s.degisen.dmf_cep } })
    expect(dugme(/^DMF/).textContent).toBe('DMF: Var · v2')
    expect(dugme(/^CEP/).textContent).toBe('CEP: —')
    await bas(dugme(/^DMF/))
    expect(within(pencere()).getAllByRole('radio').map((r) => [r.closest('label')!.textContent, (r as HTMLInputElement).checked])).toEqual([['Üretici AA-DMF-07', true], ['Bağ yok', false]])
    expect(pencerede('Kaydet').disabled).toBe(true)
    fireEvent.click(within(pencere()).getByRole('radio', { name: 'Bağ yok' }))
    await bas(pencerede('Kaydet'))
    await bas(dugme('DMF/CEP: girilmedi'))
    fireEvent.click(within(pencere()).getAllByRole('radio')[0])
    await bas(pencerede('Kaydet'))
    expect(dugme(/^DMF/).textContent).toBe('DMF: Var · v2')
    cleanup()
    goster(kur(() => ({ tur: 'etkinMaddeEkle', ad: 'Madde A' }), (e) => ({ tur: 'menseiEkle', etkinMadde: e[0], uretici: { ad: 'Üretici Z' }, ulke: null })))
    await bas(dugme('DMF/CEP: girilmedi'))
    expect(pencere().textContent).toContain('Önce Bilgiler › DMF / CEP tablosuna üretici ekleyin.')
  })

  it('Menşei kartı daraltılıp genişletiliyor; "+ Sipariş / lot ekle" daralmış kartı açıyor', async () => {
    goster(menseili())
    await bas(dugme('Üretici A menşeini daralt'))
    expect(screen.queryByRole('grid')).toBeNull()
    await bas(dugme('+ Sipariş / lot ekle'))
    expect(lotlar()).toHaveLength(1)
  })

  it('Bitti: dört satır işlemi kaydediliyor; lotu olan kartın onayında lot sayısı', async () => {
    goster(menseili())
    for (const [i, lot] of ['L001', 'L002'].entries()) {
      await bas(dugme('+ Sipariş / lot ekle'))
      await yaz(lot)
      if (i === 0) await duzenle(lotlar()[0], 5, '26.06.2026')
    }
    const adlar = (): string[] => lotlar().map((s) => yazilar(s)[0])
    await menuden(lotlar()[0], /satır: işlemler/, 'Çoğalt')
    expect(adlar()).toEqual(['L001', 'L001', 'L002'])
    await menuden(lotlar()[2], /satır: işlemler/, 'Yukarı taşı')
    expect(adlar()).toEqual(['L001', 'L002', 'L001'])
    await menuden(lotlar()[1], /satır: işlemler/, 'Aşağı taşı')
    await menuden(lotlar()[0], /satır: işlemler/, 'Sil')
    expect(pencere().textContent).toContain('"L001" lotu silinecek.')
    await bas(pencerede('Sil'))
    expect(adlar()).toEqual(['L001', 'L002'])
    await menuden(document.body, 'Üretici A: menşei işlemleri', 'Sil')
    expect(pencere().textContent).toContain('İçindeki 1 lot, 1 sipariş de silinecek.')
    await bas(pencerede('Vazgeç'))
    await menuden(document.body, 'Madde A: etkin madde işlemleri', 'Sil')
    expect(pencere().textContent).toContain('İçindeki 1 menşei, 1 lot, 1 sipariş de silinecek.')
    await bas(pencerede('Sil'))
    expect(screen.getByText('Henüz etkin madde yok.')).toBeTruthy()
  })

  it('Bakımda ekleme düğmeleri ve menüler yok; değerler salt okunur', () => {
    goster(menseili(), false)
    expect(screen.queryByRole('button', { name: /ekle|işlemleri|^Ülke|DMF/ })).toBeNull()
  })
})

describe('Tedarik sekmesi (F2-38)', () => {
  const goster = (ilk: BilgiDosyalari, acik = true) => render(<Sahne ilk={ilk} acik={acik}>{(g, degistir) => <TedarikSekmesi veri={g.tedarik} degistir={degistir} />}</Sahne>)
  const siparisler = (): HTMLElement[] => satirlar('Tedarik')
  const urunlu = (): BilgiDosyalari => kur(() => ({ tur: 'satirEkle', yer: REFERANS, satir: 'c0000001', sutun: 'referans_urun', deger: 'Ürün X' }))
  const siparisEkle = async (ad: string): Promise<void> => {
    await bas(dugme('+ Sipariş ekle'))
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Kategori' }), { key: 'Escape' }) // kategori boş bırakıldı
    await bekle()
    await duzenle(siparisler().at(-1)!, 1, ad)
  }
  const malzeme = (): string => yazilar(siparisler()[0])[1]

  it('Bitti: satır ve yeni kategori kaydediliyor; "+ Kategori ekle" yalnızca ad soruyor, aynı ad yeniden verilemiyor', async () => {
    goster(dosyalar())
    await siparisEkle('Malzeme 1')
    expect(yazilar(siparisler()[0])).toEqual(['—', 'Malzeme 1', '—', '—', '—', '—', '—', '—', '—', 'Sipariş edilecek', ''])
    await bas(dugme('+ Kategori ekle'))
    expect(within(pencere()).getAllByRole('textbox')).toHaveLength(1)
    girdi('Kategori adı', 'REFERANS ÜRÜN')
    expect(pencerede('Ekle').disabled).toBe(true)
    expect(pencere().textContent).toContain('Bu kategori zaten var. Satır ekleyip Kategori hücresinden seçin.')
    girdi('Kategori adı', 'Ambalaj')
    await bas(pencerede('Ekle'))
    await duzenle(siparisler()[0], 0, 'ambalaj')
    expect(yazilar(siparisler()[0])[0]).toBe('Ambalaj')
  })

  it('Bitti (F2-56): Kategori ilk sütun; yeni satırda kategori listesi açık geliyor, seçilince Malzeme / madde kutusu açılıyor', async () => {
    goster(urunlu())
    const sutunlar = screen.getAllByRole('columnheader').map((b) => b.textContent).filter((m) => m !== '')
    expect(sutunlar.slice(0, 3)).toEqual(['Kategori', 'Malzeme / madde', 'Sipariş miktarı'])
    await bas(dugme('+ Sipariş ekle'))
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Yardımcı madde', 'Referans ürün', 'Referans standart', 'Kolon', 'Reaktif', 'İmpürite', 'Diğer'])
    await bas(screen.getByRole('option', { name: 'Kolon' }))
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Malzeme / madde' }))
    await yaz('C18')
    expect(yazilar(siparisler()[0]).slice(0, 2)).toEqual(['Kolon', 'C18'])
    // Klavyeyle; "Referans ürün" seçilince malzeme kutusu ürün listesidir. Sonra kategori yine düzenlenebilir.
    await bas(dugme(/Satır ekle$/))
    await yaz('Referans ürün')
    expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Malzeme / madde' }))
    await bas(screen.getByRole('option', { name: 'Ürün X' }))
    expect(yazilar(siparisler()[1]).slice(0, 2)).toEqual(['Referans ürün', 'Ürün X'])
    await duzenle(siparisler()[1], 0, 'Diğer')
    expect(yazilar(siparisler()[1]).slice(0, 2)).toEqual(['Diğer', 'Ürün X'])
    expect(screen.queryByRole('textbox')).toBeNull() // var olan satırda malzeme kutusu kendiliğinden açılmıyor
  })

  it('Bitti: tarih girilince durum değişiyor; elle yazılan durum korunuyor; üst satırdaki sayılar', async () => {
    goster(dosyalar())
    await siparisEkle('Malzeme 1')
    await duzenle(siparisler()[0], 4, '01.12.2026')
    expect(yazilar(siparisler()[0])[9]).toBe('Sipariş edildi')
    expect(screen.getByText('1 sipariş · 0 temin edildi · 1 bekleniyor · istenen kadar satır açılabilir')).toBeTruthy()
    fireEvent.doubleClick(hucreler(siparisler()[0])[2])
    fireEvent.change(screen.getByRole('combobox', { name: /birim/ }), { target: { value: 'Şişe' } })
    await sayiYaz('2')
    expect(yazilar(siparisler()[0])[2]).toBe('2 şişe')
    await duzenle(siparisler()[0], 9, 'Tedarikçide stok yok')
    await duzenle(siparisler()[0], 6, '20.12.2026')
    expect(yazilar(siparisler()[0])[9]).toBe('Tedarikçide stok yok')
  })

  it('Bitti: kategori "Referans ürün" iken malzeme listeden seçiliyor ve bağlanıyor; "+ Yeni referans ürün" ürün ekliyor', async () => {
    goster(urunlu())
    await siparisEkle('Ürün X')
    await duzenle(siparisler()[0], 0, 'Referans ürün')
    fireEvent.doubleClick(hucreler(siparisler()[0])[1])
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' }) // seçim yapılmadı: yazılı ad durur
    await bekle()
    expect(malzeme()).toBe('Ürün X')
    fireEvent.doubleClick(hucreler(siparisler()[0])[1])
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Ürün X', '+ Yeni referans ürün'])
    const once = degisiklik.mock.calls.length
    await yaz('ürün x')
    expect(degisiklik).toHaveBeenCalledTimes(once + 1) // yazılı adla aynı olsa da bağ kurulur
    expect(malzeme()).toBe('Ürün X')
    fireEvent.doubleClick(hucreler(siparisler()[0])[1])
    await bas(screen.getByRole('option', { name: '+ Yeni referans ürün' }))
    girdi('Ürün adı', 'Ürün Y')
    await bas(pencerede('Ekle'))
    expect(malzeme()).toBe('Ürün Y')
    fireEvent.doubleClick(hucreler(siparisler()[0])[1])
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Ürün X', 'Ürün Y', '+ Yeni referans ürün'])
  })

  it('Bitti: dört satır işlemi kaydediliyor; boş yeni satır kaydedilmiyor', async () => {
    goster(dosyalar())
    for (const ad of ['Bir', 'İki']) await siparisEkle(ad)
    const adlar = (): string[] => siparisler().map((s) => yazilar(s)[1])
    await menuden(siparisler()[0], /satır: işlemler/, 'Çoğalt')
    await menuden(siparisler()[2], /satır: işlemler/, 'Yukarı taşı')
    expect(adlar()).toEqual(['Bir', 'İki', 'Bir'])
    await menuden(siparisler()[0], /satır: işlemler/, 'Aşağı taşı')
    await menuden(siparisler()[0], /satır: işlemler/, 'Sil')
    expect(pencere().textContent).toContain('"İki" silinecek.')
    await bas(pencerede('Sil'))
    expect(adlar()).toEqual(['Bir', 'Bir'])
    const once = degisiklik.mock.calls.length
    await bas(dugme('+ Sipariş ekle'))
    dugme('+ Kategori ekle').focus()
    await bas(dugme('+ Kategori ekle'))
    expect(adlar()).toHaveLength(2)
    expect(degisiklik).toHaveBeenCalledTimes(once)
  })
})
