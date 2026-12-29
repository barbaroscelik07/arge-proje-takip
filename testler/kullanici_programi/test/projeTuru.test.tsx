// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { BAKIM_BOLUMU, bolumuOku, kayitYaz, tabloAlaniDegeri, VERI_SEMA_SURUMU } from '@arge/veri'
import { hucreDuzenleyici } from '../../../kullanici_programi/src/main/hucreDuzenleme'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { izlenenKayit, veriIsleyicileri } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { webdav } from '../../veri/test/yardimci/webdav'
import { baskaBilgisayar, bekle, dugmeyeBas, ekraniAc, kullaniciCikti, olunca, program, programiKaldir, programKur, soruCikmiyor, soruPenceresi, yazildi, yenile } from './yardimci/program'

// F4-25: Ürün adının altındaki tür (TASARIM.md "Projeler listesinde tür ve filtre" 1–5), çalışan programda. Menünün kendisi ortak
// parçadır (testler/arayuz). Projeler uydurmadır.
beforeEach(async () => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
  await programKur(['Alfa', 'Beta'])
  webdav.kur(program.o.agYolu)
})
afterEach(async () => {
  if (soruPenceresi() !== null) await dugmeyeBas('Sonra karar ver')
  await programiKaldir()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})

const tur = (ad = 'Alfa'): HTMLElement => screen.getByRole('button', { name: new RegExp(`^${ad}: Tür:`) })
const menuAc = async (ad = 'Alfa'): Promise<void> => {
  fireEvent.click(tur(ad))
  await bekle()
}
const secenekler = (): string[] => screen.getAllByRole('option').map((o) => o.textContent!)
const sec = async (ad: string): Promise<void> => {
  fireEvent.click(screen.getByRole('option', { name: ad }))
  await bekle(10)
}
const kutu = (): HTMLInputElement => screen.getByRole('textbox', { name: 'Başka tür yazın' }) as HTMLInputElement
const kutuyaYaz = async (yazi: string): Promise<void> => {
  kutu().focus()
  fireEvent.change(kutu(), { target: { value: yazi } })
  await bekle()
}
const kutudanYaz = async (yazi: string): Promise<void> => {
  await kutuyaYaz(yazi)
  fireEvent.keyDown(kutu(), { key: 'Enter' })
  await bekle(10)
}
const agdaki = async (kimlik = 'P-0001'): Promise<unknown> => tabloAlaniDegeri((await bolumuOku(join(program.o.agYolu, 'projeler', kimlik), 'genel')).esas!.kayit.veri as never, 'proje_turu')
const agdaOlunca = (deger: string | null, kimlik?: string): Promise<void> => olunca(async () => expect(await agdaki(kimlik)).toBe(deger), 8000)
const kayitSayisi = async (): Promise<number> => (await bolumuOku(join(program.o.agYolu, 'projeler', 'P-0001'), 'genel')).kayitlar.size
async function baskasiYazdi(yeni: string, gorulen: string | null, kimlik = 'P-0001'): Promise<void> {
  const o = baskaBilgisayar()
  const oto = new OtomatikKayit(izlenenKayit(o))
  await hucreDuzenleyici(o, oto)({ kimlik, hucreler: [{ alan: 'proje_turu', gorulen, yeni }] })
  await oto.hemenKaydet(kimlik, 'genel')
}
const seritler = (): string[] => [...document.querySelectorAll('[role="note"], [role="alert"]')].map((s) => s.textContent!)

describe('ürün adının altındaki tür (F4-25)', { timeout: 60_000 }, () => {
  it('Bitti: listeden seçme, serbest yazma, boşaltma ve Ctrl+Z; ayrı sütun yok, özet ve seçim değişmiyor', async () => {
    await ekraniAc()
    expect([...document.querySelectorAll('thead th')].map((x) => x.textContent)).not.toContain('Tür')
    expect(tur().textContent).toBe('Tür seçin')
    await menuAc()
    expect(secenekler()).toEqual(['Jenerik', 'Lansman', 'Yeni Ürün', 'İyileştirme', 'Pasif'])
    await sec('İyileştirme')
    expect(tur().textContent).toBe('İyileştirme')
    await agdaOlunca('İyileştirme') // liste değişikliği, ağdaki hali okunduktan sonra kayda verir

    await menuAc('Beta')
    await kutudanYaz(' Ortak geliştirme ')
    await agdaOlunca('Ortak geliştirme', 'P-0002')
    expect(tur('Beta').textContent).toBe('Ortak geliştirme')
    await menuAc() // projelerde kullanılan tür öteki projede de önerilir
    expect(secenekler()).toEqual(['Jenerik', 'Lansman', 'Yeni Ürün', 'İyileştirme', 'Pasif', 'Ortak geliştirme'])

    await sec('İyileştirme') // seçili türe yeniden basmak boşaltır
    await agdaOlunca(null)
    expect(tur().textContent).toBe('Tür seçin')
    fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true })
    await bekle(10)
    await agdaOlunca('İyileştirme')
    expect(tur().textContent).toBe('İyileştirme')
    expect([document.querySelectorAll('tbody tr[aria-selected="true"]').length, document.querySelector('tr[data-ayrinti]')]).toEqual([0, null])
  })

  it('Bitti: listede olmayan kayıtlı tür değişmiyor; yeni kayıt oluşmuyor', async () => {
    await baskasiYazdi('Eski tür', null)
    const once = await kayitSayisi()
    await ekraniAc()
    await yenile()
    await olunca(() => expect(tur().textContent).toBe('Eski tür'))
    await menuAc()
    expect(secenekler()).toContain('Eski tür')
    fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Escape' })
    await bekle(10)
    await yazildi()
    expect([await agdaki(), await kayitSayisi()]).toEqual(['Eski tür', once])
  })

  it('Çöpteki projede ve bakımda tür yalnızca yazıdır; bakım başlarken açık menü kapanıyor, bitince kendiliğinden açılmıyor', async () => {
    await baskasiYazdi('Jenerik', null)
    await ekraniAc()
    await yenile()
    await olunca(() => expect(tur().textContent).toBe('Jenerik'))
    await menuAc()
    let onceki: string[] = []
    const bakim = async (n: number, acik: boolean): Promise<void> => void (onceki = [(await kayitYaz(join(program.o.agYolu, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n, dayanak: onceki, tarih: new Date().toISOString(), veri: { acik }, degisenAlanlar: [] }))])
    await bakim(1, true)
    await program.kurulum.izleyici.denetle()
    await olunca(() => expect(screen.queryByRole('button', { name: /^Alfa: Tür/ })).toBeNull())
    expect([document.querySelector('[role="rowheader"]')!.textContent, screen.queryByRole('listbox')]).toEqual(['AlfaJenerik', null])
    await bakim(2, false)
    await program.kurulum.izleyici.denetle()
    await olunca(() => expect(tur().textContent).toBe('Jenerik'))
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('Menü açıkken başkası türü değiştirdi: sorusuz ezilmiyor, iki değer soruluyor', async () => {
    await ekraniAc()
    await menuAc()
    await baskasiYazdi('Pasif', null)
    await yenile()
    await bekle(50)
    await sec('Jenerik')
    await olunca(() => expect(soruPenceresi()).not.toBeNull(), 8000)
    expect(['Jenerik', 'Pasif'].filter((d) => !soruPenceresi()!.textContent!.includes(d))).toEqual([])
  })

  it('Menü açıkken başkası aynı türü yazdı: onu seçmek türü boşaltmıyor, soru çıkmıyor', async () => {
    await baskasiYazdi('Lansman', null)
    await ekraniAc()
    await yenile()
    await olunca(() => expect(tur().textContent).toBe('Lansman'))
    await menuAc()
    await baskasiYazdi('Jenerik', 'Lansman')
    await yenile()
    await bekle(50)
    await sec('Jenerik')
    await yazildi()
    await soruCikmiyor()
    expect([tur().textContent, await agdaki()]).toEqual(['Jenerik', 'Jenerik'])
  })

  it('Yazılan türden fareyle çıkılınca kaydediliyor; o sırada başkasının yazdığı soruluyor', async () => {
    await ekraniAc()
    await menuAc()
    await kutuyaYaz('Ortak')
    await baskasiYazdi('Pasif', null)
    await yenile()
    await bekle(50)
    await kullaniciCikti(kutu())
    await olunca(() => expect(soruPenceresi()).not.toBeNull(), 8000)
    expect(['Ortak', 'Pasif'].filter((d) => !soruPenceresi()!.textContent!.includes(d))).toEqual([])
  })

  it('Tür yazılırken proje başka bilgisayarda çöpe taşındı: yazı satır kalkmadan alınıyor, şeritte alanın adı "Tür"', async () => {
    await ekraniAc()
    await menuAc()
    await kutuyaYaz('Ortak')
    await veriIsleyicileri(baskaBilgisayar()).copKutusu!({ kimlikler: ['P-0001'], copte: true })
    await yenile()
    await olunca(() => expect(document.querySelectorAll('[role="rowheader"]')).toHaveLength(1))
    await olunca(() => expect(seritler()).toEqual(['Yazmakta olduğunuz "Tür" alanı kaydedildi.Tamam']), 5000)
    await yazildi()
    expect(await agdaki()).toBe('Ortak')
    await dugmeyeBas('Tamam')
  })
})
