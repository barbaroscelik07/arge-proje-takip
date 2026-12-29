// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { kartIslemiUygula, type DosyaBagi, type KartIslemi } from '@arge/veri'
import type { ArgeKopru, DokumanHazirlamaSonucu, SecilenDosya } from '../../../kullanici_programi/src/kopru'
import { adresAc as anaSurecteAc } from '../../../kullanici_programi/src/main/dokumanlar'
import { ctrlZ, kart, kartiGoster, kopruKur, seciliSekme, sekmeAc } from './yardimci/kart'
import { bas, bekle, dosyalar, hucreler, menuden, satirlar, yazilar } from './yardimci/kartSahnesi'
import { ekraniAc, kartiAc, olunca, programiAc, programiKaldir, programKur, sekme, tarayicidaAcilanlar, yazildi } from './yardimci/program'

// F3-31: Dosya / bağlantı alanı ve sütunu (TASARIM.md "Kullanıcının kendi tablosu, sütunu ve dosya / bağlantı alanı" 11–15, 19, 20).
const T = 'Stabilite sonuçları'
const FORMUL = 'Formülasyon ve Üretim'
const S1 = 'a0000001'
const RAPOR = { ad: 'Rapor.docx', saklama: 'kopya', yol: 'Rapor.docx', gorev: null, eklenme_tarihi: '2026-12-18T09:00:00.000Z', aciklama: null }

// Alan ("Talimat") ve tablo (Ay, Belge sütunları; bir satır)
function hazirla(alan: DosyaBagi | null = null, hucre: DosyaBagi | null = null) {
  let d = dosyalar({ dokumanlar: { dokumanlar: { d0000001: RAPOR } } })
  const yap = (islem: KartIslemi): string => {
    const s = kartIslemiUygula(Object.fromEntries(Object.entries(d).map(([k, x]) => [k, x.veri])), islem, new Date())
    if ('hata' in s) throw new Error(s.hata)
    d = { ...d, ...Object.fromEntries(Object.entries(s.degisen).map(([k, veri]) => [k, { ...d[k], veri }])) }
    return s.eklenen ?? ''
  }
  const a = yap({ tur: 'alanEkle', bolum: 'formulasyon', ad: 'Talimat', alanTuru: 'dosya' })
  const t = yap({ tur: 'tabloEkle', bolum: 'formulasyon', ad: T, sutunlar: [{ ad: 'Ay', tur: 'metin' }, { ad: 'Belge', tur: 'dosya' }] })
  const f = d.formulasyon.veri as { bilgiBolumleri: { formulasyon: { tablolar: Record<string, { sutunSirasi: string[] }> } } }
  const [ay, belge] = f.bilgiBolumleri.formulasyon.tablolar[t].sutunSirasi
  const yer = { tur: 'bilgi', bolum: 'formulasyon', tablo: t } as const
  yap({ tur: 'satirEkle', yer, satir: S1, sutun: ay, deger: '6. ay' })
  if (alan !== null) yap({ tur: 'deger', bolum: 'formulasyon', alan: a, deger: alan })
  if (hucre !== null) yap({ tur: 'satirDeger', yer, satir: S1, sutun: belge, deger: hucre })
  return d
}
let secilen: SecilenDosya
const dokumanHazirla = vi.fn<ArgeKopru['dokumanHazirla']>()
const dokumanVazgec = vi.fn(async () => undefined)
const dokumanAc = vi.fn<ArgeKopru['dokumanAc']>(async () => ({ durum: 'açıldı' }))
const adresAc = vi.fn<ArgeKopru['adresAc']>(async () => true)
const dokumanDurumlari = vi.fn<ArgeKopru['dokumanDurumlari']>(async () => ({}))
beforeEach(() => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
  secilen = { yol: 'C:\\Belgeler\\Not.pdf', ad: 'Not.pdf', agda: true, eklenemez: false }
  dokumanHazirla.mockReset().mockImplementation(async ({ saklama }) => ({ durum: 'hazır', dosya: { ad: 'Not.pdf', saklama, yol: saklama === 'kopya' ? 'Not.pdf' : '\\\\sunucu\\ortak\\Not.pdf' } }))
  for (const f of [dokumanVazgec, dokumanAc, adresAc, dokumanDurumlari]) f.mockClear()
})
async function goster(d = hazirla(), acik = true): Promise<void> {
  kopruKur(d, { dosyaSec: async () => secilen, dokumanHazirla, dokumanVazgec, dokumanAc, adresAc, dokumanDurumlari })
  await kartiGoster(acik)
}
const bolum = (): HTMLElement => screen.getByRole('region', { name: FORMUL })
const pencere = () => within(screen.getByRole('dialog'))
const dugme = (ad: string): HTMLButtonElement => pencere().getByRole('button', { name: ad }) as HTMLButtonElement
const secenek = (ad: string): Promise<void> => bas(pencere().getByRole('radio', { name: new RegExp(`^${ad}`) }))
const hucre = (): HTMLElement => hucreler(satirlar(T)[0])[1]
// Boş alandaki ve hücredeki düğme
const alandaSec = (): Promise<void> => bas(within(bolum()).getAllByRole('button', { name: '+ Dosya ya da bağlantı' })[0])
const hucredeSec = (): Promise<void> => bas(within(hucre()).getByRole('button', { name: '+ Dosya ya da bağlantı' }))
const alanAdi = (ad: string): HTMLElement => within(bolum()).getAllByRole('button', { name: ad })[0]
const dokumanlar = async (): Promise<string[]> => {
  await sekmeAc('Dokümanlar')
  const y = satirlar('Dokümanlar').map((s) => yazilar(s)[0])
  await sekmeAc('Bilgiler')
  return y
}
const adres = (a: string, ad = ''): void => {
  fireEvent.change(pencere().getByRole('textbox', { name: /^Adres/ }), { target: { value: a } })
  fireEvent.change(pencere().getByRole('textbox', { name: 'Görünen ad' }), { target: { value: ad } })
}

describe('dosya / bağlantı alanı (F3-31)', { timeout: 30_000 }, () => {
  afterEach(() => cleanup())

  it('Bitti: "Yeni dosya" alana bağlanıyor ve Dokümanlar listesine tek kayıt olarak giriyor; adın altında yeri; bir Ctrl+Z ikisini geri alıyor', async () => {
    await goster()
    const once = kart.degisiklik.mock.calls.length
    await alandaSec()
    expect([screen.getByRole('dialog').querySelector('h2')!.textContent, dugme('Ekle').disabled]).toEqual(['Talimat', true])
    await bas(dugme('Dosya seç'))
    await bas(dugme('Ekle'))
    expect(dokumanHazirla.mock.calls).toEqual([[{ kimlik: 'P-0001', kaynak: 'C:\\Belgeler\\Not.pdf', saklama: 'kopya' }]])
    expect([screen.queryByRole('dialog'), kart.degisiklik.mock.calls.length - once]).toEqual([null, 2]) // doküman kaydı ve bağ
    await bas(within(bolum()).getByRole('button', { name: 'Not.pdf' }))
    expect(dokumanAc.mock.calls).toEqual([['P-0001', { saklama: 'kopya', yol: 'Not.pdf' }]])
    expect(await dokumanlar()).toEqual(['PDFNot.pdfBilgiler › Talimat', 'DOCXRapor.docx'])
    await ctrlZ()
    expect([seciliSekme(), within(bolum()).queryByRole('button', { name: 'Not.pdf' })]).toEqual(['Bilgiler', null])
    expect(await dokumanlar()).toEqual(['DOCXRapor.docx'])
  })

  it('Bitti: "Projedeki bir doküman" hücreye bağlanıyor; başlıkta sütun ve satırın ilk hücresi; birden çok yer virgülle', async () => {
    await goster(hazirla({ dokuman: 'd0000001' }))
    await hucredeSec()
    expect(screen.getByRole('dialog').querySelector('h2')!.textContent).toBe('Belge · 6. ay')
    await secenek('Projedeki bir doküman')
    fireEvent.click(pencere().getByRole('option', { name: /Rapor\.docx/ }))
    await bas(dugme('Ekle'))
    expect(within(hucre()).getByRole('button', { name: 'Rapor.docx' })).toBeTruthy()
    expect(await dokumanlar()).toEqual([`DOCXRapor.docxBilgiler › Talimat, ${T}`])
  })

  it('Bitti: "İnternet adresi" bağlanıyor, Dokümanlar listesine girmiyor; tıklayınca program açmıyor, tarayıcıya veriyor', async () => {
    await goster()
    await alandaSec()
    await secenek('İnternet adresi')
    adres('ornek.test/sayfa')
    expect(dugme('Ekle').disabled).toBe(true)
    adres(' https://ornek.test/sayfa ')
    await bas(dugme('Ekle'))
    await bas(alanAdi('https://ornek.test/sayfa'))
    expect([adresAc.mock.calls, dokumanAc.mock.calls]).toEqual([[['https://ornek.test/sayfa']], []])
    expect(await dokumanlar()).toEqual(['DOCXRapor.docx'])
    await menuden(bolum(), 'Talimat: dosya işlemleri', 'Değiştir')
    adres('https://ornek.test/sayfa', 'Sayfa')
    await bas(dugme('Değiştir'))
    adresAc.mockResolvedValueOnce(false)
    await menuden(bolum(), 'Talimat: dosya işlemleri', 'Aç')
    expect([alanAdi('Sayfa').textContent, screen.getByRole('alert').textContent]).toEqual(['Sayfa', '"Sayfa" açılamadı.'])
  })

  it('Ana süreç yalnızca http ve https adresini tarayıcıya veriyor', async () => {
    const acilan: string[] = []
    const ac = async (a: string): Promise<void> => void acilan.push(a)
    for (const a of ['file:///C:/x', 'javascript:alert(1)', 'ornek.test', 'mailto:a@ornek.test', '\\\\sunucu\\x', 5 as never]) expect(await anaSurecteAc(a, ac)).toBe(false)
    expect([await anaSurecteAc(' http://ornek.test/ğ ', ac), await anaSurecteAc('https://ornek.test/a?b=1', () => Promise.reject(new Error('yok'))), acilan]).toEqual([true, false, ['http://ornek.test/%C4%9F']])
  })

  it('K14: "Kaldır" yalnızca alanı boşaltıyor; doküman listeden kaldırılırken kullanıldığı yer sayısı yazıyor, alan ve hücre boşalıyor, Ctrl+Z hepsini getiriyor', async () => {
    await goster(hazirla({ dokuman: 'd0000001' }, { dokuman: 'd0000001' }))
    await menuden(bolum(), 'Talimat: dosya işlemleri', 'Kaldır')
    expect(await dokumanlar()).toEqual([`DOCXRapor.docxBilgiler › ${T}`])
    await ctrlZ()
    await sekmeAc('Dokümanlar')
    await menuden(satirlar('Dokümanlar')[0], /satır: işlemler/, 'Listeden kaldır')
    expect(screen.getByRole('dialog').textContent).toContain('Bu doküman 2 alanda kullanılıyor.')
    await bas(dugme('Listeden kaldır'))
    await sekmeAc('Bilgiler')
    expect(within(bolum()).getAllByRole('button', { name: '+ Dosya ya da bağlantı' })).toHaveLength(2)
    await ctrlZ()
    expect(await dokumanlar()).toEqual([`DOCXRapor.docxBilgiler › Talimat, ${T}`])
  })

  it('K19: listeden kaldırılmış doküman gri yazıyla; "Değiştir" penceresinde kayıt seçili gelmiyor, düğmede "Değiştir" yazıyor', async () => {
    const d = hazirla({ dokuman: 'd0000001' })
    await goster({ ...d, dokumanlar: { ...d.dokumanlar, veri: { dokumanlar: { d0000002: { ...RAPOR, ad: 'Yeni.docx', yol: 'Yeni.docx' } } } } })
    expect(within(bolum()).getByText('Doküman listeden kaldırılmış')).toBeTruthy()
    await menuden(bolum(), 'Talimat: dosya işlemleri', 'Değiştir')
    expect(dugme('Değiştir').disabled).toBe(true)
    await secenek('Projedeki bir doküman')
    fireEvent.click(pencere().getByRole('option', { name: /Yeni\.docx/ }))
    await bas(dugme('Değiştir'))
    expect(within(bolum()).getByRole('button', { name: 'Yeni.docx' })).toBeTruthy()
  })

  it('"Değiştir": var olan kayıt seçili geliyor; önceki doküman listede kalıyor; bağlantı olarak eklenebiliyor', async () => {
    await goster(hazirla(null, { dokuman: 'd0000001' }))
    await menuden(hucre(), /Belge: dosya işlemleri/, 'Değiştir')
    expect(pencere().getByRole('option', { selected: true }).textContent).toContain('Rapor.docx')
    await secenek('Yeni dosya')
    await bas(dugme('Dosya seç'))
    fireEvent.click(pencere().getByRole('radio', { name: 'Ağdaki dosyaya bağlantı' }))
    await bas(dugme('Değiştir'))
    expect(dokumanHazirla.mock.calls[0][0].saklama).toBe('bağlantı')
    expect(await dokumanlar()).toEqual([`PDFNot.pdfBilgiler › ${T}`, 'DOCXRapor.docx'])
  })

  it('Dosya bulunamadıysa etiket alanda da görünüyor (K15); yalnızca bağlı dokümanlar denetleniyor', async () => {
    dokumanDurumlari.mockResolvedValue({ d0000001: 'bulunamadı' })
    await goster(hazirla({ dokuman: 'd0000001' }))
    expect(within(bolum()).getByText('Dosya bulunamadı')).toBeTruthy()
    cleanup()
    dokumanDurumlari.mockReset().mockResolvedValue({})
    await goster()
    expect(dokumanDurumlari).not.toHaveBeenCalled()
  })

  it('Kopyalanamayan ve yasak türdeki dosya bağlanmıyor, pencerede uyarı; kopyalanırken "Vazgeç" durduruyor', async () => {
    await goster()
    await alandaSec()
    await bas(dugme('Dosya seç'))
    dokumanHazirla.mockResolvedValueOnce({ durum: 'kopyalanamadı', hata: 'EIO' })
    await bas(dugme('Ekle'))
    expect(pencere().getByRole('alert').textContent).toBe('Dosya kopyalanamadı; doküman listeye eklenmedi.')
    secilen = { ...secilen, ad: 'x.exe', eklenemez: true }
    await bas(dugme('Dosya seç'))
    expect([pencere().getByRole('alert').textContent, dugme('Ekle').disabled]).toEqual(['Bu dosya türü eklenemez.', true])
    secilen = { ...secilen, ad: 'Not.pdf', eklenemez: false, buyuk: { kopya: true } }
    await bas(dugme('Dosya seç'))
    expect(pencere().getByText(/^Bu dosya 50 MB'den büyük\./)).toBeTruthy() // F3-31a
    let bitir: (s: DokumanHazirlamaSonucu) => void = () => undefined
    dokumanHazirla.mockImplementation(() => new Promise((r) => (bitir = r)))
    await bas(dugme('Ekle'))
    expect(dugme('Kopyalanıyor…').disabled).toBe(true)
    await bas(dugme('Vazgeç'))
    bitir({ durum: 'hazır', dosya: { ad: 'Not.pdf', saklama: 'kopya', yol: 'Not.pdf' } })
    await bekle()
    expect([dokumanVazgec.mock.calls.length, screen.queryByRole('dialog'), await dokumanlar()]).toEqual([1, null, ['DOCXRapor.docx']])
  })

  it('Bitti (F3-48): 50 MB notu gri yazıyla ve seçilen saklamaya göre; uyarı şeridinden ayrı', async () => {
    const not = (): HTMLElement | null => pencere().queryByText("Bu dosya 50 MB'den büyük. Tıklayınca tarayıcıyla indirilir; indirilen dosyada yaptığınız değişiklik projeye yansımaz.")
    const saklama = (ad: string): void => void fireEvent.click(pencere().getByRole('radio', { name: ad }))
    const gorunur = async (buyuk: SecilenDosya['buyuk']): Promise<boolean[]> => {
      secilen = { ...secilen, agda: true, buyuk }
      await bas(dugme('Dosya seç'))
      return ['Projeye kopyala', 'Ağdaki dosyaya bağlantı'].map((ad) => (saklama(ad), not() !== null))
    }
    await goster()
    await alandaSec()
    expect(await gorunur({ kopya: true })).toEqual([true, false])
    expect(await gorunur({ bağlantı: true })).toEqual([false, true])
    expect(await gorunur({ kopya: true, bağlantı: true })).toEqual([true, true])
    expect([not()!.style.color, pencere().queryByRole('alert')]).toEqual(['rgb(91, 101, 118)', null])
    dokumanHazirla.mockResolvedValueOnce({ durum: 'kopyalanamadı', hata: 'EIO' })
    await bas(dugme('Ekle'))
    expect([pencere().getByRole('alert').textContent, not() !== null]).toEqual(['Dosya kopyalanamadı; doküman listeye eklenmedi.', true])
    expect(await gorunur(undefined)).toEqual([false, false])
  })

  it('(20) Boş satırda dosyanın bağlanması ilk değerdir: üç seçenekte de satır kaydediliyor; vazgeçilirse kaydedilmiyor', async () => {
    await goster()
    const bosSatir = async (): Promise<HTMLElement> => {
      await bas(within(screen.getByRole('region', { name: T })).getByRole('button', { name: '+ Satır ekle' }))
      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' })
      await bekle()
      const s = satirlar(T).at(-1)!
      await bas(within(s).getByRole('button', { name: '+ Dosya ya da bağlantı' }))
      expect([screen.getByRole('dialog').querySelector('h2')!.textContent, satirlar(T).at(-1)]).toEqual(['Belge', s]) // satır pencere açıkken duruyor
      return s
    }
    const kayitli = (): string[] => {
      const t = Object.values((kart.son.formulasyon.veri as { bilgiBolumleri: { formulasyon: { tablolar: Record<string, { ad: string; satirSirasi: string[] }> } } }).bilgiBolumleri.formulasyon.tablolar).find((x) => x.ad === T)!
      return t.satirSirasi
    }
    await bosSatir()
    await bas(dugme('Vazgeç'))
    expect(kayitli()).toHaveLength(1)
    await bosSatir()
    await bas(dugme('Dosya seç'))
    await bas(dugme('Ekle'))
    expect(kayitli()).toHaveLength(2)
    await bosSatir()
    await secenek('Projedeki bir doküman')
    fireEvent.click(pencere().getByRole('option', { name: /Rapor\.docx/ }))
    await bas(dugme('Ekle'))
    await bosSatir()
    await secenek('İnternet adresi')
    adres('https://ornek.test')
    await bas(dugme('Ekle'))
    expect([kayitli().length, satirlar(T).map((s) => yazilar(s)[1])]).toEqual([4, ['+ Dosya ya da bağlantı', 'PDFNot.pdf', 'DOCXRapor.docx', expect.stringContaining('https://ornek.test')]])
    expect(screen.queryByText(/yazılamadı/)).toBeNull()
  })

  it('(20) Yapıştırma: yalnızca internet adresi; adres adresiyle kopyalanıyor', async () => {
    await goster(hazirla(null, { adres: 'https://ornek.test/a', ad: 'Sayfa' }))
    const pano: Record<string, string> = {}
    const olay = () => ({ clipboardData: { getData: (t: string) => pano[t] ?? '', setData: (t: string, m: string) => void (pano[t] = m) } })
    fireEvent.mouseDown(hucre())
    fireEvent.mouseUp(document.body)
    await bekle()
    fireEvent.copy(document.activeElement!, olay())
    expect(pano['text/plain']).toBe('https://ornek.test/a')
    pano['text/plain'] = 'Rapor.docx'
    fireEvent.paste(document.activeElement!, olay())
    await bekle()
    expect(bolum().querySelector('li')!.textContent).toBe(`${T} · Belge · Rapor.docx (uygun değer değil)`)
    pano['text/plain'] = 'http://ornek.test/b'
    fireEvent.paste(document.activeElement!, olay())
    await bekle()
    expect(within(hucre()).getByRole('button', { name: 'http://ornek.test/b' })).toBeTruthy()
  })

  it('Salt okunur kartta menü ve ekleme yok, ada basınca açılıyor', async () => {
    await goster(hazirla({ dokuman: 'd0000001' }), false)
    expect(within(bolum()).queryByRole('button', { name: /işlemleri|ekle|\+/ })).toBeNull()
    await bas(within(bolum()).getByRole('button', { name: 'Rapor.docx' }))
    expect(dokumanAc).toHaveBeenCalledTimes(1)
  })

  it('Pencere ekrandan kalkarsa (bağlanacağı yer silindi, kart kapandı) süren kopyalama duruyor', async () => {
    await goster()
    await alandaSec()
    await bas(dugme('Dosya seç'))
    dokumanHazirla.mockImplementation(() => new Promise(() => undefined))
    await bas(dugme('Ekle'))
    cleanup()
    expect(dokumanVazgec).toHaveBeenCalledTimes(1)
  })
})

describe('programın tamamıyla (F3-31)', { timeout: 60_000 }, () => {
  afterEach(programiKaldir)
  it('Bitti: dosya kopyalanıyor, alana bağlanıyor ve program yeniden açılınca duruyor; adres tarayıcıya veriliyor', async () => {
    tarayicidaAcilanlar.length = 0
    const { o } = await programKur()
    await ekraniAc()
    await kartiAc()
    await olunca(() => bolum())
    for (const ad of ['Talimat', 'Kaynak']) {
      await menuden(bolum(), `${FORMUL}: ekle`, 'Alan ekle')
      fireEvent.change(pencere().getByRole('textbox', { name: 'Alan adı' }), { target: { value: ad } })
      fireEvent.change(pencere().getByRole('combobox', { name: 'Alan türü' }), { target: { value: 'dosya' } })
      await bas(dugme('Ekle'))
      await olunca(() => within(bolum()).getByText(ad))
    }
    await alandaSec()
    await bas(dugme('Dosya seç'))
    await olunca(() => pencere().getByText('Not.pdf'))
    await bas(dugme('Ekle'))
    await olunca(() => within(bolum()).getByRole('button', { name: 'Not.pdf' }))
    await alandaSec()
    await secenek('İnternet adresi')
    adres('https://ornek.test')
    await bas(dugme('Ekle'))
    await olunca(() => alanAdi('https://ornek.test'))
    await yazildi()
    cleanup()
    await programiAc(o)
    await ekraniAc()
    await kartiAc()
    await olunca(() => within(bolum()).getByRole('button', { name: 'Not.pdf' }))
    await bas(alanAdi('https://ornek.test'))
    await olunca(() => expect(tarayicidaAcilanlar).toEqual(['https://ornek.test/']))
    expect(existsSync(join(o.agYolu, 'projeler', 'P-0001', 'dokumanlar', 'Not.pdf'))).toBe(true)
    expect(readdirSync(join(o.agYolu, 'projeler', 'P-0001', 'dokumanlar'))).toHaveLength(1)
    await sekme('Dokümanlar')
    await olunca(() => expect(yazilar(satirlar('Dokümanlar')[0])[0]).toBe('PDFNot.pdfBilgiler › Talimat'))
  })
})
