// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ArgeKopru, DokumanHazirlamaSonucu, SecilenDosya } from '../../../kullanici_programi/src/kopru'
import { ctrlZ, kart, kartiGoster, kopruKur, seciliSekme, sekmeAc } from './yardimci/kart'
import { bas, bekle, dosyalar, hucreler, menuden, satirlar, yaz, yazilar } from './yardimci/kartSahnesi'

// F2-42a: Dokümanlar sekmesi ve "Doküman ekle" penceresi. Dosya işlemleri taklittir (ana süreçteki halleri
// dokumanlar.test.ts'tedir).
const dokuman = (ad: string, gun: number, ek: object = {}) => ({ ad, saklama: 'kopya', yol: ad, gorev: null, eklenme_tarihi: `2026-12-${gun}T09:00:00.000Z`, aciklama: null, ...ek })
const BAG = { saklama: 'bağlantı', yol: '\\\\sunucu\\ortak\\Stabilite.xlsx' }
const IKI = { aaaaaaa1: dokuman('Rapor.docx', 18, { gorev: '17', aciklama: 'İmzalı' }), aaaaaaa2: dokuman('Stabilite.xlsx', 11, BAG) }
const ilk = (d: object = {}) => dosyalar({ dokumanlar: { dokumanlar: d } })

let secilen: SecilenDosya | null
const dosyaSec = vi.fn(async () => secilen)
const dokumanHazirla = vi.fn<ArgeKopru['dokumanHazirla']>()
const dokumanVazgec = vi.fn(async () => undefined)
const dokumanDurumlari = vi.fn<ArgeKopru['dokumanDurumlari']>(async () => ({}))
const dokumanAc = vi.fn<ArgeKopru['dokumanAc']>(async () => ({ durum: 'açıldı' }))
beforeEach(() => {
  secilen = { yol: 'C:\\Belgeler\\Not.pdf', ad: 'Not.pdf', agda: false, eklenemez: false }
  dokumanHazirla.mockReset().mockImplementation(async ({ saklama }) => ({ durum: 'hazır', dosya: saklama === 'kopya' ? { ad: 'Not.pdf', saklama, yol: 'Not.pdf' } : { ad: 'Stabilite.xlsx', saklama, yol: BAG.yol } }))
  for (const f of [dosyaSec, dokumanVazgec, dokumanDurumlari, dokumanAc]) f.mockClear()
})
afterEach(cleanup)
async function goster(d: object = {}): Promise<void> {
  kopruKur(ilk(d), { dosyaSec, dokumanHazirla, dokumanVazgec, dokumanDurumlari, dokumanAc })
  await kartiGoster()
  await sekmeAc('Dokümanlar')
}
const liste = (): string[][] => satirlar('Dokümanlar').map((s) => yazilar(s).slice(0, 5))
const pencere = (): HTMLElement => screen.getByRole('dialog')
const dugme = (ad: string): HTMLButtonElement => within(pencere()).getByRole('button', { name: ad }) as HTMLButtonElement
const pencereAc = async (): Promise<void> => {
  await bas(screen.getByRole('button', { name: '+ Doküman ekle' }))
  await bas(dugme('Dosya seç'))
}
const menu = (satir: number, islem: string): Promise<void> => menuden(satirlar('Dokümanlar')[satir], /satır: işlemler/, islem)

describe('Dokümanlar sekmesi (F2-42a)', () => {
  it('Boş hal: yazılar ve ekleme düğmesi; dosyalar kontrol edilmiyor', async () => {
    await goster()
    expect(screen.getByText('Henüz doküman yok')).toBeTruthy()
    expect(screen.getByText('Doküman eklemek zorunlu değildir.')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: '+ Doküman ekle' })).toHaveLength(1)
    expect(dokumanDurumlari).not.toHaveBeenCalled()
  })

  it('Liste: sütunlar, en yeni üstte, tür rozeti; ada tıklayınca dosya açılıyor', async () => {
    await goster(IKI)
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent).slice(0, 5)).toEqual(['Doküman', 'Görev', 'Saklama', 'Eklenme tarihi', 'Açıklama'])
    const [ust, alt] = liste()
    expect(ust).toEqual(['DOCXRapor.docx', expect.stringMatching(/^17 · ./), 'Projeye kopyalandı', '18.12.2026', 'İmzalı'])
    expect(alt).toEqual(['XLSXStabilite.xlsx', 'Proje geneli', 'Ağdaki dosyaya bağlantı', '11.12.2026', '—'])
    await bas(screen.getByRole('button', { name: 'Stabilite.xlsx' }))
    expect(dokumanAc.mock.calls).toEqual([['P-0001', BAG]])
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('Açılamayan doküman için uyarı çıkıyor', async () => {
    await goster(IKI)
    for (const [durum, yazi] of [['bulunamadı', '"Rapor.docx" açılamadı; dosya bulunamadı.'], ['ağ yok', '"Rapor.docx" açılamadı; ağ klasörüne ulaşılamıyor.'], ['açılamaz', '"Rapor.docx" açılamaz; bu dosya türü programdan açılmaz.'], ['açılamadı', '"Rapor.docx" açılamadı.']] as const) {
      dokumanAc.mockResolvedValueOnce({ durum })
      await menu(0, 'Aç')
      expect(screen.getByRole('alert').textContent).toBe(yazi)
    }
    await menu(0, 'Aç')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('F3-31a: büyük dosyada not yalnızca seçili saklamada görünüyor; eklemeyi engellemiyor; açılamazsa nedeni yazıyor', async () => {
    secilen = { yol: 'Z:\\Olcum.zip', ad: 'Olcum.zip', agda: true, eklenemez: false, buyuk: { kopya: true } }
    await goster(IKI)
    await pencereAc()
    const NOT = "Bu dosya 50 MB'den büyük. Tıklayınca tarayıcıyla indirilir; indirilen dosyada yaptığınız değişiklik projeye yansımaz."
    expect(within(pencere()).getByText(NOT)).toBeTruthy()
    await bas(within(pencere()).getByRole('radio', { name: 'Ağdaki dosyaya bağlantı' }))
    expect(within(pencere()).queryByText(NOT)).toBeNull()
    await bas(dugme('Ekle'))
    expect(liste()).toHaveLength(3)
    dokumanAc.mockResolvedValueOnce({ durum: 'büyük dosya' })
    await menu(1, 'Aç')
    expect(screen.getByRole('alert').textContent).toBe("Dosya açılamadı. 50 MB'den büyük dosyalar bu klasörden doğrudan açılamıyor.")
  })

  it('Bitti: kopya olarak eklenen doküman listede; pencerede varsayılanlar; bilgisayardaki dosyada bağlantı kapalı', async () => {
    await goster(IKI)
    await bas(screen.getByRole('button', { name: '+ Doküman ekle' }))
    expect(dugme('Ekle').disabled).toBe(true) // dosyasız eklenemez
    const secenek = (ad: string): HTMLInputElement => within(pencere()).getByRole('radio', { name: ad }) as HTMLInputElement
    expect(secenek('Projeye kopyala').checked).toBe(true)
    expect((within(pencere()).getByRole('combobox', { name: 'Görev' }) as HTMLSelectElement).selectedOptions[0].textContent).toBe('Proje geneli')
    expect(within(pencere()).getByPlaceholderText('İsteğe bağlı')).toBe(within(pencere()).getByRole('textbox', { name: 'Açıklama' }))
    await bas(dugme('Dosya seç'))
    expect(within(pencere()).getByText('Not.pdf')).toBeTruthy()
    expect(secenek('Ağdaki dosyaya bağlantı').disabled).toBe(true)
    fireEvent.change(within(pencere()).getByRole('combobox', { name: 'Görev' }), { target: { value: '17' } })
    fireEvent.change(within(pencere()).getByRole('textbox', { name: 'Açıklama' }), { target: { value: 'Taslak ' } })
    await bas(dugme('Ekle'))
    expect(dokumanHazirla.mock.calls).toEqual([[{ kimlik: 'P-0001', kaynak: 'C:\\Belgeler\\Not.pdf', saklama: 'kopya' }]])
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(liste()).toHaveLength(3)
    expect(liste()[0]).toEqual(['PDFNot.pdf', expect.stringMatching(/^17 · /), 'Projeye kopyalandı', '23.12.2026', 'Taslak'])
  })

  it('Bitti: bağlantı olarak eklenen doküman listede; sonra bilgisayardaki dosya seçilirse saklama kopyaya dönüyor', async () => {
    secilen = { yol: 'Z:\\Stabilite.xlsx', ad: 'Stabilite.xlsx', agda: true, eklenemez: false }
    await goster()
    await pencereAc()
    await bas(within(pencere()).getByRole('radio', { name: 'Ağdaki dosyaya bağlantı' }))
    secilen = { ...secilen, yol: 'C:\\a.pdf', agda: false }
    await bas(dugme('Dosya seç'))
    expect((within(pencere()).getByRole('radio', { name: 'Projeye kopyala' }) as HTMLInputElement).checked).toBe(true)
    secilen = { ...secilen, yol: 'Z:\\Stabilite.xlsx', agda: true }
    await bas(dugme('Dosya seç'))
    await bas(within(pencere()).getByRole('radio', { name: 'Ağdaki dosyaya bağlantı' }))
    await bas(dugme('Ekle'))
    expect(liste()).toEqual([['XLSXStabilite.xlsx', 'Proje geneli', 'Ağdaki dosyaya bağlantı', '23.12.2026', '—']])
    expect(kart.son.dokumanlar.veri).toMatchObject({ dokumanlar: { [Object.keys((kart.son.dokumanlar.veri as { dokumanlar: object }).dokumanlar)[0]]: BAG } })
  })

  it('Kopyalanırken pencere açık, düğmede "Kopyalanıyor…" yazıyor ve basılamıyor; "Vazgeç" durduruyor, doküman listeye girmiyor', async () => {
    let bitir: (s: DokumanHazirlamaSonucu) => void = () => undefined
    dokumanHazirla.mockImplementation(() => new Promise((r) => (bitir = r)))
    await goster()
    await pencereAc()
    await bas(dugme('Ekle'))
    expect(dugme('Kopyalanıyor…').disabled).toBe(true)
    expect(dokumanVazgec).not.toHaveBeenCalled()
    await bas(dugme('Vazgeç'))
    expect(dokumanVazgec).toHaveBeenCalledTimes(1)
    await act(async () => bitir({ durum: 'hazır', dosya: { ad: 'Not.pdf', saklama: 'kopya', yol: 'Not.pdf' } })) // vazgeçme son anda basıldı
    await bekle()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByText('Henüz doküman yok')).toBeTruthy()
    expect(kart.degisiklik).not.toHaveBeenCalled()
    await pencereAc()
    await bas(dugme('Vazgeç')) // kopyalama başlamadan
    expect(dokumanVazgec).toHaveBeenCalledTimes(1)
  })

  it('Kopyalama başarısızsa listeye eklenmiyor, uyarı çıkıyor ve girilenler duruyor; çalıştırılabilir dosya eklenemiyor', async () => {
    await goster()
    await pencereAc()
    fireEvent.change(within(pencere()).getByRole('textbox', { name: 'Açıklama' }), { target: { value: 'Not' } })
    for (const [s, yazi] of [
      [{ durum: 'kopyalanamadı', hata: 'EIO' }, 'Dosya kopyalanamadı; doküman listeye eklenmedi.'],
      [{ durum: 'ağ yok', hata: 'ENOENT' }, 'Ağ klasörüne ulaşılamıyor; doküman eklenemedi.'],
      [{ durum: 'bakım modu' }, 'Bakım modu açık; doküman eklenemedi.'],
      [{ durum: 'eklenemez', neden: 'ADRES_BULUNAMADI' }, 'Dosyanın ağ adresi bulunamadı; bağlantı kurulmadı.']
    ] as [DokumanHazirlamaSonucu, string][]) {
      dokumanHazirla.mockResolvedValueOnce(s)
      await bas(dugme('Ekle'))
      expect(within(pencere()).getByRole('alert').textContent).toBe(yazi)
    }
    expect((within(pencere()).getByRole('textbox', { name: 'Açıklama' }) as HTMLInputElement).value).toBe('Not')
    secilen = { yol: 'C:\\x.exe', ad: 'x.exe', agda: false, eklenemez: true }
    await bas(dugme('Dosya seç'))
    expect(within(pencere()).getByRole('alert').textContent).toBe('Bu dosya türü eklenemez.')
    expect(dugme('Ekle').disabled).toBe(true)
    expect(kart.degisiklik).not.toHaveBeenCalled()
  })

  it('Bitti: listeden kaldırma onay istiyor; vazgeçilirse duruyor; Ctrl+Z ile eski yerine geliyor', async () => {
    await goster(IKI)
    const once = liste()
    await menu(0, 'Listeden kaldır')
    expect(pencere().textContent).toContain('"Rapor.docx" yalnızca listeden çıkar. Dosyanın kopyası proje klasöründe kalır.')
    await bas(dugme('Vazgeç'))
    expect(liste()).toEqual(once)
    await menu(1, 'Listeden kaldır')
    expect(pencere().textContent).toContain('Ağdaki asıl dosyaya dokunulmaz.')
    await bas(dugme('Listeden kaldır'))
    expect(liste()).toEqual([once[0]])
    await sekmeAc('Bilgiler')
    await ctrlZ()
    expect(seciliSekme()).toBe('Dokümanlar')
    expect(liste()).toEqual(once)
  })

  it('Menü: "Bağlantıyı değiştir" yalnızca bağlantıda; seçilen dosya kayda geçiyor, yerel dosya reddediliyor', async () => {
    await goster(IKI)
    const secenekler = (i: number): string[] => {
      const d = within(satirlar('Dokümanlar')[i]).getByRole('button', { name: /satır: işlemler/ })
      fireEvent.click(d)
      const m = screen.getAllByRole('menuitem').map((x) => x.textContent!)
      fireEvent.click(d)
      return m
    }
    expect([secenekler(0), secenekler(1)]).toEqual([['Aç', 'Listeden kaldır'], ['Aç', 'Bağlantıyı değiştir', 'Listeden kaldır']])
    dokumanHazirla.mockResolvedValueOnce({ durum: 'eklenemez', neden: 'YEREL_DOSYA' })
    await menu(1, 'Bağlantıyı değiştir')
    expect(screen.getByRole('alert').textContent).toBe('Bağlantı yalnızca ortak ağdaki dosyalara kurulur; seçilen dosya bilgisayarınızda.')
    dokumanHazirla.mockResolvedValueOnce({ durum: 'hazır', dosya: { ad: 'Yeni.pdf', saklama: 'bağlantı', yol: '\\\\sunucu\\ortak\\Yeni.pdf' } })
    await menu(1, 'Bağlantıyı değiştir')
    expect(dokumanHazirla).toHaveBeenLastCalledWith({ kimlik: 'P-0001', kaynak: secilen!.yol, saklama: 'bağlantı' })
    expect(liste()[1][0]).toBe('PDFYeni.pdf')
    expect(screen.queryByRole('alert')).toBeNull()
    secilen = null
    await menu(1, 'Bağlantıyı değiştir')
    expect(dokumanHazirla).toHaveBeenCalledTimes(2)
  })

  it('Bitti: bulunamayan dosya etiketli, ağ yokken etiket yok; sekme açılınca bir kez kontrol ediliyor; bağlantı değişince etiket kalkıyor', async () => {
    dokumanDurumlari.mockResolvedValue({ aaaaaaa1: 'bilinmiyor', aaaaaaa2: 'bulunamadı' })
    await goster(IKI)
    const etiketli = (): boolean[] => satirlar('Dokümanlar').map((s) => within(s).queryByText('Dosya bulunamadı') !== null)
    expect(etiketli()).toEqual([false, true])
    fireEvent.doubleClick(hucreler(satirlar('Dokümanlar')[0])[4])
    await yaz('Not')
    expect(dokumanDurumlari).toHaveBeenCalledTimes(1)
    expect(dokumanDurumlari.mock.calls[0]).toEqual(['P-0001', [{ kimlik: 'aaaaaaa1', saklama: 'kopya', yol: 'Rapor.docx' }, { kimlik: 'aaaaaaa2', ...BAG }]])
    dokumanHazirla.mockResolvedValueOnce({ durum: 'hazır', dosya: { ad: 'Yeni.pdf', saklama: 'bağlantı', yol: '\\\\sunucu\\ortak\\Yeni.pdf' } })
    await menu(1, 'Bağlantıyı değiştir')
    expect(etiketli()).toEqual([false, false])
  })

  it('Görev ve açıklama tabloda düzenleniyor', async () => {
    await goster(IKI)
    const hucre = (i: number): HTMLElement => hucreler(satirlar('Dokümanlar')[0])[i]
    const gorev = yazilar(satirlar('Dokümanlar')[0])[1]
    fireEvent.doubleClick(hucre(1))
    await yaz('Proje geneli')
    expect(liste()[0][1]).toBe('Proje geneli')
    fireEvent.doubleClick(hucre(1))
    await yaz(gorev)
    expect(liste()[0][1]).toBe(gorev)
    fireEvent.doubleClick(hucre(4))
    await yaz('')
    expect(liste()[0][4]).toBe('—')
    expect(kart.degisiklik).toHaveBeenCalledTimes(3)
  })
})
