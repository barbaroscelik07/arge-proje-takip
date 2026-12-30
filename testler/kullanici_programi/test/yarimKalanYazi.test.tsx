// @vitest-environment jsdom
import { act, cleanup, fireEvent } from '@testing-library/react'
import { mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { BAKIM_BOLUMU, bekleyenleriListele, bilgiAlaniDegeri, bolumuOku, kayitYaz, klasorKimlikleri, tabloAlaniDegeri, VARSAYILAN_SABLON_V1, VERI_SEMA_SURUMU } from '@arge/veri'
import { onizlemeHazirla } from '../../../ortak/raporlar/src/aktarim/onizleme'
import { aktarimTabani } from '../../../kullanici_programi/src/main/aktarimYazma'
import { copKutusuIsleyici } from '../../../kullanici_programi/src/main/copKutusu'
import { hucreDuzenleyici } from '../../../kullanici_programi/src/main/hucreDuzenleme'
import { kapanistaKaydet } from '../../../kullanici_programi/src/main/kurulum'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { bilgiDegistir, projeKartiniGetir } from '../../../kullanici_programi/src/main/projeKartiVerisi'
import { izlenenKayit, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { COPTE } from '../../../kullanici_programi/src/renderer/src/kapaliNedeni'
import type { KartIslemi, ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { aktarim, gorev } from '../../veri/test/yardimci/aktarim'
import { webdav } from '../../veri/test/yardimci/webdav'
import { alan, alanaYaz, baskaBilgisayar, bosKutuyuAc, baslik, bekle, dugmeyeBas, ekraniAc, geciciKlasor, hucre, kartiAc, olunca, P, program, programiAc, programiKaldir, programKur, sekme, soruPenceresi, yazildi, yenile } from './yardimci/program'

// F3-42: Ekran salt okunur olurken kutuda yarım kalan yazı (TASARIM.md "Ekran salt okunur olurken yarım kalan yazı" 1 ve 2;
// YOL_HARITASI.md F3-P10 tablosu). Çalışan programın tamamı denenir. Veriler uydurmadır.
const kutuAc = async (ad: string, yazi: string): Promise<HTMLInputElement> => {
  fireEvent.click(alan(ad))
  const kutu = document.activeElement as HTMLInputElement
  fireEvent.change(kutu, { target: { value: yazi } })
  await bekle()
  return kutu
}
const hucreAc = async (sutun: string, yazi: string): Promise<void> => {
  fireEvent.doubleClick(hucre(sutun))
  fireEvent.change(hucre(sutun).querySelector('input')!, { target: { value: yazi } })
  await bekle()
}
const seritler = (): string[] => [...document.querySelectorAll('[role="note"], [role="alert"]')].map((s) => s.textContent!).filter((m) => /Yazmakta olduğunuz|alanına yazdığınız/.test(m))
const KAYDEDILDI = (ad: string): string => `Yazmakta olduğunuz "${ad}" alanı kaydedildi.Tamam`
const KAYDEDILMEDI = (ad: string, yazi: string): string => `"${ad}" alanına yazdığınız "${yazi}" kaydedilmedi.KopyalaTamam`
const seritleriKapat = async (): Promise<void> => {
  while (seritler().length > 0) await dugmeyeBas('Tamam')
}
const saltOkunur = (): Promise<void> => olunca(() => expect(alan('Doz')).toBeUndefined())
const agdaki = async (ag = program.o.agYolu): Promise<{ doz: unknown; form: unknown; tarih: unknown; durum: unknown }> => {
  const v = (await bolumuOku(join(ag, 'projeler', P), 'genel')).esas!.kayit.veri as Parameters<typeof tabloAlaniDegeri>[0]
  return { doz: bilgiAlaniDegeri(v, 'genel', 'doz'), form: bilgiAlaniDegeri(v, 'genel', 'farmasotik_form'), tarih: bilgiAlaniDegeri(v, 'genel', 'baslangic_tarihi'), durum: tabloAlaniDegeri(v, 'durum') }
}
const copte = async (): Promise<unknown> => ((await projeKartiniGetir(baskaBilgisayar(), P)) as ProjeKartiVerisi).copte

// Başka bir bilgisayar
function baska(): { cop: (copte: boolean) => Promise<void>; yaz: (islem: KartIslemi | ((k: ProjeKartiVerisi) => KartIslemi)) => Promise<void>; hucre: (h: { alan: 'durum'; gorulen: string | null; yeni: string }) => Promise<void> } {
  const o: VeriOrtami = baskaBilgisayar()
  const oto = new OtomatikKayit(izlenenKayit(o))
  return {
    cop: async (c) => void expect(await copKutusuIsleyici(o, oto)({ kimlikler: [P], copte: c })).toEqual({ yapilan: [P], yazilmayan: [] }),
    yaz: async (verilen) => {
      const k = (await projeKartiniGetir(o, P, oto)) as ProjeKartiVerisi
      const { dosyalar } = k
      const islem = typeof verilen === 'function' ? verilen(k) : verilen
      expect(bilgiDegistir(oto, { kimlik: P, dosyalar, islem }).durum).toBe('alındı')
      await oto.hemenKaydet(P, 'genel')
    },
    hucre: async (h) => {
      await hucreDuzenleyici(o, oto)({ kimlik: P, hucreler: [h] })
      await oto.hemenKaydet(P, 'genel')
    }
  }
}
const dozu = (deger: string): KartIslemi => ({ tur: 'deger', bolum: 'genel', alan: 'doz', deger })
const denetle = (): Promise<unknown> => program.kurulum.izleyici.denetle()
// Düzenli denetim ve yenileme
const yenilensin = async (): Promise<void> => {
  await denetle()
  await yenile()
  await bekle(50)
}
async function kartta(): Promise<void> {
  await ekraniAc()
  await kartiAc()
  await olunca(() => expect(alan('Doz')).toBeDefined())
  await bekle(100) // ağdan okundu
}

// Var olan projeye Excel'den aktarım; dosyada yalnızca bir görev var.
async function aktar(doz: string | null = null): Promise<void> {
  const proje = aktarim((p) => {
    p.genel.urunAdi = 'Deneme Ürün'
    p.genel.doz = doz
    p.genel.farmasotikForm = 'Tablet'
    p.gorevler = [gorev({ no: 1, ad: 'Uydurma görev', durum: 'Devam ediyor' })]
  })
  const { ortam, otomatik, aktarim: is } = program.kurulum
  const taban = await aktarimTabani(ortam!, otomatik!, P, proje)
  if ('hata' in taban) throw new Error(taban.hata)
  expect(is!.baslat([{ kimlik: 's', ad: 'Deneme Ürün', proje: onizlemeHazirla(proje, {}, taban.hedef.mevcut).proje, taban, sablon: VARSAYILAN_SABLON_V1, gelen: { gorev: 1, tedarik: 0 } }])).toBe(true)
}
const aktarildi = (): Promise<void> => olunca(() => expect(program.kurulum.izleyici.durum().aktarim!.satirlar[0].durum).toBe('aktarildi'))

// Çalışan programdaki gibi: ekran kendi sırasıyla çizilir. act ise bütün çizimi sona bırakır; o sırada başlayıp biten aktarımda
// kutunun hatası da ekranın salt okunur hali de hiç çizilmemiş olur (F3-53: ARY-48'de şeridin çıkmamasının nedeni).
async function kendiCizerek(f: () => Promise<void>): Promise<void> {
  const ortam = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ortam.IS_REACT_ACT_ENVIRONMENT = false
  try {
    await f()
  } finally {
    ortam.IS_REACT_ACT_ENVIRONMENT = true
  }
}
const bekleyerek = async (f: () => boolean, sure = 20_000): Promise<void> => {
  for (const son = Date.now() + sure; !f() && Date.now() < son; ) await new Promise((r) => setTimeout(r, 10))
}
const aktarimBitti = (): boolean => program.kurulum.izleyici.durum().aktarim?.satirlar[0].durum === 'aktarildi'

// Saat ilerler: ortak klasörün kimliğinin listede görünmesi beklenen süre geçti.
const saat = Date.now.bind(Date)
const sonra = (): void => void vi.spyOn(Date, 'now').mockImplementation(() => saat() + 120_000)

// Aynı yol başka bir ortak klasörü gösterir (aynı numaralı projesi vardır); eskisi "eski" adıyla kalır.
async function klasoruDegistir(): Promise<string> {
  const ag = program.o.agYolu
  const yeni = join(geciciKlasor(), 'yeni_ag')
  mkdirSync(yeni)
  await yeniProje({ agYolu: yeni, yerelKok: join(geciciKlasor(), 'k2') }, 'Öteki Ürün')
  const eski = join(geciciKlasor(), 'eski_ag')
  renameSync(ag, eski)
  renameSync(yeni, ag)
  sonra()
  return eski
}
const bekleyenler = async (klasor: string): Promise<unknown[]> => (await bekleyenleriListele(klasor)).bekleyenler.filter((b) => b.kayit.bolum === 'genel').map((b) => bilgiAlaniDegeri(b.kayit.veri as never, 'genel', 'doz'))

beforeEach(async () => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
  await programKur()
  webdav.kur(program.o.agYolu)
})
afterEach(async () => {
  await seritleriKapat()
  vi.restoreAllMocks()
  await programiKaldir()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})

describe('ekran salt okunur olurken yarım kalan yazı (F3-42)', { timeout: 60_000 }, () => {
  it('Geçerli yazı, proje çöpe taşındı (kart): kaydediliyor, şeritte yazıyor; proje çöpte kalıyor', async () => {
    await kartta()
    await kutuAc('Doz', '5 mg')
    await baska().cop(true)
    await yenilensin()
    await saltOkunur()
    await olunca(() => expect(seritler()).toEqual([KAYDEDILDI('Doz')]))
    await bekle(300) // sıradaki yenileme beklenmeden de salt okunur kalıyor
    expect([alan('Doz'), document.body.textContent!.includes('Bu proje çöp kutusuna taşındı')]).toEqual([undefined, true])
    await yazildi()
    expect([(await agdaki()).doz, typeof (await copte())]).toEqual(['5 mg', 'string'])
    expect(document.querySelector('[role="tabpanel"]')!.textContent).toContain('5 mg')
    await dugmeyeBas('Tamam')
    expect(seritler()).toEqual([])
  })

  it.each([
    ['Ürün adı (başlık)', 'Ürün adı', 'Yeni Ad', () => fireEvent.click(baslik().querySelector('button')!)],
    ['uzun açıklama', 'Formülasyon', 'İki satır\nyazı', () => bosKutuyuAc('Formülasyon')]
  ])('%s kutusundaki yazı da kaydediliyor', async (_, ad, yazi, ac) => {
    await kartta()
    ac()
    fireEvent.change(document.activeElement!, { target: { value: yazi } })
    await baska().cop(true)
    await yenilensin()
    await saltOkunur()
    await olunca(() => expect(seritler()).toEqual([KAYDEDILDI(ad)]))
    await yazildi()
    const v = (await bolumuOku(join(program.o.agYolu, 'projeler', P), 'genel')).esas!.kayit.veri
    expect(JSON.stringify(v)).toContain(JSON.stringify(yazi))
  })

  it('Geçerli yazı, proje çöpe taşındı (liste hücresi): satır kalkmadan alınıyor', async () => {
    await ekraniAc()
    await hucreAc('Formülasyon', 'Uydurma Kişi')
    await baska().cop(true)
    await yenilensin()
    await olunca(() => expect(document.querySelectorAll('tbody [role="rowheader"]')).toHaveLength(0))
    expect(seritler()).toEqual([KAYDEDILDI('Formülasyon')])
    await yazildi()
    const v = (await bolumuOku(join(program.o.agYolu, 'projeler', P), 'genel')).esas!.kayit.veri
    expect([tabloAlaniDegeri(v as never, 'formulasyon_sorumlusu'), typeof (await copte())]).toEqual(['Uydurma Kişi', 'string'])
  })

  it('Tablo hücresindeki yarım yazı da alınıyor (yeni satır)', async () => {
    await kartta()
    await sekme('Tedarik')
    await dugmeyeBas('+ Kategori ekle')
    fireEvent.change(document.querySelector('dialog input')!, { target: { value: 'Uydurma kategori' } })
    await dugmeyeBas('Ekle')
    await bekle(100)
    await dugmeyeBas('+ Sipariş ekle')
    await olunca(() => expect(document.activeElement!.matches('td input, th input')).toBe(true))
    fireEvent.change(document.activeElement!, { target: { value: 'Uydurma kategori' } })
    const sutun = document.activeElement!.getAttribute('aria-label')!
    await baska().cop(true)
    await yenilensin()
    await olunca(() => expect(document.activeElement!.matches('input')).toBe(false))
    expect(seritler()).toEqual([KAYDEDILDI(sutun)])
    await yazildi()
    const veri = (await bolumuOku(join(program.o.agYolu, 'projeler', P), 'tedarik')).esas!.kayit.veri as { satirlar: Record<string, unknown>; kategoriSirasi: string[] }
    expect(Object.values(veri.satirlar)).toEqual([expect.objectContaining({ kategori: veri.kategoriSirasi[0] })])
  })

  it("Geçerli yazı, projeye Excel'den aktarım başladı: aktarımdan önce kaydediliyor, ikisi de projede", async () => {
    await kartta()
    await kutuAc('Doz', '5 mg')
    await aktar()
    await aktarildi()
    await olunca(() => expect(seritler()).toEqual([KAYDEDILDI('Doz')]))
    await yazildi()
    expect([(await agdaki()).doz, JSON.stringify((await bolumuOku(join(program.o.agYolu, 'projeler', P), 'gorevler')).esas!.kayit.veri).includes('Devam ediyor')]).toEqual(['5 mg', true])
    await olunca(() => expect(alan('Doz').textContent).toBe('5 mg')) // aktarım bitti, kart yeniden düzenlenir
  })

  it("Yazı aktarım başladıktan sonra girildiyse (ekrandan istenemedi) kaybolmuyor: metni şeritte", async () => {
    await programiKaldirAc()
    await kartta()
    await kutuAc('Doz', '5 mg')
    webdav.kur(program.o.agYolu, { yazmaMs: 300 })
    await aktar()
    await olunca(() => expect(seritler()).toEqual([KAYDEDILMEDI('Doz', '5 mg')]))
    await aktarildi()
    webdav.kur(program.o.agYolu)
    expect((await agdaki()).doz).toBeNull()
  })

  it('Geçerli yazı, ortak klasör değişti: yeni klasöre yazılmıyor, önceki klasörün bekleyen kaydı oluyor', async () => {
    await kartta()
    await denetle()
    await kutuAc('Doz', '5 mg')
    const eski = await klasoruDegistir()
    await yenilensin()
    await olunca(() => expect(document.querySelector('[role="rowheader"]')?.textContent ?? '').toContain('Öteki Ürün')) // ekran baştan yüklendi
    expect(seritler()).toEqual([KAYDEDILDI('Doz')])
    const kenar = join(program.o.yerelKok, 'onceki_klasorler', (await klasorKimlikleri(eski))[0].replace(/\.dat$/, ''), 'bekleyen')
    expect([(await agdaki()).doz, (await agdaki(eski)).doz, await bekleyenler(kenar)]).toEqual([null, null, ['5 mg']])
  })

  it.each([true, false])('Geçerli yazı (liste hücresi), ortak klasör değişti (proje bu bilgisayarda okunmuş: %s): bekleyen kayıt oluyor; olamıyorsa metni şeritte', async (okunmus) => {
    await ekraniAc()
    if (okunmus) await program.arge.projeKarti(P)
    await denetle()
    await hucreAc('Formülasyon', 'Uydurma Kişi')
    const eski = await klasoruDegistir()
    await yenilensin()
    await olunca(() => expect(document.querySelector('[role="rowheader"]')?.textContent ?? '').toContain('Öteki Ürün'))
    expect(seritler()).toEqual([okunmus ? KAYDEDILDI('Formülasyon') : KAYDEDILMEDI('Formülasyon', 'Uydurma Kişi')])
    const kenar = join(program.o.yerelKok, 'onceki_klasorler', (await klasorKimlikleri(eski))[0].replace(/\.dat$/, ''), 'bekleyen')
    const b = (await bekleyenleriListele(kenar)).bekleyenler.filter((x) => x.kayit.bolum === 'genel')
    expect(b.map((x) => tabloAlaniDegeri(x.kayit.veri as never, 'formulasyon_sorumlusu'))).toEqual(okunmus ? ['Uydurma Kişi'] : [])
    expect(JSON.stringify((await bolumuOku(join(program.o.agYolu, 'projeler', P), 'genel')).esas!.kayit.veri)).not.toContain('Uydurma Kişi')
  })

  it('Geçerli yazı, ortak klasöre yazılamaz oldu: bekleyen kayıt oluyor; yazılabilince yazılıyor', async () => {
    await kartta()
    await denetle()
    const kimlikler = await klasorKimlikleri(program.o.agYolu)
    await kutuAc('Doz', '5 mg')
    sonra()
    const saklanan = kimlikler.map((ad) => [join(program.o.agYolu, 'sistem', ad), join(geciciKlasor(), ad)])
    saklanan.forEach(([a, b]) => renameSync(a, b))
    webdav.kur(program.o.agYolu, { hata: (i) => (i === 'writeFile' || i === 'mkdir' ? 'EACCES' : null) })
    await denetle()
    await olunca(() => expect(document.body.textContent).toContain('Program salt okunur; yazılabilince kendiliğinden düzelir.'))
    expect(seritler()).toEqual([KAYDEDILDI('Doz')])
    expect([(await agdaki()).doz, await bekleyenler(join(program.o.yerelKok, 'bekleyen'))]).toEqual([null, ['5 mg']])
    webdav.kur(program.o.agYolu)
    saklanan.forEach(([a, b]) => renameSync(b, a))
    await olunca(async () => {
      await denetle()
      expect((await agdaki()).doz).toBe('5 mg')
    })
  })

  it.each([
    ['iki değişiklik birlikte görülüyor', false],
    ['değişiklik kutu açıkken, taşıma sonra görülüyor', true]
  ])('Geçerli yazı, aynı alanı başkası da değiştirdi (%s): ikisi de kaybolmuyor; geri yüklenince soruluyor', async (_, arada) => {
    await kartta()
    await kutuAc('Doz', '5 mg')
    const b = baska()
    await b.yaz(dozu('8 mg'))
    if (arada) await yenilensin()
    await b.cop(true)
    await yenilensin()
    await saltOkunur()
    await olunca(() => expect(seritler()).toEqual([KAYDEDILDI('Doz')]))
    await yazildi()
    await yenilensin()
    expect(soruPenceresi()).toBeNull() // çöpteki projede soru sorulmaz
    await baska().cop(false)
    await yenilensin()
    await olunca(() => expect(soruPenceresi()).not.toBeNull())
    expect([soruPenceresi()!.textContent!.includes('5 mg'), soruPenceresi()!.textContent!.includes('8 mg')]).toEqual([true, true])
    await dugmeyeBas('Sonra karar ver')
  })

  it.each([
    ['iki değişiklik birlikte görülüyor', false],
    ['değişiklik kutu açıkken, taşıma sonra görülüyor', true]
  ])('Liste hücresinde aynı alanı başkası da değiştirdi (%s): ikisi de kaybolmuyor; geri yüklenince soruluyor', async (_, arada) => {
    await ekraniAc()
    await hucreAc('Durum', 'Beklemede')
    const b = baska()
    await b.hucre({ alan: 'durum', gorulen: null, yeni: 'Devam ediyor' })
    if (arada) await yenilensin()
    await b.cop(true)
    await yenilensin()
    await olunca(() => expect(seritler()).toEqual([KAYDEDILDI('Durum')]))
    await yazildi()
    await yenilensin()
    expect(soruPenceresi()).toBeNull()
    await baska().cop(false)
    await yenilensin()
    await olunca(() => expect(soruPenceresi()).not.toBeNull())
    expect([soruPenceresi()!.textContent!.includes('Beklemede'), soruPenceresi()!.textContent!.includes('Devam ediyor')]).toEqual([true, true])
    await dugmeyeBas('Sonra karar ver')
  })

  it('Başkası kartta başka bir alanı değiştirdi: iki değer de projede, soru yok', async () => {
    await kartta()
    await kutuAc('Doz', '5 mg')
    const b = baska()
    await b.yaz({ tur: 'deger', bolum: 'genel', alan: 'farmasotik_form', deger: 'Tablet' })
    await yenilensin()
    await b.cop(true)
    await yenilensin()
    await saltOkunur()
    await yazildi()
    await baska().cop(false)
    await olunca(async () => {
      await yenilensin()
      expect([alan('Doz')?.textContent, alan('Farmasötik form')?.textContent]).toEqual(['5 mg', 'Tablet'])
    })
    expect(soruPenceresi()).toBeNull()
    // Değerler ekranda, kaydı ağa yazılmadan önce de görünür; bu yüzden beklenir (ARY-51).
    await olunca(async () => {
      expect((await bolumuOku(join(program.o.agYolu, 'projeler', P), 'genel')).kayitlar.size).toBe(3) // ilk ve iki değişiklik (F3-50: ikincisi birincinin üstüne yazılır)
      expect(await agdaki()).toMatchObject({ doz: '5 mg', form: 'Tablet' })
    })
    expect(soruPenceresi()).toBeNull()
  })

  it('Yazı eski değerle aynı: kayıt oluşmuyor, şerit çıkmıyor', async () => {
    await kartta()
    await alanaYaz('Doz', '5 mg')
    await yazildi()
    await yenilensin()
    await kutuAc('Doz', '5 mg')
    await baska().cop(true)
    const once = (await bolumuOku(join(program.o.agYolu, 'projeler', P), 'genel')).kayitlar.size
    await yenilensin()
    await saltOkunur()
    await bekle(100)
    expect([seritler(), program.kurulum.otomatik!.bekleyenDegisiklikVar(), (await bolumuOku(join(program.o.agYolu, 'projeler', P), 'genel')).kayitlar.size]).toEqual([[], false, once])
  })

  it('Yazı değiştirilmemiş, alanı başkası değiştirmiş: onun değeri kalıyor, şerit çıkmıyor', async () => {
    await kartta()
    await alanaYaz('Doz', '5 mg')
    await yazildi()
    await yenilensin()
    await kutuAc('Doz', '5 mg')
    const b = baska()
    await b.yaz(dozu('8 mg'))
    await yenilensin()
    await b.cop(true)
    await yenilensin()
    await saltOkunur()
    await bekle(100)
    expect([seritler(), await agdaki()]).toMatchObject([[], { doz: '8 mg' }])
  })

  it.each(['çöp', 'aktarım', 'klasör'])('Geçersiz yazı (%s): kaydedilmiyor; metni şeritte duruyor, kopyalanıyor, "Tamam" ile kalkıyor', async (neden) => {
    const kopyalanan = vi.fn(async () => undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: kopyalanan } })
    await kartta()
    await denetle()
    await kutuAc('Proje başlangıç tarihi', '12.1')
    if (neden === 'çöp') {
      await baska().cop(true)
      await yenilensin()
    } else if (neden === 'aktarım') {
      await kendiCizerek(async () => {
        await aktar()
        await bekleyerek(aktarimBitti)
      })
      await aktarildi()
    } else {
      await klasoruDegistir()
      await denetle()
    }
    await olunca(() => expect(seritler()).toEqual([KAYDEDILMEDI('Proje başlangıç tarihi', '12.1')]))
    await bekle(300)
    await yenilensin()
    expect(seritler()).toHaveLength(1)
    expect((await agdaki()).tarih).toBeNull()
    await dugmeyeBas('Kopyala')
    expect(kopyalanan).toHaveBeenCalledWith('12.1')
    await dugmeyeBas('Tamam')
    expect(seritler()).toEqual([])
  })

  // F3-53: Aktarım, ekran onu hiç görmeden başlayıp bitiyor (act bütün çizimi sona bırakır); ana süreç yazıyı da alamamış.
  it.each([
    ['geçersiz yazı', 'Proje başlangıç tarihi', '12.1', null],
    ['geçerli yazı', 'Doz', '5 mg', null],
    ['geçerli yazı, alanı aktarım da değiştirdi', 'Doz', '5 mg', '8 mg']
  ])('Aktarım, ekran salt okunur olmadan başlayıp bitti (%s): yazı kutuda duruyor, sonra kaydediliyor', async (_, ad, yazi, aktarilan) => {
    await programiKaldirAc()
    await kartta()
    await denetle()
    const kutu = await kutuAc(ad, yazi)
    await act(async () => {
      await aktar(aktarilan)
      await bekleyerek(aktarimBitti)
      await bekleyerek(() => (program.kurulum.izleyici.durum().aktarilanProjeler ?? []).length === 0)
      await new Promise((r) => setTimeout(r, 100))
    })
    await yenilensin()
    await olunca(() => expect(alan('Farmasötik form').textContent).toBe('Tablet')) // aktarılan bilgi ekrana geldi
    expect([kutu.isConnected, kutu.value, document.activeElement === kutu, seritler()]).toEqual([true, yazi, true, []])
    if (ad !== 'Doz') await act(async () => void fireEvent.change(kutu, { target: { value: '12.01.2026' } }))
    fireEvent.keyDown(kutu, { key: 'Enter' })
    await bekle(50)
    await yazildi()
    if (aktarilan === null) {
      expect(await agdaki()).toMatchObject(ad === 'Doz' ? { doz: '5 mg' } : { tarih: '2026-01-12' })
      expect(soruPenceresi()).toBeNull()
    } else {
      await olunca(() => expect(soruPenceresi()).not.toBeNull())
      expect([yazi, aktarilan].filter((d) => !soruPenceresi()!.textContent!.includes(d))).toEqual([])
      await dugmeyeBas('Sonra karar ver')
    }
  })

  it('Kutudan çıkılmış, geçersiz yazısı açık duran kutu da şeride alınıyor', async () => {
    await kartta()
    const kutu = await kutuAc('Proje başlangıç tarihi', '12.1')
    fireEvent.blur(kutu)
    kutu.blur()
    await baska().cop(true)
    await yenilensin()
    await saltOkunur()
    await olunca(() => expect(seritler()).toEqual([KAYDEDILMEDI('Proje başlangıç tarihi', '12.1')]))
  })

  // DEN-202
  it.each([
    ['Durum', 'Bekl'],
    ['Hedef bitiş', '12.1']
  ])('Liste hücresinde geçersiz yazı (%s), proje çöpe taşındı: satır kalkıyor, metni şeritte', async (sutun, yazi) => {
    await ekraniAc()
    await hucreAc(sutun, yazi)
    await baska().cop(true)
    await kendiCizerek(async () => {
      await denetle()
      await program.kurulum.okuyucu!.yenile()
      await bekleyerek(() => seritler().length > 0, 2000)
    })
    expect(seritler()).toEqual([KAYDEDILMEDI(sutun, yazi)])
    await olunca(() => expect(document.querySelectorAll('tbody [role="rowheader"]')).toHaveLength(0))
    await yenilensin()
    expect(seritler()).toHaveLength(1)
    expect((await agdaki()).durum).toBeNull()
  })

  it('Önceki kutudan kalan hal sonrakine uygulanmıyor: başkasının ekranda görünen değeri değiştirilince soru çıkmıyor', async () => {
    await kartta()
    const ilk = await kutuAc('Farmasötik form', 'Tablet')
    const b = baska()
    await b.yaz(dozu('8 mg'))
    await yenilensin()
    fireEvent.keyDown(ilk, { key: 'Enter' })
    await bekle(50)
    await olunca(() => expect(alan('Doz').textContent).toBe('8 mg')) // görülmeden değiştirilirse soru çıkması doğrudur
    await kutuAc('Doz', '5 mg')
    await b.cop(true)
    await yenilensin()
    await saltOkunur()
    await olunca(() => expect(seritler()).toEqual([KAYDEDILDI('Doz')]))
    await yazildi()
    await baska().cop(false)
    await yenilensin()
    await olunca(() => expect(alan('Doz')?.textContent).toBe('5 mg'))
    expect([soruPenceresi(), await agdaki()]).toMatchObject([null, { doz: '5 mg', form: 'Tablet' }])
  })

  it('Sayı ve birimi olan girişte geçersiz sayı bırakılıp birime dönüldü: tek şerit', async () => {
    await kartta()
    await dugmeyeBas('+ Bölüm ekle')
    fireEvent.change(document.querySelector('dialog input')!, { target: { value: 'Uydurma bölüm' } })
    await dugmeyeBas('Ekle')
    await yazildi()
    await baska().yaz((k) => ({ tur: 'alanEkle', bolum: k.bolumler.find((x) => x.ad === 'Uydurma bölüm')!.kimlik, ad: 'Uydurma miktar', alanTuru: 'sayi_birim', secenekler: ['mg', 'g'] }))
    await yenilensin()
    await olunca(() => expect(alan('Uydurma miktar')).toBeDefined())
    fireEvent.click(alan('Uydurma miktar'))
    const sayi = document.activeElement as HTMLInputElement
    fireEvent.change(sayi, { target: { value: '12a' } })
    act(() => sayi.blur())
    act(() => sayi.parentElement!.querySelector('select')!.focus())
    await bekle()
    await baska().cop(true)
    await yenilensin()
    await olunca(() => expect(alan('Doz')).toBeUndefined())
    expect(seritler()).toHaveLength(1)
    expect(seritler()[0]).toContain('12a')
  })
})

// DENETIM.md D13: alınan yazı otomatik kayda verilir; kritik durumlarda da bir kez yazılır, kaybolmaz.
describe('alınan yazı ve kritik durumlar (F3-42)', { timeout: 60_000 }, () => {
  const kapat = (): Promise<unknown> => kapanistaKaydet(Promise.resolve(program.kurulum), program.o.yerelKok, 3000)
  const yazidanSonraCope = async (yazi = '5 mg'): Promise<void> => {
    await kutuAc('Doz', yazi)
    await baska().cop(true)
    await yenilensin()
    await saltOkunur()
  }
  const yenidenAc = async (): Promise<void> => {
    await seritleriKapat()
    cleanup()
    webdav.kur(program.o.agYolu)
    await programiAc(program.o)
    await olunca(async () => {
      await denetle()
      expect((await agdaki()).doz).toBe('5 mg')
    })
  }
  const dozKayitlari = async (): Promise<number> => [...(await bolumuOku(join(program.o.agYolu, 'projeler', P), 'genel')).kayitlar.values()].filter((k) => bilgiAlaniDegeri(k.kayit.veri as never, 'genel', 'doz') === '5 mg').length

  it('(1) Kaydın yanıtı gelmeden program kapanıyor: sonraki açılışta tek kayıt', async () => {
    await kartta()
    await yazidanSonraCope()
    webdav.kur(program.o.agYolu, { sonHata: (i, yol) => (i === 'writeFile' && yol.includes('genel_r2') ? 'EIO' : null) })
    await olunca(() => expect(webdav.islemler.some((x) => x.islem === 'writeFile' && x.yol.includes('genel_r2'))).toBe(true))
    await kapat()
    await yenidenAc()
    expect(await dozKayitlari()).toBe(1)
  })

  it('(2) Yazı alınır alınmaz program kapanıyor: bekleyen kayıt oluyor, sonraki açılışta yazılıyor', async () => {
    await kartta()
    await yazidanSonraCope()
    await kapat()
    expect((await agdaki()).doz).toBeNull()
    await yenidenAc()
    expect(await dozKayitlari()).toBe(1)
  })

  it('(3) Yarım yazı alanı eski haline döndürüyor: son değer kalıyor', async () => {
    await kartta()
    await alanaYaz('Doz', '5 mg')
    await yazidanSonraCope('') // 5 mg henüz yazılmadı
    expect(seritler()).toEqual([KAYDEDILDI('Doz')])
    await yazildi()
    expect((await agdaki()).doz).toBeNull()
  })

  it('(4) Ağa da yerel diske de yazılamıyor: değer programda bekliyor, düzelince yazılıyor', async () => {
    await kartta()
    const bekleyen = join(program.o.yerelKok, 'bekleyen')
    rmSync(bekleyen, { recursive: true, force: true })
    writeFileSync(bekleyen, '') // klasör açılamaz
    await kutuAc('Doz', '5 mg')
    await baska().cop(true)
    webdav.kur(program.o.agYolu, { hata: (i) => (i === 'writeFile' ? 'EACCES' : null) })
    await yenilensin()
    await saltOkunur()
    await olunca(() => expect(document.body.textContent).toContain('Bu bilgisayarın diskine yazılamıyor'))
    rmSync(bekleyen)
    webdav.kur(program.o.agYolu)
    await olunca(async () => {
      await denetle()
      expect((await agdaki()).doz).toBe('5 mg')
    })
  })

  it('(5) Bakım açılıyor: yazı tutuluyor, bakım bitince yazılıyor', async () => {
    const bakim = (acik: boolean, n: number, dayanak: string[] = []): Promise<string> => kayitYaz(join(program.o.agYolu, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n, dayanak, tarih: new Date().toISOString(), veri: { acik }, degisenAlanlar: [] })
    await kartta()
    await kutuAc('Doz', '5 mg')
    const ad = await bakim(true, 1)
    await yenilensin()
    await saltOkunur()
    await bekle(2500)
    expect([seritler(), (await agdaki()).doz]).toEqual([[KAYDEDILDI('Doz')], null])
    await bakim(false, 2, [ad])
    await denetle()
    await program.kurulum.otomatik!.hemenKaydet(P, 'genel')
    expect((await agdaki()).doz).toBe('5 mg')
  })

  it('(6) İki yazar: başkasının aynı alana yazdığı kayıt ağ listesinde geç görünüyor; ikisi de kaybolmuyor', async () => {
    await kartta()
    await kutuAc('Doz', '5 mg')
    const b = baska()
    webdav.kur(program.o.agYolu, { gecListe: true })
    await b.yaz(dozu('8 mg'))
    webdav.kur(program.o.agYolu) // çöp kaydı hemen, öteki geç görünüyor
    const gizli = readdirSync(join(program.o.agYolu, 'projeler', P)).filter((ad) => /^(genel|gecmis_\d+)_r2_/.test(ad)).map((ad) => join(program.o.agYolu, 'projeler', P, ad))
    gizli.forEach((yol) => webdav.gizliler.add(yol))
    await b.cop(true)
    await yenilensin()
    await saltOkunur()
    await yazildi()
    webdav.gorunsun()
    await b.cop(false)
    await yenilensin()
    await olunca(() => expect(soruPenceresi()).not.toBeNull())
    expect([soruPenceresi()!.textContent!.includes('5 mg'), soruPenceresi()!.textContent!.includes('8 mg')]).toEqual([true, true])
    await dugmeyeBas('Sonra karar ver')
  })
})

// Açık "Bölüm ekle" penceresi
const pencere = (): HTMLElement => document.querySelector('dialog')!
const kaydetDugmesi = (): HTMLButtonElement => [...pencere().querySelectorAll('button')].find((b) => b.textContent === 'Ekle')!
const neden = (): string => pencere().querySelector('[role="status"]')!.textContent!
async function bolumEkleAc(): Promise<void> {
  await kartta()
  await dugmeyeBas('+ Bölüm ekle')
  fireEvent.change(pencere().querySelector('input')!, { target: { value: 'Uydurma bölüm' } })
}

describe('açık pencere varken ekran salt okunur oluyor (F3-43)', { timeout: 60_000 }, () => {
  it('Proje çöpe taşındı: pencere kapanmıyor, nedeni yazıyor; geri yüklenince düğme açılıyor ve kaydediliyor', async () => {
    await bolumEkleAc()
    await baska().cop(true)
    await yenilensin()
    await olunca(() => expect(kaydetDugmesi().disabled).toBe(true))
    expect([neden(), pencere().querySelector('input')!.value]).toEqual([COPTE, 'Uydurma bölüm'])
    await baska().cop(false)
    await yenilensin()
    await olunca(() => expect([kaydetDugmesi().disabled, neden(), pencere().querySelector('input')!.value]).toEqual([false, '', 'Uydurma bölüm']))
    await dugmeyeBas('Ekle')
    await yazildi()
    expect(JSON.stringify((await bolumuOku(join(program.o.agYolu, 'projeler', P), 'genel')).esas!.kayit.veri)).toContain('Uydurma bölüm')
  })

  it('Ortak klasör değişti: ekran, pencere kapanana kadar baştan yüklenmiyor; yazı yeni klasöre yazılamıyor', async () => {
    await bolumEkleAc()
    await denetle()
    await klasoruDegistir()
    await yenilensin()
    await bekle(300)
    expect([kaydetDugmesi().disabled, neden(), pencere().querySelector('input')!.value]).toEqual([true, expect.stringContaining('program başka bir ortak klasöre geçti'), 'Uydurma bölüm'])
    await dugmeyeBas('Vazgeç')
    await olunca(() => expect(document.querySelector('[role="rowheader"]')?.textContent ?? '').toContain('Öteki Ürün'))
    expect(document.querySelector('dialog')).toBeNull()
  })

  it('Ortak klasöre yazılamaz oldu: "Yeni proje" penceresi kapanmıyor, nedeni yazıyor', async () => {
    await ekraniAc()
    await denetle()
    await dugmeyeBas('Yeni Proje')
    fireEvent.change(pencere().querySelector('input')!, { target: { value: 'Uydurma ürün' } })
    const kimlikler = await klasorKimlikleri(program.o.agYolu)
    sonra()
    kimlikler.forEach((ad) => renameSync(join(program.o.agYolu, 'sistem', ad), join(geciciKlasor(), ad)))
    webdav.kur(program.o.agYolu, { hata: (i) => (i === 'writeFile' || i === 'mkdir' ? 'EACCES' : null) })
    await yenilensin()
    await olunca(() => expect(neden()).toBe('Şu an kaydedilemez: ortak klasöre yazılamıyor.'))
    expect(pencere().querySelector('input')!.value).toBe('Uydurma ürün')
    webdav.kur(program.o.agYolu)
    await dugmeyeBas('Vazgeç')
  })
})

// Program, yarım yazıyı ekrandan isteyemeyen bir ana süreçle yeniden açılır.
async function programiKaldirAc(): Promise<void> {
  const { o } = program
  await programiAc(o, { yazisiz: true })
}
