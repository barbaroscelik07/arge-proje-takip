// @vitest-environment jsdom
import { act, cleanup, fireEvent } from '@testing-library/react'
import { rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { BAKIM_BOLUMU, bilgiAlaniDegeri, bolumuOku, kayitYaz, tabloAlaniDegeri, VERI_SEMA_SURUMU } from '@arge/veri'
import { hucreDuzenleyici } from '../../../kullanici_programi/src/main/hucreDuzenleme'
import { kapanistaKaydet } from '../../../kullanici_programi/src/main/kurulum'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { bilgiDegistir, projeKartiniGetir } from '../../../kullanici_programi/src/main/projeKartiVerisi'
import { izlenenKayit } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { CIFT_TIKLAMA_MS } from '../../../kullanici_programi/src/renderer/src/TopluDegistirme'
import type { KartIslemi, ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { webdav } from '../../veri/test/yardimci/webdav'
import { alan, baskaBilgisayar, baslik, bosKutuyuAc, bekle, dugmeyeBas, ekraniAc, hucre, kartiAc, kullaniciCikti, listeYazisi, olunca, P, program, programiAc, programiKaldir, programKur, satir, sekme, soruPenceresi, tabloSatirlari, yazildi, yenile, otursun } from './yardimci/program'

// F3-50: Kutu ya da pencere açıkken başkasının değişikliği geldi (TASARIM.md "Kayıt kuralları" 4; YOL_HARITASI.md F3-P11 tablosu).
// Çalışan programın tamamı denenir. Veriler uydurmadır.
const yaz = async (yazi: string): Promise<HTMLElement> => {
  const kutu = document.activeElement as HTMLElement
  fireEvent.change(kutu, { target: { value: yazi } })
  await bekle()
  return kutu
}
const enter = async (kutu: HTMLElement): Promise<void> => {
  fireEvent.keyDown(kutu, { key: 'Enter' })
  await otursun()
}
const kutuAc = async (ad: string, yazi: string): Promise<HTMLElement> => {
  fireEvent.click(alan(ad))
  return yaz(yazi)
}
const hucreAc = async (sutun: string, yazi: string): Promise<HTMLElement> => {
  fireEvent.doubleClick(hucre(sutun))
  const kutu = hucre(sutun).querySelector('input')!
  fireEvent.change(kutu, { target: { value: yazi } })
  await bekle()
  return kutu
}
const denetle = (): Promise<unknown> => program.kurulum.izleyici.denetle()
const yenilensin = async (): Promise<void> => {
  await denetle()
  await yenile()
  await otursun()
}
async function kartta(): Promise<void> {
  await ekraniAc()
  await kartiAc()
  await olunca(() => expect(alan('Doz')).toBeDefined())
  await bekle(100) // ağdan okundu
}
const deger = (a: string, d: string | null): KartIslemi => ({ tur: 'deger', bolum: 'genel', alan: a, deger: d })
// Başka bir bilgisayar kartta değişiklik yapıyor.
async function baskasi(islem: KartIslemi | ((k: ProjeKartiVerisi) => KartIslemi), bolum = 'genel'): Promise<void> {
  const o = baskaBilgisayar()
  const oto = new OtomatikKayit(izlenenKayit(o))
  const k = (await projeKartiniGetir(o, P, oto)) as ProjeKartiVerisi
  expect(bilgiDegistir(oto, { kimlik: P, dosyalar: k.dosyalar, islem: typeof islem === 'function' ? islem(k) : islem }).durum).toBe('alındı')
  await oto.hemenKaydet(P, bolum)
}
async function menuden(ad: string, ne: string): Promise<void> {
  fireEvent.click(document.querySelector<HTMLElement>(`button[aria-label^="${ad}"][aria-label*="işlemleri"]`)!)
  await bekle()
  fireEvent.click([...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((x) => x.textContent!.includes(ne))!)
  await bekle()
}
async function baskasiListede(yeni: string, gorulen: string | null = null, kimlik = P): Promise<void> {
  const o = baskaBilgisayar()
  const oto = new OtomatikKayit(izlenenKayit(o))
  await hucreDuzenleyici(o, oto)({ kimlik, hucreler: [{ alan: 'durum', gorulen, yeni }] })
  await oto.hemenKaydet(kimlik, 'genel')
}
const bolum = async (ad = 'genel', kimlik = P): ReturnType<typeof bolumuOku> => bolumuOku(join(program.o.agYolu, 'projeler', kimlik), ad)
const veri = async (ad = 'genel', kimlik = P): Promise<never> => (await bolum(ad, kimlik)).esas!.kayit.veri as never
const doz = async (): Promise<unknown> => bilgiAlaniDegeri(await veri(), 'genel', 'doz')
const kayitSayisi = async (ad = 'genel'): Promise<number> => (await bolum(ad)).kayitlar.size
// Çakışma soruluyor, iki değer de görünüyor.
async function soruluyor(...degerler: string[]): Promise<void> {
  await olunca(() => expect(soruPenceresi()).not.toBeNull(), 8000)
  expect(degerler.filter((d) => !soruPenceresi()!.textContent!.includes(d))).toEqual([])
}
const sorulmuyor = async (): Promise<void> => {
  for (let i = 0; i < 4; i++) {
    await yenilensin()
    expect(soruPenceresi()).toBeNull()
  }
}

beforeEach(async () => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
  await programKur(['Deneme Ürün', 'İkinci Ürün'])
  webdav.kur(program.o.agYolu)
})
afterEach(async () => {
  if (soruPenceresi() !== null) await dugmeyeBas('Sonra karar ver')
  vi.restoreAllMocks()
  await programiKaldir()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})

describe('kutuda yazarken aynı alana gelen değişiklik (F3-50)', { timeout: 60_000 }, () => {
  it('Kart: başkası aynı alanı değiştirdi, kullanıcı Enter\'a bastı: çakışma soruluyor, iki değer görünüyor', async () => {
    await kartta()
    const kutu = await kutuAc('Doz', '5 mg')
    await baskasi(deger('doz', '8 mg'))
    await yenilensin()
    await enter(kutu)
    await soruluyor('5 mg', '8 mg')
    expect(await kayitSayisi()).toBe(3) // ilk ve iki değer
  })

  it.each([
    ['Tab ile çıkıldı', async (k: HTMLElement) => (fireEvent.keyDown(k, { key: 'Tab' }), kullaniciCikti(k))],
    ['başka yere tıklandı', kullaniciCikti]
  ])('Kart: %s: yine soruluyor', async (_, cik) => {
    await kartta()
    const kutu = await kutuAc('Doz', '5 mg')
    await baskasi(deger('doz', '8 mg'))
    await yenilensin()
    await cik(kutu)
    await otursun()
    await soruluyor('5 mg', '8 mg')
  })

  it('Liste: başkası aynı hücreyi değiştirdi: çakışma soruluyor, iki değer görünüyor', async () => {
    await ekraniAc()
    const kutu = await hucreAc('Durum', 'Beklemede')
    await baskasiListede('Devam ediyor')
    await yenilensin()
    await enter(kutu)
    await soruluyor('Beklemede', 'Devam ediyor')
  })

  it.each(['kart', 'liste'])('%s: başkası aynı değeri yazdı: soru yok, kayıt eklenmiyor', async (yer) => {
    await (yer === 'kart' ? kartta() : ekraniAc())
    const kutu = await (yer === 'kart' ? kutuAc('Doz', '5 mg') : hucreAc('Durum', 'Beklemede'))
    await (yer === 'kart' ? baskasi(deger('doz', '5 mg')) : baskasiListede('Beklemede'))
    await yenilensin()
    await enter(kutu)
    await yazildi()
    await sorulmuyor()
    expect(await kayitSayisi()).toBe(2)
    expect([await doz(), tabloAlaniDegeri(await veri(), 'durum')]).toEqual(yer === 'kart' ? ['5 mg', null] : [null, 'Beklemede'])
  })

  it.each(['kart', 'liste'])('%s: başkası başka bir alanı değiştirdi: ikisi de kalıyor, soru yok', async (yer) => {
    await (yer === 'kart' ? kartta() : ekraniAc())
    const kutu = await (yer === 'kart' ? kutuAc('Doz', '5 mg') : hucreAc('Durum', 'Beklemede'))
    await baskasi(deger('farmasotik_form', 'Tablet'))
    await yenilensin()
    await enter(kutu)
    await yazildi()
    await sorulmuyor()
    expect(bilgiAlaniDegeri(await veri(), 'genel', 'farmasotik_form')).toBe('Tablet')
    expect([await doz(), tabloAlaniDegeri(await veri(), 'durum')]).toEqual(yer === 'kart' ? ['5 mg', null] : [null, 'Beklemede'])
    if (yer === 'kart') expect([alan('Doz').textContent, alan('Farmasötik form').textContent]).toEqual(['5 mg', 'Tablet'])
  })

  it.each(['kart', 'liste'])('%s: kullanıcı değiştirmeden çıktı, başkası değiştirdi: onun değeri kalıyor, kayıt yazılmıyor', async (yer) => {
    if (yer === 'kart') await baskasi(deger('doz', '5 mg'))
    else await baskasiListede('Beklemede')
    await yenilensin()
    await (yer === 'kart' ? kartta() : ekraniAc())
    const kutu = await (yer === 'kart' ? kutuAc('Doz', '5 mg') : hucreAc('Durum', 'Beklemede'))
    if (yer === 'kart') await baskasi(deger('doz', '8 mg'))
    else await baskasiListede('Devam ediyor', 'Beklemede')
    await yenilensin()
    await enter(kutu)
    await yazildi()
    await sorulmuyor()
    expect([await kayitSayisi(), await doz(), tabloAlaniDegeri(await veri(), 'durum')]).toEqual(yer === 'kart' ? [3, '8 mg', null] : [3, null, 'Devam ediyor'])
    if (yer === 'kart') expect(alan('Doz').textContent).toBe('8 mg')
    else expect(listeYazisi('Durum')).toContain('Devam ediyor')
  })

  it('Sonra açılan kutu ekrandaki son değere göre veriliyor: soru yok', async () => {
    await kartta()
    const ilk = await kutuAc('Farmasötik form', 'Tablet')
    await baskasi(deger('doz', '8 mg'))
    await yenilensin()
    await enter(ilk)
    await enter(await kutuAc('Doz', '5 mg'))
    await yazildi()
    await sorulmuyor()
    expect([await doz(), bilgiAlaniDegeri(await veri(), 'genel', 'farmasotik_form')]).toEqual(['5 mg', 'Tablet'])
  })

  it('Vazgeçilen kutu yeniden açılınca ekrandaki son değer geçerli: soru yok', async () => {
    await kartta()
    const kutu = await kutuAc('Doz', '5 mg')
    await baskasi(deger('doz', '8 mg'))
    await yenilensin()
    fireEvent.keyDown(kutu, { key: 'Escape' })
    await bekle()
    expect(alan('Doz').textContent).toBe('8 mg')
    await enter(await kutuAc('Doz', '6 mg'))
    await yazildi()
    await sorulmuyor()
    expect(await doz()).toBe('6 mg')
  })
})

describe('düzenlenen öteki kutular ve pencereler (F3-50)', { timeout: 60_000 }, () => {
  it('Başlık (Ürün adı)', async () => {
    await kartta()
    fireEvent.click(baslik().querySelector('button')!)
    const kutu = await yaz('Ad A')
    await baskasi(deger('urun_adi', 'Ad B'))
    await yenilensin()
    await enter(kutu)
    await soruluyor('Ad A', 'Ad B')
  })

  it('Uzun açıklama', async () => {
    await kartta()
    bosKutuyuAc('Formülasyon')
    const kutu = await yaz('Yazı A')
    await baskasi({ tur: 'aciklama', alan: 'formulasyon_aciklamasi', metin: 'Yazı B' })
    await yenilensin()
    await kullaniciCikti(kutu)
    await otursun()
    await soruluyor('Yazı A', 'Yazı B')
  })

  it.each(['sayı ve birim', 'çoklu seçim'])('Birden çok kutulu giriş (%s): fareyle ya da Tab ile çıkılınca soruluyor', async (tur) => {
    await kartta()
    await baskasi({ tur: 'bolumEkle', ad: 'Uydurma bölüm' })
    await baskasi((k) => ({ tur: 'alanEkle', bolum: k.bolumler.find((b) => b.ad === 'Uydurma bölüm')!.kimlik, ad: 'Uydurma alan', ...(tur === 'çoklu seçim' ? { alanTuru: 'coklu_secim', secenekler: ['Seçenek A', 'Seçenek B'] } : { alanTuru: 'sayi_birim', secenekler: ['mg', 'g'] }) }) as KartIslemi)
    await yenilensin()
    await olunca(() => expect(alan('Uydurma alan')).toBeDefined())
    fireEvent.click(alan('Uydurma alan'))
    const kutu = document.activeElement as HTMLElement
    if (tur === 'çoklu seçim') fireEvent.click(kutu)
    else await yaz('5')
    await baskasi((k) => {
      const b = k.bolumler.find((x) => x.ad === 'Uydurma bölüm')!
      return { tur: 'deger', bolum: b.kimlik, alan: b.alanlar[0].kimlik, deger: tur === 'çoklu seçim' ? ['Seçenek B'] : { sayi: 8, birim: 'mg' } } as KartIslemi
    })
    await yenilensin()
    await kullaniciCikti(kutu)
    await soruluyor(...(tur === 'çoklu seçim' ? ['Seçenek A', 'Seçenek B'] : ['5', '8']))
  })

  it('Tablo hücresi (tedarik)', async () => {
    await kartta()
    await sekme('Tedarik')
    await dugmeyeBas('+ Kategori ekle')
    await yaz('Uydurma kategori')
    await dugmeyeBas('Ekle')
    await bekle(100)
    await dugmeyeBas('+ Sipariş ekle')
    await olunca(() => expect(document.activeElement!.matches('td input, th input')).toBe(true))
    await enter(await yaz('Uydurma kategori'))
    await yazildi()
    await yenilensin()
    const s = tabloSatirlari('Tedarik')[0]
    const no = [...s.closest('table')!.querySelectorAll('thead th')].findIndex((b) => b.textContent!.startsWith('Malzeme'))
    fireEvent.doubleClick(s.children[no])
    const kutu = await yaz('Malzeme A')
    await baskasi((k) => ({ tur: 'satirDeger', yer: { tur: 'tedarik' }, satir: Object.keys((k.dosyalar.tedarik.veri as { satirlar: object }).satirlar)[0], sutun: 'malzeme', deger: 'Malzeme B' }), 'tedarik')
    await yenilensin()
    await kullaniciCikti(kutu)
    await soruluyor('Malzeme A', 'Malzeme B')
  })

  it('Onay penceresi (alan silme): silinen alana başkası yazdı: sorulmadan silinmiyor', async () => {
    await kartta()
    await baskasi({ tur: 'bolumEkle', ad: 'Uydurma bölüm' })
    await baskasi((k) => ({ tur: 'alanEkle', bolum: k.bolumler.find((b) => b.ad === 'Uydurma bölüm')!.kimlik, ad: 'Uydurma alan', alanTuru: 'metin' }))
    await yenilensin()
    await menuden('Uydurma alan', 'Sil')
    await baskasi((k) => {
      const b = k.bolumler.find((x) => x.ad === 'Uydurma bölüm')!
      return { tur: 'deger', bolum: b.kimlik, alan: b.alanlar[0].kimlik, deger: 'Yazı B' }
    })
    await yenilensin()
    await dugmeyeBas('Sil')
    await soruluyor('Yazı B')
  })

  it('Pencere ("Bölümü yeniden adlandır")', async () => {
    await kartta()
    await dugmeyeBas('+ Bölüm ekle')
    await yaz('Uydurma bölüm')
    await dugmeyeBas('Ekle')
    await yazildi()
    await yenilensin()
    await menuden('Uydurma bölüm', 'Yeniden adlandır')
    fireEvent.change(document.querySelector('dialog input')!, { target: { value: 'Bölüm A' } })
    await baskasi((k) => ({ tur: 'bolumAdi', bolum: k.bolumler.find((b) => b.ad === 'Uydurma bölüm')!.kimlik, ad: 'Bölüm B' }))
    await yenilensin()
    await dugmeyeBas('Kaydet')
    await soruluyor('Bölüm A', 'Bölüm B')
  })

  it('Toplu değiştirme: açılır liste açıkken bir projenin durumu değişti: yalnızca o proje için soruluyor', async () => {
    await ekraniAc()
    fireEvent.mouseDown(satir(0).querySelector('[role="rowheader"]')!)
    fireEvent.mouseEnter(satir(1).querySelector('[role="rowheader"]')!, { buttons: 1 })
    fireEvent.mouseUp(document.body)
    const toplu = (): HTMLElement | null => document.querySelector('[role="region"][aria-label="Toplu değiştirme"], section[aria-label="Toplu değiştirme"]')
    await olunca(() => expect(toplu()?.textContent).toContain('2 proje seçili'))
    await bekle(CIFT_TIKLAMA_MS + 50)
    const dugme = [...toplu()!.querySelectorAll('button')].find((b) => document.getElementById(b.getAttribute('aria-labelledby')?.split(' ')[0] ?? '')?.textContent === 'Durum')!
    fireEvent.click(dugme)
    await baskasiListede('Devam ediyor')
    await yenilensin()
    fireEvent.click([...toplu()!.querySelectorAll<HTMLElement>('[role="option"]')].find((x) => x.textContent === 'Beklemede')!)
    await bekle()
    await dugmeyeBas(/değiştir$/)
    await soruluyor('Beklemede', 'Devam ediyor')
    await dugmeyeBas('Sonra karar ver')
    await yazildi()
    expect([soruPenceresi(), tabloAlaniDegeri(await veri('genel', 'P-0002'), 'durum')]).toEqual([null, 'Beklemede'])
  })
})

// F3-54: Yavaş bilgisayarda kart, başkasının değişikliğini kutu kapandıktan sonra görür (YOL_HARITASI.md F3-P12 tablosu). Değer
// otomatik kayıtla dal olarak yazılır; düzenli yenileme bu testlerde kendiliğinden çalışmaz, soru onsuz çıkmalıdır.
describe('başkasının değişikliği görülmeden kapanan kutu (F3-54)', { timeout: 60_000 }, () => {
  // Projenin eski halini gören başka bir bilgisayar; dönen işlev değişikliğini yazar.
  async function eskiyiGoren(islem: KartIslemi): Promise<() => Promise<void>> {
    const o = baskaBilgisayar()
    const oto = new OtomatikKayit(izlenenKayit(o))
    const { dosyalar } = (await projeKartiniGetir(o, P, oto)) as ProjeKartiVerisi
    return async () => {
      expect(bilgiDegistir(oto, { kimlik: P, dosyalar, islem }).durum).toBe('alındı')
      await oto.hemenKaydet(P, 'genel')
    }
  }
  const gorulmeden = async (yazi = '5 mg'): Promise<void> => {
    const kutu = await kutuAc('Doz', yazi)
    await baskasi(deger('doz', '8 mg'))
    await enter(kutu)
  }
  const sorudaki = (): string[] => ['5 mg', '8 mg', '9 mg'].filter((d) => soruPenceresi()!.textContent!.includes(d))
  const sec = async (d: string): Promise<void> => {
    fireEvent.click([...soruPenceresi()!.querySelectorAll('button')].find((b) => b.textContent!.includes(d))!)
    await otursun()
  }

  it('İki kişi aynı kutuyu değiştirdi: soru, kart açıkken yenileme beklenmeden çıkıyor', async () => {
    await kartta()
    await gorulmeden()
    await soruluyor('5 mg', '8 mg')
  })

  it('Yenileme sürerken kutu kapandı: soru yine kendiliğinden çıkıyor', async () => {
    await kartta()
    const kutu = await kutuAc('Doz', '5 mg')
    await baskasi(deger('doz', '8 mg'))
    webdav.kur(program.o.agYolu, { okumaMs: 150 })
    const suren = denetle()
    await otursun()
    await enter(kutu)
    await act(async () => void (await suren))
    await soruluyor('5 mg', '8 mg')
  })

  it('Kayıt ağ yokken bekledi, başkasınınki araya girdi: gönderilince soru çıkıyor', async () => {
    await kartta()
    webdav.kur(program.o.agYolu, { hata: (i) => (i === 'writeFile' ? 'EIO' : null) })
    await enter(await kutuAc('Doz', '5 mg'))
    await yazildi()
    webdav.kur(program.o.agYolu)
    await baskasi(deger('doz', '8 mg'))
    await denetle() // bekleyenler gönderilir
    await soruluyor('5 mg', '8 mg')
  })

  it.each(['kayıttan önce', 'kayıttan hemen sonra'])('Soru çıkmadan kart kapatıldı (%s): yeniden açılınca soruluyor, iki değer de duruyor', async (ne) => {
    await kartta()
    await gorulmeden()
    if (ne === 'kayıttan hemen sonra') await program.kurulum.otomatik!.hemenKaydet(P, 'genel')
    await dugmeyeBas('Projeler')
    await kartiAc()
    await soruluyor('5 mg', '8 mg')
    expect(await kayitSayisi()).toBe(3)
  })

  it('Kart yeniden açılırken sorular alındıktan hemen sonra kayıt yazıldı: yine soruluyor', async () => {
    await kartta()
    await gorulmeden()
    await dugmeyeBas('Projeler')
    const { cakismalar, projeKarti } = program.arge
    let yazan: Promise<unknown> | undefined
    program.arge.cakismalar = async (k) => {
      const s = await cakismalar(k)
      await (yazan ??= program.kurulum.otomatik!.hemenKaydet(P, 'genel'))
      return s
    }
    program.arge.projeKarti = async (k, ilk) => {
      if (!ilk) while (yazan === undefined) await new Promise((r) => setTimeout(r, 5))
      await yazan
      return projeKarti(k, ilk)
    }
    await kartiAc()
    await soruluyor('5 mg', '8 mg')
  })

  // Kullanıcının ilk değişikliği başkasınınkiyle sorusuz birleşirken, ekranda henüz görünmeyen değerin üstüne yazılıyor.
  it.each([
    ['kart yeniden okunmadan', '5 mg', ['5 mg', '8 mg']],
    ['başkasıyla aynı değer', '8 mg', []]
  ])('Başkasının değeri kendi kaydımızla birleşti, kullanıcı görmeden aynı alana yazdı (%s): sessizce ezilmiyor', async (_, yazi, sorulan) => {
    await kartta()
    await enter(await kutuAc('Farmasötik form', 'Tablet'))
    const { projeKarti } = program.arge
    let gorulsun = false
    program.arge.projeKarti = async (k, ilk) => {
      while (!gorulsun) await new Promise((r) => setTimeout(r, 5)) // kart geç okunuyor: ekranda hâlâ boş değer var
      return projeKarti(k, ilk)
    }
    await baskasi(deger('doz', '8 mg'))
    await program.kurulum.otomatik!.hemenKaydet(P, 'genel')
    expect(await program.arge.cakismalar(P)).toEqual([])
    expect((await bolum()).esas!.kayit.dayanak).toHaveLength(2)
    await enter(await kutuAc('Doz', yazi))
    await yazildi()
    gorulsun = true
    if (sorulan.length > 0) await soruluyor(...sorulan)
    else {
      await sorulmuyor()
      expect(await doz()).toBe('8 mg')
    }
    expect(bilgiAlaniDegeri(await veri(), 'genel', 'farmasotik_form')).toBe('Tablet')
  })

  it('Soru çıkmadan program kapandı: sonraki açılışta soruluyor, iki değer de duruyor', async () => {
    await kartta()
    await gorulmeden()
    await kapanistaKaydet(Promise.resolve(program.kurulum), program.o.yerelKok, 3000)
    cleanup()
    await programiAc(program.o)
    await kartta()
    await soruluyor('5 mg', '8 mg')
    expect(await kayitSayisi()).toBe(3)
  })

  it.each(['soru açıkken', 'soru çıkmadan'])('Üçüncü değişiklik geldi (%s): değer sessizce seçilmiyor, hepsi soruluyor', async (ne) => {
    await kartta()
    const ucuncu = await eskiyiGoren(deger('doz', '9 mg'))
    await gorulmeden()
    if (ne === 'soru çıkmadan') await ucuncu()
    await soruluyor()
    if (ne === 'soru açıkken') {
      expect(sorudaki()).toEqual(['5 mg', '8 mg'])
      await ucuncu()
      await yenilensin()
    }
    const sorulan = new Set<string>()
    for (let i = 0; i < 5 && soruPenceresi() !== null; i++) {
      sorudaki().forEach((d) => sorulan.add(d))
      await sec(sorudaki().includes('5 mg') ? '5 mg' : sorudaki()[0])
      await olunca(async () => expect(soruPenceresi() !== null || (await bolum()).esas!.kayit.dayanak.length === 2).toBe(true))
      await bekle(300)
    }
    expect([[...sorulan].sort(), soruPenceresi()]).toEqual([['5 mg', '8 mg', '9 mg'], null])
    expect(await doz()).toBe('5 mg')
    const degerler = [...(await bolum()).kayitlar.values()].map((k) => bilgiAlaniDegeri(k.kayit.veri as never, 'genel', 'doz'))
    expect(['5 mg', '8 mg', '9 mg'].filter((d) => !degerler.includes(d))).toEqual([])
    await sorulmuyor()
  })

  it.each(['kart açıkken çıkan', 'kart açılırken çıkan'])('"Sonra karar ver" denen soru (%s), program başka bir kayıt yazınca yeniden çıkmıyor', async (ne) => {
    await kartta()
    await gorulmeden()
    await soruluyor('5 mg', '8 mg')
    if (ne === 'kart açılırken çıkan') {
      await dugmeyeBas('Sonra karar ver')
      await dugmeyeBas('Projeler')
      await kartiAc()
      await soruluyor('5 mg', '8 mg')
    }
    await dugmeyeBas('Sonra karar ver')
    await enter(await kutuAc('Farmasötik form', 'Tablet'))
    await yazildi()
    await sorulmuyor()
  })
})

// DENETIM.md D13: Çakışan değer ayrı bir dal olarak yazılır; kritik durumlarda da kaybolmaz, iki kez yazılmaz.
describe('kutudan verilen çakışan değer ve kritik durumlar (F3-50)', { timeout: 60_000 }, () => {
  const kapat = (): Promise<unknown> => kapanistaKaydet(Promise.resolve(program.kurulum), program.o.yerelKok, 3000)
  const cakisanYazi = async (yazi = '5 mg'): Promise<void> => {
    await kartta()
    const kutu = await kutuAc('Doz', yazi)
    await baskasi(deger('doz', '8 mg'))
    await yenilensin()
    fireEvent.keyDown(kutu, { key: 'Enter' })
  }
  const yenidenAc = async (): Promise<void> => {
    cleanup()
    webdav.kur(program.o.agYolu)
    await programiAc(program.o)
    await denetle()
    await yazildi()
    await kartta()
    await yenilensin()
  }
  const degerler = async (): Promise<unknown[]> => [...(await bolum()).kayitlar.values()].map((k) => bilgiAlaniDegeri(k.kayit.veri as never, 'genel', 'doz')).filter((d) => d !== null).sort()

  it('(1) Kaydın yanıtı gelmeden program kapanıyor: sonraki açılışta soruluyor, değer bir kez yazılı', async () => {
    webdav.kur(program.o.agYolu, { sonHata: (i, yol) => (i === 'writeFile' && yol.includes('genel_r2') && webdav.islemler.length > 0 && ariza ? 'EIO' : null) })
    let ariza = false
    await kartta()
    const kutu = await kutuAc('Doz', '5 mg')
    await baskasi(deger('doz', '8 mg'))
    await yenilensin()
    ariza = true
    fireEvent.keyDown(kutu, { key: 'Enter' })
    await bekle(300)
    await kapat()
    await yenidenAc()
    await soruluyor('5 mg', '8 mg')
    expect(await degerler()).toEqual(['5 mg', '8 mg'])
  })

  it('(2) Değer verilir verilmez program kapanıyor: sonraki açılışta soruluyor', async () => {
    await cakisanYazi()
    await kapat()
    await yenidenAc()
    await soruluyor('5 mg', '8 mg')
    expect(await degerler()).toEqual(['5 mg', '8 mg'])
  })

  it('(3) Alan eski haline döndürüldü, başkası değiştirdi: soruluyor, hangisi kalacağı kullanıcının seçimi', async () => {
    await kartta()
    await enter(await kutuAc('Doz', '5 mg'))
    await yazildi()
    await yenilensin()
    const kutu = await kutuAc('Doz', '')
    await baskasi(deger('doz', '8 mg'))
    await yenilensin()
    await enter(kutu)
    await soruluyor('8 mg')
  })

  it('(4) Ağa da yerel diske de yazılamıyor: değer programda bekliyor, düzelince yazılıyor ve soruluyor', async () => {
    await kartta()
    const kutu = await kutuAc('Doz', '5 mg')
    await baskasi(deger('doz', '8 mg'))
    await yenilensin()
    const bekleyen = join(program.o.yerelKok, 'bekleyen')
    rmSync(bekleyen, { recursive: true, force: true })
    writeFileSync(bekleyen, '') // klasör açılamaz
    webdav.kur(program.o.agYolu, { hata: (i) => (i === 'writeFile' ? 'EACCES' : null) })
    await enter(kutu)
    await bekle(300)
    expect(await degerler()).toEqual(['8 mg'])
    expect(document.body.textContent).toContain('Bu bilgisayarın diskine yazılamıyor')
    rmSync(bekleyen)
    webdav.kur(program.o.agYolu)
    await olunca(async () => {
      await yenilensin()
      expect(await degerler()).toEqual(['5 mg', '8 mg'])
    })
    await yenilensin()
    await soruluyor('5 mg', '8 mg')
  })

  it('(5) Bakım sürüyor: değer ağa yazılmıyor, bakım bitince yazılıyor ve soruluyor', async () => {
    const bakim = (acik: boolean, n: number, dayanak: string[] = []): Promise<string> => kayitYaz(join(program.o.agYolu, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n, dayanak, tarih: new Date().toISOString(), veri: { acik }, degisenAlanlar: [] })
    await kartta()
    const kutu = await kutuAc('Doz', '5 mg')
    await baskasi(deger('doz', '8 mg'))
    await yenilensin()
    const ad = await bakim(true, 1) // program henüz görmedi
    await enter(kutu)
    await bekle(1500)
    expect(await degerler()).toEqual(['8 mg'])
    await bakim(false, 2, [ad])
    await olunca(async () => {
      await yenilensin()
      expect(await degerler()).toEqual(['5 mg', '8 mg'])
    })
    await yenilensin()
    await soruluyor('5 mg', '8 mg')
  })

  it('(6) İki yazar: başkasının ikinci değeri ağ listesinde geç görünüyor; hiçbiri kaybolmuyor', async () => {
    await kartta()
    const kutu = await kutuAc('Doz', '5 mg')
    await baskasi(deger('doz', '8 mg'))
    await yenilensin()
    webdav.kur(program.o.agYolu, { gecListe: true })
    await baskasi(deger('doz', '9 mg'))
    await enter(kutu)
    await bekle(300)
    webdav.kur(program.o.agYolu)
    await yazildi()
    await yenilensin()
    await olunca(async () => expect(await degerler()).toEqual(['5 mg', '8 mg', '9 mg']))
    // Soru, 9 mg görünmeden önce sorulmuş olabilir (yavaş makine); kart yenilenince açık soru da yenilenir.
    await olunca(async () => {
      await yenilensin()
      await soruluyor('5 mg', '9 mg')
    })
  })
})
