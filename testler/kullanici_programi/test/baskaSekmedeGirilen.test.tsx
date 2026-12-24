// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { kartIslemiUygula, type KartIslemi } from '@arge/veri'
import type { BilgiDosyalari } from '../../../kullanici_programi/src/kopru'
import { ctrlZ, GUN, kart, kartiGoster, kopruKur, seciliSekme, sekmeAc } from './yardimci/kart'
import { bas, dosyalar, hucreler, menuden, satirlar, yaz, yazilar } from './yardimci/kartSahnesi'

// F2-65, F2-66: Başka sekmede girilen bilgiler (TASARIM.md aynı adlı bölüm). Kartın tamamıyla denenir. Veriler uydurmadır.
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

  it('DEN-157: adı girilmemiş bağsız ürün listede "adsız satır"; bağlanıyor, kalemle adı ve bilgileri tamamlanıyor', async () => {
    const adsiz = (satir: string, sutun: string, deger: string): KartIslemi => ({ tur: 'satirEkle', yer: { tur: 'bilgi', bolum: 'referans', tablo: 'referans_urunler' }, satir, sutun, deger })
    await ac(kur(adsiz('c0000001', 'doz_form', '10 mg'), adsiz('c0000002', 'doz_form', '20 mg'), ...urun('c0000003', 'Ürün X'), ...siparis('e0000001')))
    expect(urunler()[0]).toEqual(['—', '10 mg', '—', '—', 'Sil'])
    await sekmeAc('Tedarik')
    fireEvent.doubleClick(hucreler(siparisler()[0])[1])
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['adsız satır · 10 mg', 'adsız satır · 20 mg', 'Ürün X', '+ Yeni referans ürün'])
    await bas(screen.getByRole('option', { name: 'adsız satır · 20 mg' }))
    await bas(within(siparisler()[0]).getByRole('button', { name: /ürün bilgisini düzenle/ }))
    expect([alan('Ürün adı').value, alan('Doz / form').value]).toEqual(['', '20 mg'])
    gir('Doz / form', '25 mg')
    expect(pencerede('Kaydet').disabled).toBe(true) // ad zorunlu
    gir('Ürün adı', 'Ürün Y')
    await bas(pencerede('Kaydet'))
    expect(yazilar(siparisler()[0])[1]).toBe('Ürün Y')
    await sekmeAc('Bilgiler')
    expect(urunler().map((u) => u.slice(0, 3))).toEqual([['—', '10 mg', '—'], ['Ürün Y', '25 mg', 'Sipariş edilecek'], ['Ürün X', '—', '—']])
  })

  it('DEN-157: 0.1.2\'de adı silinmiş, siparişe bağlı üründe kalem pencereyi açıyor', async () => {
    await ac(kur(...urun('c0000001', 'Ürün X', { doz_form: '10 mg' }), ...siparis('e0000001', 'c0000001'), { tur: 'satirDeger', yer: { tur: 'bilgi', bolum: 'referans', tablo: 'referans_urunler' }, satir: 'c0000001', sutun: 'referans_urun', deger: null }))
    await sekmeAc('Tedarik')
    await bas(within(siparisler()[0]).getByRole('button', { name: /ürün bilgisini düzenle/ }))
    expect([alan('Ürün adı').value, alan('Doz / form').value, pencerede('Kaydet').disabled]).toEqual(['', '10 mg', true])
    gir('Ürün adı', 'Ürün Z')
    await bas(pencerede('Kaydet'))
    expect(kayitlar()).toEqual(['referans'])
    expect(yazilar(siparisler()[0])[1]).toBe('Ürün Z')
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

describe('DMF / CEP yalnızca Etkin Madde\'den (F2-66)', () => {
  const DMF_CEP = 'DMF / CEP Bilgileri'
  const ureticiler = (): string[][] => satirlar('Üreticiler').map((s) => yazilar(s))
  const uretici = (satir: string, ad: string, ek: Record<string, unknown> = {}): KartIslemi[] => {
    const yer = { tur: 'bilgi', bolum: 'dmf_cep', tablo: 'ureticiler' } as const
    return [{ tur: 'satirEkle', yer, satir, sutun: 'uretici', deger: ad }, ...Object.entries(ek).map(([sutun, deger]): KartIslemi => ({ tur: 'satirDeger', yer, satir, sutun, deger }))]
  }
  const mensei = (i = 0): HTMLElement => screen.getAllByRole('region', { name: /^Menşei: / })[i]
  const menseiEkle = async (ad: string): Promise<void> => {
    await bas(screen.getByRole('button', { name: '+ Menşei ekle' }))
    gir('Üretici', ad)
    await bas(pencerede('Ekle'))
  }
  const etkinMaddeEkle = async (): Promise<void> => {
    await sekmeAc('Etkin Madde')
    await bas(screen.getByRole('button', { name: '+ Etkin madde ekle' }))
    gir('API adı', 'Madde A')
    await bas(pencerede('Ekle'))
  }

  it('Bitti: menşei kartından girilen bilginin tamamı Bilgiler\'de; orada düzenlenemiyor; sekmenin adı o sekmeyi açıyor', async () => {
    await ac(kur())
    await etkinMaddeEkle()
    await menseiEkle('Üretici A') // henüz lotu yok
    await bas(within(mensei()).getByRole('button', { name: /^DMF\/CEP/ }))
    for (const [ad, deger] of [['DMF', 'Var'], ['DMF belge no', 'A-1'], ['DMF versiyon', 'v2'], ['CEP', 'Var'], ['CEP belge no', 'C-1'], ['Geliş tarihi', '01.12.2026'], ['Değerlendirme', 'Uygun']]) gir(ad, deger)
    await bas(pencerede('Kaydet'))
    await sekmeAc('Bilgiler')
    expect(ureticiler()).toEqual([['Üretici A', 'Var · A-1 / v2', 'Var · C-1', '01.12.2026', 'Uygun']])
    await saltOkunur(DMF_CEP, 'Üreticiler')
    expect(bolum(DMF_CEP).textContent).toContain('Bu bilgiler Etkin Madde sekmesinde girilir.')
    await bas(within(bolum(DMF_CEP)).getByRole('button', { name: 'Etkin Madde' }))
    expect(seciliSekme()).toBe('Etkin Madde')
    // Karttaki ad ve bilgi değişince Bilgiler'de de
    await bas(within(mensei()).getByRole('button', { name: 'Üretici: Üretici A' }))
    await yaz('Üretici A Ltd.')
    await bas(within(mensei()).getByRole('button', { name: /^DMF:/ }))
    gir('DMF', 'Yok')
    await bas(pencerede('Kaydet'))
    await sekmeAc('Bilgiler')
    expect(ureticiler()[0].slice(0, 2)).toEqual(['Üretici A Ltd.', 'Yok'])
  })

  it('Bitti: 0.1.2\'de eklenmiş bağsız üretici kaybolmuyor; menşei kartının Üretici listesinden yeniden bağlanıyor; kart silinince kayıt duruyor', async () => {
    await ac(kur(...uretici('b0000001', 'Üretici A', { dmf: { durum: 'Var', belge_no: 'A-1', versiyon: null }, degerlendirme: 'Uygun' })))
    const kayit = ['Üretici A', 'Var · A-1', '—', '—', 'Uygun']
    expect(ureticiler()).toEqual([[...kayit, 'Sil']])
    await saltOkunur(DMF_CEP, 'Üreticiler')
    await etkinMaddeEkle()
    await menseiEkle('Başka ad')
    await bas(within(mensei()).getByRole('button', { name: /^DMF\/CEP/ }))
    gir('Üretici', 'b0000001')
    expect([alan('DMF belge no').value, alan('Değerlendirme').value]).toEqual(['A-1', 'Uygun'])
    await bas(pencerede('Kaydet'))
    await sekmeAc('Bilgiler')
    expect(ureticiler()).toEqual([kayit])
    await sekmeAc('Etkin Madde')
    await menuden(mensei(), /menşei işlemleri/, 'Sil')
    await bas(pencerede('Sil'))
    await sekmeAc('Bilgiler')
    expect(ureticiler()).toEqual([[...kayit, 'Sil']])
  })

  it('DEN-157: adı girilmemiş bağsız üretici listede "adsız satır"; bağlanınca karttaki adı alıyor, bilgisi düzenleniyor; tek Ctrl+Z', async () => {
    await ac(kur({ tur: 'satirEkle', yer: { tur: 'bilgi', bolum: 'dmf_cep', tablo: 'ureticiler' }, satir: 'b0000001', sutun: 'dmf', deger: { durum: 'Var', belge_no: 'A-1', versiyon: null } }))
    expect(ureticiler()[0].slice(0, 2)).toEqual(['—', 'Var · A-1'])
    await etkinMaddeEkle()
    await menseiEkle('Üretici A')
    await bas(within(mensei()).getByRole('button', { name: /^DMF\/CEP/ }))
    expect([...(alan('Üretici') as unknown as HTMLSelectElement).options].map((o) => o.textContent)).toEqual(['adsız satır · A-1', 'Yeni kayıt', 'Bağ yok'])
    gir('Üretici', 'b0000001')
    gir('DMF versiyon', 'v2')
    await bas(pencerede('Kaydet'))
    await sekmeAc('Bilgiler')
    expect(ureticiler()).toEqual([['Üretici A', 'Var · A-1 / v2', '—', '—', '—']])
    await ctrlZ()
    await sekmeAc('Bilgiler')
    expect(ureticiler()).toEqual([['—', 'Var · A-1', '—', '—', '—', 'Sil']])
  })

  it('"Sil" yalnızca bağsız üreticide; onay soruluyor; Ctrl+Z satırı geri getiriyor', async () => {
    const d = kur(...uretici('b0000001', 'Üretici A'), ...uretici('b0000002', 'Üretici B'), { tur: 'etkinMaddeEkle', ad: 'Madde A' })
    const em = Object.keys((d.etkin_madde.veri as { etkinMaddeler: object }).etkinMaddeler)[0]
    const s = kartIslemiUygula({ etkin_madde: d.etkin_madde.veri, dmf_cep: d.dmf_cep.veri }, { tur: 'menseiEkle', etkinMadde: em, uretici: { satir: 'b0000001' }, ulke: null }, GUN)
    if ('hata' in s) throw new Error(s.hata)
    await ac({ ...d, etkin_madde: { ...d.etkin_madde, veri: s.degisen.etkin_madde } })
    expect(satirlar('Üreticiler').map((x) => within(x).queryByRole('button', { name: 'Sil' }) !== null)).toEqual([false, true])
    await bas(within(satirlar('Üreticiler')[1]).getByRole('button', { name: 'Sil' }))
    expect(pencere().textContent).toContain('"Üretici B" silinecek. Silinen bilgi geçmişte durur.')
    await bas(pencerede('Sil'))
    expect(ureticiler().map((u) => u[0])).toEqual(['Üretici A'])
    await ctrlZ()
    expect(ureticiler().map((u) => u[0])).toEqual(['Üretici A', 'Üretici B'])
  })

  it('Lotu ve siparişi olmayan menşei kartı sekme açılınca kapalı; satırı olan ve yeni eklenen kart açık', async () => {
    await ac(kur())
    await etkinMaddeEkle()
    const acikMi = (): boolean[] => screen.getAllByRole('region', { name: /^Menşei: / }).map((m) => within(m).queryByRole('grid') !== null)
    await menseiEkle('Üretici A')
    await menseiEkle('Üretici B')
    expect(acikMi()).toEqual([true, true])
    await bas(within(mensei(1)).getByRole('button', { name: '+ Sipariş / lot ekle' }))
    await yaz('L-1')
    await sekmeAc('Bilgiler')
    await sekmeAc('Etkin Madde')
    expect(acikMi()).toEqual([false, true])
    expect(within(mensei(0)).getByRole('button', { name: /^DMF\/CEP/ })).toBeTruthy() // kapalıyken de bilgi girilir
  })
})
