// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ArgeKopru, DokumanHazirlamaSonucu } from '../../../kullanici_programi/src/kopru'
import { AKTARILIYOR } from '../../../kullanici_programi/src/renderer/src/kapaliNedeni'
import { ProjeKarti } from '../../../kullanici_programi/src/renderer/src/ProjeKarti'
import { kart, kopruKur, RAPORSUZ, sekmeAc } from './yardimci/kart'
import { bas, bekle, dosyalar, menuden } from './yardimci/kartSahnesi'

// F3-43: Pencere açıkken ekran salt okunur oluyor (TASARIM.md "Ekran salt okunur olurken yarım kalan yazı" 3): pencere kapanmaz,
// kaydetme düğmesi soluktur ve nedeni yazar, yazılanlar durur; salt okunurluk kalkınca düğme açılır. Veriler uydurmadır.
const GECIKMELI = vi.fn<ArgeKopru['dokumanHazirla']>()
let yenile: (ek: { aktariliyor: boolean }) => Promise<void>
beforeEach(async () => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
  GECIKMELI.mockReset().mockResolvedValue({ durum: 'hazır', dosya: { ad: 'Not.pdf', saklama: 'kopya', yol: 'Not.pdf' } })
  kopruKur(dosyalar({ dokumanlar: { dokumanlar: {} } }), { dosyaSec: async () => ({ yol: 'C:\\Belgeler\\Not.pdf', ad: 'Not.pdf', agda: true, eklenemez: false }), dokumanHazirla: GECIKMELI, dokumanVazgec: async () => undefined })
  const oge = (aktariliyor: boolean): JSX.Element => <ProjeKarti kimlik="P-0001" ad="Ürün A" surum={null} duzenlemeAcik aktariliyor={aktariliyor} onProjeler={() => undefined} onCopeTasi={() => undefined} onGeriYukle={() => undefined} raporlar={RAPORSUZ} />
  const { rerender } = render(oge(false))
  await bekle()
  yenile = async ({ aktariliyor }) => {
    rerender(oge(aktariliyor))
    await bekle()
  }
})
afterEach(() => {
  cleanup()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})

const pencere = () => within(screen.getByRole('dialog'))
const yaz = (yazi: string, sira = 0): void => void fireEvent.change(pencere().getAllByRole('textbox')[sira] ?? pencere().getAllByRole('combobox')[0], { target: { value: yazi } })
const bolum = (ad: string): HTMLElement => screen.getByRole('region', { name: ad })
const bolumMenusu = (ne: string): Promise<void> => menuden(bolum('Patent Bilgileri'), 'Patent Bilgileri: ekle', ne)
const dugmeye = (ad: string): Promise<void> => bas(screen.getAllByRole('button', { name: ad })[0])
const UYDURMA = 'Uydurma yazı'

const PENCERELER: [string, () => Promise<void>, () => void | Promise<void>, string][] = [
  ['Bölüm ekle', () => dugmeye('+ Bölüm ekle'), () => yaz(UYDURMA), 'Ekle'],
  ['Alan ekle', () => bolumMenusu('Alan ekle'), () => yaz(UYDURMA), 'Ekle'],
  ['Tablo ekle', () => bolumMenusu('Tablo ekle'), () => (yaz(UYDURMA), yaz('Ay', 1)), 'Tablo ekle'],
  ['Sütun ekle', async () => bas(within(bolum('Patent Bilgileri')).getByRole('button', { name: '+ Sütun ekle' })), () => yaz(UYDURMA), 'Sütun ekle'],
  ['Bölümü yeniden adlandır', () => menuden(bolum('Patent Bilgileri'), /işlemleri/, 'Yeniden adlandır'), () => yaz(UYDURMA), 'Kaydet'],
  ['Etkin madde ekle', async () => (await sekmeAc('Etkin Madde'), dugmeye('+ Etkin madde ekle')), () => yaz(UYDURMA), 'Ekle'],
  ['Görev ekle', async () => (await sekmeAc('Görevler'), dugmeye('+ Görev ekle')), () => {
    yaz(UYDURMA)
    const s = pencere().getByRole('combobox') as HTMLSelectElement
    fireEvent.change(s, { target: { value: s.options[1].value } })
  }, 'Ekle'],
  ['Kategori ekle', async () => (await sekmeAc('Tedarik'), dugmeye('+ Kategori ekle')), () => yaz(UYDURMA), 'Ekle'],
  ['Doküman ekle', async () => (await sekmeAc('Dokümanlar'), dugmeye('+ Doküman ekle')), async () => {
    await bas(pencere().getByRole('button', { name: /Dosya seç/ }))
    yaz(UYDURMA)
  }, 'Ekle']
]

const veriler = (): string => JSON.stringify(kart.son)
const degeri = (o: Element): string => (o as HTMLInputElement).value

describe('açık pencere varken ekran salt okunur oluyor (F3-43)', () => {
  it.each(PENCERELER)('Bitti: "%s" kapanmıyor; düğme soluk, nedeni yazıyor, yazılanlar duruyor; salt okunurluk kalkınca kaydediliyor', async (_, ac, doldur, dugmeAdi) => {
    await ac()
    await doldur()
    const dugme = (): HTMLButtonElement => pencere().getByRole('button', { name: dugmeAdi }) as HTMLButtonElement
    const girilenler = (): string[] => [...screen.getByRole('dialog').querySelectorAll('input[type="text"], select')].map(degeri)
    expect([dugme().disabled, pencere().getByRole('status').textContent]).toEqual([false, ''])
    const once = girilenler()
    await yenile({ aktariliyor: true })
    expect([dugme().disabled, pencere().getByRole('status').textContent, girilenler()]).toEqual([true, AKTARILIYOR, once])
    const veri = veriler()
    await bas(dugme())
    expect([veriler() === veri, screen.queryByRole('dialog') !== null]).toEqual([true, true])
    await yenile({ aktariliyor: false })
    expect([dugme().disabled, pencere().getByRole('status').textContent, girilenler()]).toEqual([false, '', once])
    await bas(dugme())
    await bekle()
    expect([screen.queryByRole('dialog'), veriler().includes(UYDURMA)]).toEqual([null, true])
  })

  it.each(['Doküman ekle', 'Dosya / bağlantı'])('Dosya kopyalanırken salt okunur oldu ("%s"): pencere kapanmıyor, doküman kaybolmuyor; düğme açılınca yeniden kopyalanmadan ekleniyor', async (ne) => {
    let bitir!: (s: DokumanHazirlamaSonucu) => void
    GECIKMELI.mockReturnValue(new Promise((r) => (bitir = r)))
    if (ne === 'Doküman ekle') {
      await sekmeAc('Dokümanlar')
      await dugmeye('+ Doküman ekle')
    } else {
      await bolumMenusu('Alan ekle')
      yaz('Talimat')
      fireEvent.change(pencere().getByRole('combobox'), { target: { value: 'dosya' } })
      await bas(pencere().getByRole('button', { name: 'Ekle' }))
      await dugmeye('+ Dosya ya da bağlantı')
    }
    await bas(pencere().getByRole('button', { name: /Dosya seç/ }))
    await bas(pencere().getByRole('button', { name: 'Ekle' }))
    await yenile({ aktariliyor: true })
    bitir({ durum: 'hazır', dosya: { ad: 'Not.pdf', saklama: 'kopya', yol: 'Not.pdf' } })
    await bekle()
    const dugme = (): HTMLButtonElement => pencere().getByRole('button', { name: 'Ekle' }) as HTMLButtonElement
    expect([dugme().disabled, pencere().getByRole('status').textContent, veriler().includes('Not.pdf')]).toEqual([true, AKTARILIYOR, false])
    await yenile({ aktariliyor: false })
    await bas(dugme())
    await bekle()
    expect([screen.queryByRole('dialog'), GECIKMELI.mock.calls.length, veriler().match(/"ad":"Not\.pdf"/g)?.length]).toEqual([null, 1, 1])
  })

  it('Henüz kaydı olmayan boş satırın "Dosya / bağlantı" penceresi de kapanmıyor', async () => {
    await bolumMenusu('Tablo ekle')
    yaz('Belgeler')
    yaz('Belge', 1)
    await bas(pencere().getByRole('combobox', { name: /^Sütun türü/ }))
    await bas(screen.getAllByRole('option').find((o) => o.textContent === 'Dosya / bağlantı')!)
    await bas(pencere().getByRole('button', { name: 'Tablo ekle' }))
    const tablo = screen.getByRole('grid', { name: 'Belgeler' }).closest('[data-yer]') as HTMLElement
    await bas(within(tablo).getByRole('button', { name: '+ Satır ekle' }))
    await bas(within(tablo).getByRole('button', { name: '+ Dosya ya da bağlantı' }))
    await bas(pencere().getByRole('radio', { name: /^İnternet adresi/ }))
    fireEvent.change(pencere().getByRole('textbox', { name: /^Adres/ }), { target: { value: 'https://ornek.example' } })
    await yenile({ aktariliyor: true })
    expect([pencere().getByRole('status').textContent, degeri(pencere().getByRole('textbox', { name: /^Adres/ }))]).toEqual([AKTARILIYOR, 'https://ornek.example'])
    await yenile({ aktariliyor: false })
    await bas(pencere().getByRole('button', { name: 'Ekle' }))
    await bekle()
    expect([screen.queryByRole('dialog'), veriler().includes('https://ornek.example')]).toEqual([null, true])
  })
})
