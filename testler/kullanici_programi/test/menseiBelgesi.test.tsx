// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { kartIslemiUygula, type KartIslemi } from '@arge/veri'
import type { BilgiDosyalari } from '../../../kullanici_programi/src/kopru'
import { ctrlZ, kart, kartiGoster, kopruKur, seciliSekme, sekmeAc } from './yardimci/kart'
import { bas, bekle, dosyalar, hucreler, satirlar, yaz, yazilar } from './yardimci/kartSahnesi'

// F2-59: DMF / CEP bilgisinin menşei kartından düzenlenmesi. YOL_HARITASI.md'deki tablonun her satırı burada denenir.
// Kartın tamamı gösterilir; kayıt taklittir, işlemler ana süreçteki işlevlerle uygulanır. Veriler uydurmadır.
const DMF = { tur: 'bilgi', bolum: 'dmf_cep', tablo: 'ureticiler' } as const

// Tablodaki satırlar ve menşei kartları (bagli: satırın kimliği).
function kur(tablo: Record<string, string>[], kartlar: { ad: string; bagli?: string }[]): BilgiDosyalari {
  const d = dosyalar({ dokumanlar: { dokumanlar: {} } })
  const yap = (islem: KartIslemi): string => {
    const s = kartIslemiUygula(Object.fromEntries(Object.entries(d).map(([ad, x]) => [ad, x.veri])), islem, new Date(2026, 11, 1))
    if ('hata' in s) throw new Error(s.hata)
    for (const [ad, veri] of Object.entries(s.degisen)) d[ad] = { ...d[ad], veri }
    return s.eklenen ?? ''
  }
  for (const [i, { ad, dmf, degerlendirme }] of tablo.entries()) {
    const satir = `b000000${i + 1}`
    yap({ tur: 'satirEkle', yer: DMF, satir, sutun: 'uretici', deger: ad })
    if (dmf) yap({ tur: 'satirDeger', yer: DMF, satir, sutun: 'dmf', deger: { durum: 'Var', belge_no: dmf, versiyon: 'v2' } })
    if (degerlendirme) yap({ tur: 'satirDeger', yer: DMF, satir, sutun: 'degerlendirme', deger: degerlendirme })
  }
  const em = yap({ tur: 'etkinMaddeEkle', ad: 'Madde A' })
  for (const { ad, bagli } of kartlar) yap({ tur: 'menseiEkle', etkinMadde: em, uretici: bagli === undefined ? { ad } : { satir: bagli }, ulke: null })
  return d
}
const ac = async (d: BilgiDosyalari): Promise<void> => {
  kopruKur(d)
  await kartiGoster()
  await sekmeAc('Etkin Madde')
}
const kartlar = (): HTMLElement[] => screen.getAllByRole('region', { name: /^Menşei: / })
const etiketler = (i = 0): string[] => within(kartlar()[i]).getAllByRole('button', { name: /^(DMF|CEP)/ }).map((b) => b.textContent!)
const pencereAc = (i = 0): Promise<void> => bas(within(kartlar()[i]).getAllByRole('button', { name: /^(DMF|CEP)/ })[0])
const pencere = (): HTMLElement => screen.getByRole('dialog', { name: 'DMF / CEP bilgisi' })
const alan = (ad: string): HTMLInputElement => within(pencere()).getByLabelText(ad) as HTMLInputElement
const uretici = (): string => (alan('Üretici') as unknown as HTMLSelectElement).selectedOptions[0].textContent!
const secenekler = (): string[] => [...(alan('Üretici') as unknown as HTMLSelectElement).options].map((o) => o.textContent!)
const gir = (ad: string, deger: string): void => void fireEvent.change(alan(ad), { target: { value: deger } })
const ureticiSec = (yazi: string): void => gir('Üretici', [...(alan('Üretici') as unknown as HTMLSelectElement).options].find((o) => o.textContent === yazi)!.value)
const kaydet = (): HTMLButtonElement => within(pencere()).getByRole('button', { name: 'Kaydet' }) as HTMLButtonElement
// Bilgiler › DMF / CEP tablosunun satırları; sonra Etkin Madde'ye dönülür.
const tabloda = async (): Promise<string[][]> => {
  await sekmeAc('Bilgiler')
  const s = satirlar('Üreticiler').map((x) => yazilar(x).slice(0, 5))
  await sekmeAc('Etkin Madde')
  return s
}
const sonDegisen = (): string[] => {
  const cagrilar = kart.degisiklik.mock.calls as unknown as [{ bolum: string }][]
  return cagrilar.map(([d]) => d.bolum)
}

beforeEach(() => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
})
afterEach(() => {
  cleanup()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})

describe('DMF / CEP bilgisi menşei kartından (F2-59)', () => {
  it('Kart bağlı, bir alan değişti: yalnızca o alan yazılıyor; Bilgiler tablosunda da değişiyor', async () => {
    await ac(kur([{ ad: 'Üretici A', dmf: 'A-1' }], [{ ad: '', bagli: 'b0000001' }]))
    expect(etiketler()).toEqual(['DMF: Var · v2', 'CEP: —'])
    await pencereAc()
    expect([uretici(), alan('DMF').value, alan('DMF belge no').value, alan('DMF versiyon').value, alan('CEP').value]).toEqual(['Üretici A · A-1', 'Var', 'A-1', 'v2', ''])
    expect(within(pencere()).queryByLabelText('CEP belge no')).toBeNull()
    expect(kaydet().disabled).toBe(true)
    gir('DMF versiyon', 'v3')
    await bas(kaydet())
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(sonDegisen()).toEqual(['dmf_cep'])
    expect(etiketler()).toEqual(['DMF: Var · v3', 'CEP: —'])
    expect(await tabloda()).toEqual([['Üretici A', expect.stringMatching(/A-1.*v3/), '—', '—', '—']])
    // Öteki alanlar
    await pencereAc()
    gir('CEP', 'Var')
    gir('CEP belge no', 'CEP 5')
    gir('Geliş tarihi', '31.02.2026')
    fireEvent.blur(alan('Geliş tarihi'))
    expect([kaydet().disabled, within(pencere()).getByRole('alert').textContent]).toEqual([true, 'Tarihi GG.AA.YYYY olarak yazın (ör. 15.03.2027).'])
    gir('Geliş tarihi', '1.12.2026')
    gir('Değerlendirme', 'Uygun')
    await bas(kaydet())
    expect(etiketler()).toEqual(['DMF: Var · v3 · Uygun', 'CEP: Var · CEP 5'])
    expect((await tabloda())[0].slice(2)).toEqual([expect.stringContaining('CEP 5'), '01.12.2026', 'Uygun'])
  })

  it('Bilgiler tablosunda değişen bilgi kartta ve pencerede', async () => {
    await ac(kur([{ ad: 'Üretici A', dmf: 'A-1' }], [{ ad: '', bagli: 'b0000001' }]))
    await sekmeAc('Bilgiler')
    fireEvent.doubleClick(hucreler(satirlar('Üreticiler')[0])[4])
    await yaz('İnceleniyor')
    await sekmeAc('Etkin Madde')
    expect(etiketler()[0]).toBe('DMF: Var · v2 · İnceleniyor')
    await pencereAc()
    expect(alan('Değerlendirme').value).toBe('İnceleniyor')
  })

  it('Kart bağlı değil, tabloda aynı adlı tek üretici var: pencere onun bilgileriyle dolu açılıyor; Kaydet bağlıyor, yeni satır açılmıyor', async () => {
    await ac(kur([{ ad: 'İLAÇ Üretici', dmf: 'A-1' }, { ad: 'Üretici B' }], [{ ad: ' ilaç üretici ' }]))
    expect(etiketler()).toEqual(['DMF/CEP: girilmedi'])
    await pencereAc()
    expect([uretici(), alan('DMF').value, alan('DMF belge no').value]).toEqual(['İLAÇ Üretici · A-1', 'Var', 'A-1'])
    await bas(kaydet()) // bilgi değişmeden de bağlanır
    expect(sonDegisen()).toEqual(['etkin_madde'])
    expect(etiketler()).toEqual(['DMF: Var · v2', 'CEP: —'])
    expect((await tabloda()).map((s) => s[0])).toEqual(['İLAÇ Üretici', 'Üretici B'])
  })

  it.each([
    ['ÜRETİCİ IŞIK', 'Üretici Işık'], // Türkçe ad
    ['SILAN PHARMA', ' Silan Pharma ']
  ])('Büyük/küçük harf ve boşluk farkı: tablodaki "%s", karttaki "%s" ile aynı ad', async (tablo, karttaki) => {
    await ac(kur([{ ad: tablo, dmf: 'A-1' }], [{ ad: karttaki }]))
    await pencereAc()
    expect(uretici()).toBe(`${tablo} · A-1`)
  })

  it('Adı yalnızca "ı" / "i" ile ayrılan iki üretici ayrı kalıyor (DEN-144)', async () => {
    await ac(kur([{ ad: 'Sılan Kimya', dmf: 'A-1' }], [{ ad: 'Silan Kimya' }, { ad: 'Sılan Kimya' }]))
    await pencereAc()
    expect([uretici(), alan('DMF').value]).toEqual(['Yeni kayıt', '']) // öteki üreticinin bilgisi gelmiyor
    gir('DMF', 'Yok')
    await bas(kaydet())
    expect([etiketler(0)[0], etiketler(1)[0]]).toEqual(['DMF: Yok', 'DMF/CEP: girilmedi'])
    expect((await tabloda()).map((s) => s[0])).toEqual(['Sılan Kimya', 'Silan Kimya'])
    // İkisi de tablodayken her kart kendi üreticisini buluyor
    await pencereAc(1)
    expect(uretici()).toBe('Sılan Kimya · A-1')
  })

  it('Büyük harfli "I" iki üreticiye de uyuyorsa kullanıcı seçiyor', async () => {
    await ac(kur([{ ad: 'Sılan Kimya' }, { ad: 'Silan Kimya' }], [{ ad: 'SILAN Kimya' }]))
    await pencereAc()
    expect([uretici(), kaydet().disabled]).toEqual(['Seçin…', true])
  })

  it('Kart bağlı değil, aynı adlı birden çok satır var: kullanıcı seçiyor; kendiliğinden bağlanmıyor', async () => {
    await ac(kur([{ ad: 'Üretici A', dmf: 'A-1' }, { ad: 'Üretici A', dmf: 'A-2' }, { ad: 'Üretici A' }, { ad: 'Üretici A' }], [{ ad: 'Üretici A' }]))
    await pencereAc()
    expect(secenekler()).toEqual(['Seçin…', 'Üretici A · A-1', 'Üretici A · A-2', 'Üretici A', 'Üretici A (2)', 'Yeni kayıt', 'Bağ yok'])
    expect([uretici(), kaydet().disabled, alan('DMF').matches(':disabled')]).toEqual(['Seçin…', true, true])
    ureticiSec('Üretici A · A-2')
    expect([alan('DMF belge no').value, alan('DMF').matches(':disabled')]).toEqual(['A-2', false])
    await bas(kaydet())
    expect(etiketler()).toEqual(['DMF: Var · v2', 'CEP: —'])
    await pencereAc()
    expect(uretici()).toBe('Üretici A · A-2')
    expect(await tabloda()).toHaveLength(4)
  })

  it('Kart bağlı değil, aynı ad yok: "Yeni kayıt" seçili; Kaydet\'te tek satır açılıyor, kart bağlanıyor; tek Ctrl+Z satırı ve bağı birlikte geri alıyor', async () => {
    await ac(kur([{ ad: 'Üretici B' }], [{ ad: 'Üretici A' }]))
    await pencereAc()
    expect([uretici(), alan('DMF').value, kaydet().disabled]).toEqual(['Yeni kayıt', '', true]) // bilgi girilmeden satır açılmaz
    gir('DMF', 'Var')
    gir('DMF belge no', 'A-1')
    await bas(kaydet())
    expect(etiketler()).toEqual(['DMF: Var', 'CEP: —'])
    expect((await tabloda()).map((s) => s[0])).toEqual(['Üretici B', 'Üretici A'])
    await sekmeAc('Milestone')
    await ctrlZ()
    expect(seciliSekme()).toBe('Etkin Madde')
    expect(etiketler()).toEqual(['DMF/CEP: girilmedi'])
    expect((await tabloda()).map((s) => s[0])).toEqual(['Üretici B'])
  })

  it('"Bağ yok" kaydedildi: yalnızca bağ kalkıyor, ad kalıyor; tablo satırı duruyor', async () => {
    await ac(kur([{ ad: 'Üretici A', dmf: 'A-1' }], [{ ad: '', bagli: 'b0000001' }]))
    const once = await tabloda()
    await pencereAc()
    ureticiSec('Bağ yok')
    expect(alan('DMF').matches(':disabled')).toBe(true)
    await bas(kaydet())
    expect(sonDegisen()).toEqual(['etkin_madde'])
    expect(etiketler()).toEqual(['DMF/CEP: girilmedi'])
    expect(within(kartlar()[0]).getByRole('heading', { level: 3 }).textContent).toBe('Üretici A·—')
    expect(await tabloda()).toEqual(once)
  })

  it('Aynı satıra iki kart bağlı: pencerede ortak bilgi yazısı; değişiklik ve üretici adı iki kartta da değişiyor', async () => {
    await ac(kur([{ ad: 'Üretici A', dmf: 'A-1' }], [{ ad: '', bagli: 'b0000001' }, { ad: '', bagli: 'b0000001' }, { ad: 'Üretici C' }]))
    await pencereAc(1)
    expect(pencere().textContent).toContain('Bu bilgi 2 menşei kartında ortaktır.')
    gir('DMF versiyon', 'v9')
    await bas(kaydet())
    expect([etiketler(0), etiketler(1), etiketler(2)]).toEqual([['DMF: Var · v9', 'CEP: —'], ['DMF: Var · v9', 'CEP: —'], ['DMF/CEP: girilmedi']])
    await bas(within(kartlar()[0]).getByRole('button', { name: 'Üretici: Üretici A' }))
    await yaz('Üretici A Ltd.')
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Üretici A Ltd.·—', 'Üretici A Ltd.·—', 'Üretici C·—'])
    expect((await tabloda()).map((s) => s[0])).toEqual(['Üretici A Ltd.'])
  })

  it('Vazgeç ve Esc: hiçbir şey yazılmıyor', async () => {
    await ac(kur([{ ad: 'Üretici A', dmf: 'A-1' }], [{ ad: '', bagli: 'b0000001' }]))
    for (const vazgec of [() => bas(within(pencere()).getByRole('button', { name: 'Vazgeç' })), async () => { fireEvent(pencere(), new Event('cancel', { cancelable: true })); await bekle() }]) {
      await pencereAc()
      expect(alan('DMF versiyon').value).toBe('v2') // önceki vazgeçilen değer kalmadı
      gir('DMF versiyon', 'v3')
      await vazgec()
      expect(screen.queryByRole('dialog')).toBeNull()
    }
    expect(kart.degisiklik).not.toHaveBeenCalled()
    expect(etiketler()).toEqual(['DMF: Var · v2', 'CEP: —'])
  })

  it('"Yok" seçilince belge no ve versiyon gizleniyor, silinmiyor; üretici değişince o satırın bilgileri geliyor', async () => {
    await ac(kur([{ ad: 'Üretici A', dmf: 'A-1', degerlendirme: 'Uygun' }, { ad: 'Üretici B', dmf: 'B-1' }], [{ ad: '', bagli: 'b0000001' }]))
    await pencereAc()
    gir('DMF', 'Yok')
    expect(within(pencere()).queryByLabelText('DMF belge no')).toBeNull()
    await bas(kaydet())
    expect(etiketler()[0]).toBe('DMF: Yok')
    await pencereAc()
    gir('DMF', 'Var')
    expect(alan('DMF belge no').value).toBe('A-1')
    ureticiSec('Üretici B · B-1')
    expect([alan('DMF belge no').value, alan('Değerlendirme').value]).toEqual(['B-1', ''])
    await bas(kaydet())
    expect(sonDegisen().at(-1)).toBe('etkin_madde')
    expect(within(kartlar()[0]).getByRole('heading', { level: 3 }).textContent).toBe('Üretici B·—')
    expect((await tabloda()).map((s) => s[1].slice(0, 3))).toEqual(['Yok', 'Var'])
  })
})
