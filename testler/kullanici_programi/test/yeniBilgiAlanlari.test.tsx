// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { BAKIM_BOLUMU, bolumuOku, durumAciklamasiOku, etkinMaddeSekmesi, kayitYaz, VERI_SEMA_SURUMU, type DurumKutusu } from '@arge/veri'
import { copKutusuIsleyici } from '../../../kullanici_programi/src/main/copKutusu'
import { kapanistaKaydet } from '../../../kullanici_programi/src/main/kurulum'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { bilgiDegistir, projeKartiniGetir } from '../../../kullanici_programi/src/main/projeKartiVerisi'
import { izlenenKayit } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import type { KartIslemi, ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { webdav } from '../../veri/test/yardimci/webdav'
import { alan, baskaBilgisayar, bekle, bosKutuyuAc, dugmeyeBas, ekraniAc, kartiAc, kullaniciCikti, olunca, P, program, programiAc, programiKaldir, programKur, sekme, soruPenceresi, yazildi, yenile } from './yardimci/program'

// F4-29, F4-30: Yeni açıklama kutuları ve etkin madde kartının iki uzun metni (YOL_HARITASI.md F4-P9 tablosu; DENETIM.md D13).
// Çalışan programın tamamı denenir. Veriler uydurmadır.
const SIPARIS = 'Etkin madde siparişi'
const FARMAKOPE = 'Farmakope ve analitik metot'
const klasor = (): string => join(program.o.agYolu, 'projeler', P)
const veri = async (bolum: string): Promise<unknown> => (await bolumuOku(klasor(), bolum)).esas!.kayit.veri
const kutu = async (k: DurumKutusu): Promise<{ guncel?: string; onceki: string[] }> => {
  const { guncel, gecmis } = durumAciklamasiOku(await veri('genel'), k)
  return { guncel: guncel?.metin, onceki: gecmis.map((a) => a.metin) }
}
const emMetinleri = async (): Promise<string[]> => etkinMaddeSekmesi({ etkin_madde: await veri('etkin_madde') }).etkinMaddeler[0].metinler.map((m) => m.deger)
const yazi = (k: HTMLElement, metin: string): boolean => fireEvent.change(k, { target: { value: metin } })
const bitir = async (k: HTMLElement): Promise<void> => {
  fireEvent.keyDown(k, { key: 'Enter', ctrlKey: true })
  await bekle(50)
}
const kutuyaYaz = async (ad: string, metin: string): Promise<void> => {
  const k = bosKutuyuAc(ad)
  yazi(k, metin)
  await bitir(k)
}
const denetle = (): Promise<unknown> => program.kurulum.izleyici.denetle()
const yenilensin = async (): Promise<void> => {
  await denetle()
  await yenile()
  await bekle(50)
}
const seritler = (): string[] => [...document.querySelectorAll('[role="note"], [role="alert"]')].map((s) => s.textContent!).filter((m) => /Yazmakta olduğunuz|alanına yazdığınız/.test(m))
const bosDugmeler = (): string[] => [...document.querySelectorAll('button')].map((b) => b.textContent!).filter((m) => ['Formülasyon', 'Analitik', SIPARIS, 'Patent', 'Açıklama', FARMAKOPE].some((ad) => m === `+ ${ad}`))
const kutusu = (ad: string): HTMLElement | null => screen.queryByRole('region', { name: ad })
async function kartta(sekmesi = 'Bilgiler'): Promise<void> {
  await ekraniAc()
  await kartiAc()
  await olunca(() => expect(alan('Doz')).toBeDefined())
  await bekle(100)
  if (sekmesi !== 'Bilgiler') await sekme(sekmesi)
}
async function baskasi(...islemler: (KartIslemi | ((k: ProjeKartiVerisi) => KartIslemi))[]): Promise<void> {
  const o = baskaBilgisayar()
  for (const islem of islemler) {
    const oto = new OtomatikKayit(izlenenKayit(o))
    const k = (await projeKartiniGetir(o, P, oto)) as ProjeKartiVerisi
    expect(bilgiDegistir(oto, { kimlik: P, dosyalar: k.dosyalar, islem: typeof islem === 'function' ? islem(k) : islem }).durum).toBe('alındı')
    for (const b of ['genel', 'etkin_madde']) await oto.hemenKaydet(P, b)
  }
}
const patent = (metin: string): KartIslemi => ({ tur: 'aciklama', alan: 'patent_aciklamasi', metin })
const emMetni = (a: 'aciklama' | 'farmakope_analitik_metot', deger: string | null) => (k: ProjeKartiVerisi): KartIslemi => ({ tur: 'etkinMaddeAlani', etkinMadde: k.etkinMadde.etkinMaddeler[0].kimlik, alan: a, deger })
const copeTasi = async (): Promise<void> => {
  const o = baskaBilgisayar()
  await copKutusuIsleyici(o, new OtomatikKayit(izlenenKayit(o)))({ kimlikler: [P], copte: true })
  await yenilensin()
}
const soruluyor = async (...degerler: string[]): Promise<void> => {
  await olunca(() => expect(soruPenceresi()).not.toBeNull(), 8000)
  expect(degerler.filter((d) => !soruPenceresi()!.textContent!.includes(d))).toEqual([])
}
const ctrlZ = async (): Promise<void> => {
  fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true })
  await bekle(50)
}

beforeEach(async () => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
  await programKur()
  webdav.kur(program.o.agYolu)
  await baskasi({ tur: 'etkinMaddeEkle', ad: 'Etken X' })
})
afterEach(async () => {
  if (soruPenceresi() !== null) await dugmeyeBas('Sonra karar ver')
  while (seritler().length > 0) await dugmeyeBas('Tamam')
  await programiKaldir()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})

describe('açıklama kutuları (F4-29)', { timeout: 60_000 }, () => {
  it('Var olan projede kutular düğme olarak görünüyor; açmak, boş bırakmak ve Esc hiçbir kayıt yazmıyor', async () => {
    const once = readdirSync(klasor())
    await kartta()
    expect(bosDugmeler()).toEqual(['+ Formülasyon', '+ Analitik', `+ ${SIPARIS}`, '+ Patent'])
    await bitir(bosKutuyuAc('Patent'))
    const k = bosKutuyuAc(SIPARIS)
    yazi(k, 'vazgeçilen')
    fireEvent.keyDown(k, { key: 'Escape' })
    await bekle(2500)
    await yazildi()
    expect([bosDugmeler().length, readdirSync(klasor())]).toEqual([4, once])
  })

  it('Yazılan kutu tarihiyle görünüyor; değişince ve boşaltılınca eski yazı "Önceki açıklamalar"da', async () => {
    await kartta()
    await kutuyaYaz('Patent', 'İlk\nyazı')
    expect([bosDugmeler(), kutusu('Patent')!.textContent]).toEqual([['+ Formülasyon', '+ Analitik', `+ ${SIPARIS}`], expect.stringMatching(/İlk\nyazı.*Son güncelleme \d\d\.\d\d\.\d{4}/s)])
    for (const metin of ['İkinci', '']) {
      fireEvent.click(within(kutusu('Patent')!).getByRole('button', { name: /^Patent: (?!alan)/ }))
      const k = screen.getByRole('textbox', { name: 'Patent' })
      yazi(k, metin)
      await bitir(k)
    }
    await dugmeyeBas('Önceki açıklamalar (2)')
    expect(within(kutusu('Patent')!).getAllByRole('listitem').map((l) => l.textContent!.replace(/^[\d.]+/, ''))).toEqual(['İkinci', 'İlk\nyazı'])
    await yazildi()
    expect(await kutu('patent')).toEqual({ guncel: '', onceki: ['İlk\nyazı', 'İkinci'] })
    await yenilensin()
    expect(kutusu('Patent')).not.toBeNull()
  })

  it('Ctrl+Z ilk yazıyı da geri alıyor: kutu yeniden düğme oluyor', async () => {
    await kartta()
    await kutuyaYaz('Patent', 'P1')
    await yazildi()
    await yenilensin()
    await ctrlZ()
    await olunca(() => expect(bosDugmeler()).toContain('+ Patent'))
    await yazildi()
    expect([await kutu('patent'), soruPenceresi()]).toEqual([{ guncel: undefined, onceki: [] }, null])
  })

  it('Menüden taşıma, aradaki boş kutuları atlayıp görünen komşuyla yer değiştiriyor', async () => {
    await kartta()
    await kutuyaYaz('Formülasyon', 'F')
    await kutuyaYaz('Patent', 'P')
    const sira = (): (string | null)[] => screen.getAllByRole('region').map((x) => x.getAttribute('aria-label')).filter((x) => x === 'Formülasyon' || x === 'Patent')
    expect(sira()).toEqual(['Formülasyon', 'Patent'])
    fireEvent.click(within(kutusu('Patent')!).getByRole('button', { name: 'Patent: alan işlemleri' }))
    await bekle()
    fireEvent.click(screen.getAllByRole('menuitem').find((m) => m.textContent === 'Yukarı taşı')!)
    await bekle(50)
    expect(sira()).toEqual(['Patent', 'Formülasyon'])
  })

  it('Çöpteki projede boş kutular için düğme yok, dolu kutu salt okunur', async () => {
    await baskasi(patent('P1'))
    await kartta()
    await copeTasi()
    await olunca(() => expect(bosDugmeler()).toEqual([]))
    expect([kutusu('Patent')!.textContent, within(kutusu('Patent')!).queryByRole('button')]).toEqual([expect.stringContaining('P1'), null])
  })
})

describe('etkin madde kartının iki metni (F4-30)', { timeout: 60_000 }, () => {
  it('Boşken düğme; yazılınca kartta, satır sonlarıyla; boşaltılınca yeniden düğme; kapatıp açınca yerinde', async () => {
    await kartta('Etkin Madde')
    expect(screen.getByRole('region', { name: 'Etken X' }).textContent).toMatch(/^API/)
    expect(bosDugmeler()).toEqual(['+ Açıklama', `+ ${FARMAKOPE}`])
    await kutuyaYaz('Açıklama', 'Kaynak\nnotu')
    await kutuyaYaz(FARMAKOPE, 'EP')
    expect([bosDugmeler(), alan('Açıklama').textContent, alan(FARMAKOPE).textContent]).toEqual([[], 'Kaynak\nnotu', 'EP'])
    fireEvent.click(alan(FARMAKOPE))
    const k = document.activeElement as HTMLTextAreaElement
    yazi(k, '')
    await bitir(k)
    expect(bosDugmeler()).toEqual([`+ ${FARMAKOPE}`])
    await yazildi()
    await kapanistaKaydet(Promise.resolve(program.kurulum), program.o.yerelKok, 3000)
    cleanup()
    await programiAc(program.o)
    await kartta('Etkin Madde')
    expect([bosDugmeler(), alan('Açıklama').textContent, await emMetinleri()]).toEqual([[`+ ${FARMAKOPE}`], 'Kaynak\nnotu', ['Kaynak\nnotu', '']])
  })
})

// "+ Ad" ile açılan ve dolu kutular; ikisi de F3-42, F3-50 ve F3-51 kurallarına uyar.
const YERLER = [
  ['açıklama kutusu', 'Bilgiler', 'Patent', patent, async () => (await kutu('patent')).guncel],
  ['etkin madde metni', 'Etkin Madde', FARMAKOPE, (m: string) => emMetni('farmakope_analitik_metot', m), async () => (await emMetinleri())[1]]
] as const
describe.each(YERLER)('yazarken gelen değişiklik ve kapanış: %s', { timeout: 60_000 }, (_, sekmesi, ad, islemi, agdaki) => {
  const dosya = sekmesi === 'Bilgiler' ? 'genel' : 'etkin_madde'
  const degerler = async (): Promise<string[]> => [...(await bolumuOku(klasor(), dosya)).kayitlar.values()].map((k) => JSON.stringify(k.kayit.veri)).filter((m) => m.includes('BENİM'))
  const bosAc = (): HTMLElement => {
    const k = bosKutuyuAc(ad)
    yazi(k, 'BENİM')
    return k
  }

  it('Başkası aynı boş kutuyu doldurdu: yazılan kutu ekrandan kalkmıyor; çıkınca soruluyor', async () => {
    await kartta(sekmesi)
    const k = bosAc() as HTMLTextAreaElement
    await baskasi(islemi('BAŞKASI') as KartIslemi)
    await yenilensin()
    expect([k.isConnected, k.value, document.activeElement === k]).toEqual([true, 'BENİM', true])
    await kullaniciCikti(k)
    await soruluyor('BENİM', 'BAŞKASI')
    expect(bosDugmeler()).not.toContain(`+ ${ad}`)
  })

  it('Kart yenilenmeden çıkıldı: yine soruluyor, iki yazı da duruyor', async () => {
    await kartta(sekmesi)
    const k = bosAc()
    await baskasi(islemi('BAŞKASI') as KartIslemi)
    await bitir(k)
    await soruluyor('BENİM', 'BAŞKASI')
    expect(await degerler()).toHaveLength(1)
  })

  it('Dolu kutuda yazarken başkası boşalttı: yazı ekrandan kalkmıyor; çıkınca soruluyor', async () => {
    await baskasi(islemi('İLK') as KartIslemi)
    await kartta(sekmesi)
    fireEvent.click(sekmesi === 'Bilgiler' ? within(kutusu(ad)!).getByRole('button', { name: `${ad}: İLK` }) : alan(ad))
    const k = document.activeElement as HTMLTextAreaElement
    yazi(k, 'BENİM')
    await baskasi((sekmesi === 'Bilgiler' ? patent('') : emMetni('farmakope_analitik_metot', null)) as KartIslemi)
    await yenilensin()
    expect([k.isConnected, k.value]).toEqual([true, 'BENİM'])
    await kullaniciCikti(k)
    await soruluyor('BENİM')
  })

  it('Yenileme sürerken açık kalan kutunun yazısı duruyor, başkasının öteki alanı da geliyor', async () => {
    await kartta(sekmesi)
    const k = bosAc() as HTMLTextAreaElement
    await baskasi({ tur: 'deger', bolum: 'genel', alan: 'doz', deger: '8 mg' }, emMetni('aciklama', 'Öteki') as never)
    await yenilensin()
    expect([k.isConnected, k.value]).toEqual([true, 'BENİM'])
    await bitir(k)
    await yazildi()
    expect([await agdaki(), (await emMetinleri())[0], JSON.stringify(await veri('genel')).includes('8 mg'), soruPenceresi()]).toEqual(['BENİM', 'Öteki', true, null])
  })

  it('Proje çöpe taşındı: yazı kaydediliyor, şeritte yazıyor', async () => {
    await kartta(sekmesi)
    bosAc()
    await copeTasi()
    await olunca(() => expect(seritler()).toEqual([`Yazmakta olduğunuz "${ad}" alanı kaydedildi.Tamam`]))
    await yazildi()
    expect(await agdaki()).toBe('BENİM')
  })

  it('(2) Program kapatılıyor: yarım yazı kaydediliyor, sonraki açılışta yerinde', async () => {
    await kartta(sekmesi)
    bosAc()
    const { kapanistanOnce } = await import('../../../kullanici_programi/src/main/kurulum')
    expect(await kapanistanOnce(program.kurulum)).toBe(true)
    await kapanistaKaydet(Promise.resolve(program.kurulum), program.o.yerelKok, 3000)
    cleanup()
    await programiAc(program.o)
    await denetle()
    await yazildi()
    expect(await agdaki()).toBe('BENİM')
  })

  it('(1) Kaydın yanıtı gelmeden kapanıyor: sonraki açılışta bir kez yazılı', async () => {
    let ariza = false
    webdav.kur(program.o.agYolu, { sonHata: (i, yol) => (ariza && i === 'writeFile' && yol.includes(`${dosya}_r`) ? 'EIO' : null) })
    await kartta(sekmesi)
    const k = bosAc()
    ariza = true
    await bitir(k)
    void program.kurulum.otomatik!.hemenKaydet(P, dosya)
    await bekle(100)
    await kapanistaKaydet(Promise.resolve(program.kurulum), program.o.yerelKok, 3000)
    cleanup()
    webdav.kur(program.o.agYolu)
    await programiAc(program.o)
    await denetle()
    await denetle()
    expect([await agdaki(), (await degerler()).length]).toEqual(['BENİM', 1])
  })

  it('(3) Yazılıp hemen boşaltıldı: boş kalıyor; hiçbir yazı geri gelmiyor', async () => {
    await kartta(sekmesi)
    await bitir(bosAc())
    fireEvent.click(sekmesi === 'Bilgiler' ? within(kutusu(ad)!).getByRole('button', { name: `${ad}: BENİM` }) : alan(ad))
    const k = document.activeElement as HTMLTextAreaElement
    yazi(k, '')
    await bitir(k)
    await yazildi()
    await yenilensin()
    expect([await agdaki(), soruPenceresi()]).toEqual(['', null])
  })

  it('(4), (5) Ağa yazılamıyor, sonra bakım açılıyor: yazı bekliyor, bitince yazılıyor', async () => {
    const bakim = (acik: boolean, n: number, dayanak: string[] = []): Promise<string> => kayitYaz(join(program.o.agYolu, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n, dayanak, tarih: new Date().toISOString(), veri: { acik }, degisenAlanlar: [] })
    await kartta(sekmesi)
    webdav.kur(program.o.agYolu, { hata: (i) => (i === 'writeFile' ? 'EACCES' : null) })
    await bitir(bosAc())
    await yazildi() // bu bilgisayarda bekliyor
    expect(await degerler()).toEqual([])
    webdav.kur(program.o.agYolu)
    const ilk = await bakim(true, 1)
    await denetle()
    expect(await degerler()).toEqual([])
    await bakim(false, 2, [ilk])
    await denetle()
    expect(await agdaki()).toBe('BENİM')
  })

  it('(6) İki yazar iki ayrı kutuya yazdı, biri ötekinin dosyasını geç görüyor: ikisi de kalıyor, soru yok', async () => {
    await kartta(sekmesi)
    webdav.kur(program.o.agYolu, { gecListe: true })
    await baskasi((sekmesi === 'Bilgiler' ? { tur: 'aciklama', alan: 'etkin_madde_siparisi_aciklamasi', metin: 'ÖTEKİ' } : emMetni('aciklama', 'ÖTEKİ')) as KartIslemi)
    await bitir(bosAc())
    await yazildi()
    webdav.kur(program.o.agYolu)
    await olunca(async () => {
      await yenilensin()
      expect([await agdaki(), sekmesi === 'Bilgiler' ? (await kutu('etkinMaddeSiparisi')).guncel : (await emMetinleri())[0]]).toEqual(['BENİM', 'ÖTEKİ'])
    })
    expect(soruPenceresi()).toBeNull()
  })
})
