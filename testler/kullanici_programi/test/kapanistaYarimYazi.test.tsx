// @vitest-environment jsdom
import { cleanup, fireEvent } from '@testing-library/react'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { bekleyenleriListele, bilgiAlaniDegeri, bolumuOku, tabloAlaniDegeri } from '@arge/veri'
import { kapanisDenetimi, kapanistaKaydet, kapanistanOnce, oturumKapaniyor, type KapanisSorusu } from '../../../kullanici_programi/src/main/kurulum'
import { yeniProje } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { YARIM_YAZILAR_DOSYASI } from '../../../kullanici_programi/src/main/yarimYazilar'
import { seritleriUnut } from '../../../kullanici_programi/src/renderer/src/yarimYazi'
import { webdav } from '../../veri/test/yardimci/webdav'
import { alan, bekle, dugmeyeBas, ekraniAc, geciciKlasor, hucre, kartiAc, listeyeDon, listeYazisi, olunca, P, program, programiAc, programiKaldir, programKur, sekme } from './yardimci/program'

// F3-51: Program kapatılırken kutudaki yarım yazı ve açık pencere (TASARIM.md "Ekran salt okunur olurken yarım kalan yazı" 4;
// YOL_HARITASI.md F3-P11 tablosu). Çalışan programın tamamı, ana sürecin kapanış yoluyla (main/index.ts) denenir. Veriler uydurmadır.
let cikildi: boolean
let kapanma: ReturnType<typeof kapanisDenetimi>
// main/index.ts'teki gibi
function kapanmayiKur(): void {
  const { kurulum, o } = program
  cikildi = false
  kapanma = kapanisDenetimi(
    (oturum) => (oturum ? kapanistaKaydet(Promise.resolve(kurulum), o.yerelKok, 0, undefined, 0) : kapanistaKaydet(Promise.resolve(kurulum), o.yerelKok, 3000)),
    () => void (cikildi = true),
    (oturum) => (oturum ? oturumKapaniyor(kurulum) : kapanistanOnce(kurulum))
  )
}
const carpiyaBas = async (): Promise<void> => {
  kapanma({ preventDefault: () => undefined })
  await bekle(50)
}
const kapandi = (): Promise<void> => olunca(() => expect(cikildi).toBe(true))
// Program kapandı, yeniden açılıyor: ekranın ve ana sürecin belleği yok.
async function yenidenAc(): Promise<void> {
  cleanup()
  seritleriUnut()
  webdav.kur(program.o.agYolu)
  await programiAc(program.o)
  kapanmayiKur()
  await ekraniAc()
  await bekle(50)
}
async function kartta(): Promise<void> {
  await ekraniAc()
  await kartiAc()
  await olunca(() => expect(alan('Doz')).toBeDefined())
  await bekle(100)
}
const kutuAc = async (ad: string, yazi: string): Promise<HTMLElement> => {
  fireEvent.click(alan(ad))
  const kutu = document.activeElement as HTMLElement
  fireEvent.change(kutu, { target: { value: yazi } })
  await bekle()
  return kutu
}
const bolumEkle = async (yazi: string | null): Promise<void> => {
  await dugmeyeBas('+ Bölüm ekle')
  if (yazi !== null) fireEvent.change(document.querySelector('dialog input')!, { target: { value: yazi } })
  await bekle()
}
const seritler = (): string[] => [...document.querySelectorAll('[role="note"], [role="alert"]')].map((s) => s.textContent!).filter((m) => /Yazmakta olduğunuz|alanına yazdığınız/.test(m))
const SAKLANAN = (ad: string, yazi: string): string => `Deneme Ürün · "${ad}" alanına yazdığınız "${yazi}" kaydedilmedi.KopyalaTamam`
const soru = (): HTMLElement | undefined => [...document.querySelectorAll<HTMLElement>('dialog')].find((d) => d.textContent!.includes('Program kapatılsın mı?'))
const agdaki = async (): Promise<{ doz: unknown; durum: unknown; tarih: unknown; kayit: number; metin: string }> => {
  const b = await bolumuOku(join(program.o.agYolu, 'projeler', P), 'genel')
  const v = b.esas!.kayit.veri as Parameters<typeof tabloAlaniDegeri>[0]
  return { doz: bilgiAlaniDegeri(v, 'genel', 'doz'), durum: tabloAlaniDegeri(v, 'durum'), tarih: bilgiAlaniDegeri(v, 'genel', 'baslangic_tarihi'), kayit: b.kayitlar.size, metin: JSON.stringify(v) }
}
const bekleyenler = async (): Promise<unknown[]> => (await bekleyenleriListele(join(program.o.yerelKok, 'bekleyen'))).bekleyenler.filter((b) => b.kayit.bolum === 'genel').map((b) => bilgiAlaniDegeri(b.kayit.veri as never, 'genel', 'doz'))
const denetle = (): Promise<unknown> => program.kurulum.izleyici.denetle()

beforeEach(async () => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
  await programKur()
  webdav.kur(program.o.agYolu)
  kapanmayiKur()
})
afterEach(async () => {
  seritleriUnut()
  vi.restoreAllMocks()
  await programiKaldir()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})

describe('program kapatılırken kutudaki yarım yazı (F3-51)', { timeout: 60_000 }, () => {
  it.each(['ağ var', 'ağ yok'])('Geçerli yazı (kart, %s): soru çıkmıyor; bekleyen kayıt oluyor, açılışta görünüyor ve ağa yazılıyor', async (ag) => {
    await kartta()
    await kutuAc('Doz', '5 mg')
    if (ag === 'ağ yok') webdav.kur(program.o.agYolu, { hata: () => 'ENETUNREACH' })
    const basi = Date.now()
    await carpiyaBas()
    expect(soru()).toBeUndefined()
    await kapandi()
    expect(Date.now() - basi).toBeLessThan(ag === 'ağ var' ? 1500 : 5000)
    expect(await bekleyenler()).toEqual(['5 mg'])
    await yenidenAc()
    expect(seritler()).toEqual([])
    await kartiAc()
    await olunca(() => expect(alan('Doz')?.textContent).toBe('5 mg'))
    await olunca(async () => {
      await denetle()
      expect((await agdaki()).doz).toBe('5 mg')
    })
    expect((await agdaki()).kayit).toBe(2)
  })

  it('Geçerli yazı (liste hücresi): açılışta listede görünüyor', async () => {
    await ekraniAc()
    fireEvent.doubleClick(hucre('Durum'))
    fireEvent.change(hucre('Durum').querySelector('input')!, { target: { value: 'Beklemede' } })
    await bekle()
    await carpiyaBas()
    await kapandi()
    await yenidenAc()
    await olunca(() => expect(listeYazisi('Durum')).toContain('Beklemede'))
    await olunca(async () => {
      await denetle()
      expect((await agdaki()).durum).toBe('Beklemede')
    })
  })

  it('Değişmemiş yazı: kayıt oluşmuyor, soru ve şerit çıkmıyor', async () => {
    await kartta()
    await kutuAc('Doz', '')
    await carpiyaBas()
    await kapandi()
    expect([soru(), await bekleyenler(), (await agdaki()).kayit]).toEqual([undefined, [], 1])
    await yenidenAc()
    expect([seritler(), existsSync(join(program.o.yerelKok, YARIM_YAZILAR_DOSYASI))]).toEqual([[], false])
  })

  it('Geçersiz yazı: kapanış durmuyor; sonraki açılışta projenin adıyla şeritte, "Tamam"a basılana kadar her açılışta', async () => {
    const kopyalanan = vi.fn(async () => undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: kopyalanan } })
    await kartta()
    await kutuAc('Proje başlangıç tarihi', '12.1')
    await carpiyaBas()
    expect(soru()).toBeUndefined()
    await kapandi()
    for (let i = 0; i < 2; i++) {
      await yenidenAc()
      expect(seritler()).toEqual([SAKLANAN('Proje başlangıç tarihi', '12.1')])
      await carpiyaBas()
      await kapandi()
    }
    await yenidenAc()
    await dugmeyeBas('Kopyala')
    expect(kopyalanan).toHaveBeenCalledWith('12.1')
    await dugmeyeBas('Tamam')
    expect(seritler()).toEqual([])
    await carpiyaBas()
    await kapandi()
    await yenidenAc()
    expect([seritler(), (await agdaki()).tarih]).toEqual([[], null])
  })

  it('Birden çok geçersiz yazı alt alta; biri kapatılınca öteki kalıyor', async () => {
    await kartta()
    ;(await kutuAc('Proje başlangıç tarihi', '12.1')).blur()
    await bekle()
    fireEvent.click(alan('Doz'))
    await bekle()
    await carpiyaBas()
    await kapandi()
    await yenidenAc()
    fireEvent.doubleClick(hucre('Hedef bitiş'))
    fireEvent.change(hucre('Hedef bitiş').querySelector('input')!, { target: { value: '31.2' } })
    await bekle()
    await carpiyaBas()
    await kapandi()
    await yenidenAc()
    expect(seritler()).toEqual([SAKLANAN('Proje başlangıç tarihi', '12.1'), SAKLANAN('Hedef bitiş', '31.2')])
    await dugmeyeBas('Tamam')
    expect(seritler()).toEqual([SAKLANAN('Hedef bitiş', '31.2')])
  })

  it('Yerel diske de yazılamıyor: kapanış takılmıyor, okunamayan dosyanın üstüne yazılmıyor', async () => {
    mkdirSync(join(program.o.yerelKok, YARIM_YAZILAR_DOSYASI), { recursive: true }) // dosya okunamaz ve yazılamaz
    await kartta()
    await kutuAc('Proje başlangıç tarihi', '12.1')
    await carpiyaBas()
    await kapandi()
    rmSync(join(program.o.yerelKok, YARIM_YAZILAR_DOSYASI), { recursive: true })
    await yenidenAc()
    expect(seritler()).toEqual([])
  })

  it('Ekran yanıt vermiyor: kapanış en çok 2 sn bekliyor', async () => {
    await programiAc(program.o, { donuk: true })
    kapanmayiKur()
    const basi = Date.now()
    await carpiyaBas()
    await kapandi()
    expect(Date.now() - basi).toBeLessThan(3500)
  })
})

describe('program kapatılırken açık pencere (F3-51)', { timeout: 60_000 }, () => {
  it('İçine yazılmış pencere: soruluyor; "Geri dön" ve Esc ile program açık, yazı pencerede; "Kapat" ile kapanıyor, içerik saklanmıyor', async () => {
    await kartta()
    await bolumEkle('Uydurma bölüm')
    for (const vazgec of [() => dugmeyeBas('Geri dön'), async () => void fireEvent(soru()!, new Event('cancel', { cancelable: true }))]) {
      await carpiyaBas()
      expect(soru()!.textContent).toBe('"Bölüm ekle" penceresindeki bilgiler kaydedilmedi.Program kapatılsın mı?Geri dönKapat')
      expect(document.activeElement!.textContent).toBe('Geri dön')
      await carpiyaBas() // ikinci basış ikinci soru açmaz
      expect(document.querySelectorAll('dialog')).toHaveLength(2)
      await vazgec()
      await bekle(50)
      expect([soru(), cikildi, document.querySelector<HTMLInputElement>('dialog input')!.value]).toEqual([undefined, false, 'Uydurma bölüm'])
    }
    await carpiyaBas()
    await dugmeyeBas('Kapat')
    await kapandi()
    await yenidenAc()
    expect([seritler(), (await agdaki()).metin.includes('Uydurma bölüm')]).toEqual([[], false])
  })

  it('Soru açıkken yanıt beklenir: süre dolunca kendiliğinden kapanmaz', async () => {
    await kartta()
    await bolumEkle('Uydurma bölüm')
    await carpiyaBas()
    await bekle(2500)
    expect([soru() !== undefined, cikildi]).toEqual([true, false])
    await dugmeyeBas('Geri dön')
  })

  it.each([
    ['hiçbir şey yazılmamış', null],
    ['yazılıp silinmiş', '']
  ])('%s pencere için sorulmuyor', async (_, yazi) => {
    await kartta()
    await bolumEkle(yazi === null ? null : 'x')
    if (yazi !== null) fireEvent.change(document.querySelector('dialog input')!, { target: { value: yazi } })
    await carpiyaBas()
    expect(soru()).toBeUndefined()
    await kapandi()
  })

  it('Yalnızca seçim yapılmış pencere için de soruluyor (Doküman ekle: dosya seçildi)', async () => {
    await kartta()
    await sekme('Dokümanlar')
    await dugmeyeBas('+ Doküman ekle')
    await carpiyaBas()
    expect(soru()).toBeUndefined()
    await kapandi()
    await yenidenAc()
    await kartiAc()
    await sekme('Dokümanlar')
    await dugmeyeBas('+ Doküman ekle')
    await dugmeyeBas(/Dosya seç/)
    await bekle(100)
    await carpiyaBas()
    expect(soru()?.textContent).toContain('"Doküman ekle" penceresindeki')
    await dugmeyeBas('Geri dön')
  })

  it.each(['Geri dön', 'Kapat'])('Pencere açıkken başka ortak klasöre geçilmiş (eski sayfa duruyor): yanıt bekleniyor (%s)', async (yanit) => {
    await kartta()
    await denetle()
    await bolumEkle('Uydurma bölüm')
    const yeni = join(geciciKlasor(), 'yeni_ag')
    mkdirSync(yeni)
    await yeniProje({ agYolu: yeni, yerelKok: join(geciciKlasor(), 'k2') }, 'Öteki Ürün')
    webdav.kapat()
    renameSync(program.o.agYolu, join(geciciKlasor(), 'eski_ag'))
    renameSync(yeni, program.o.agYolu)
    webdav.kur(program.o.agYolu)
    const saat = Date.now.bind(Date)
    vi.spyOn(Date, 'now').mockImplementation(() => saat() + 120_000) // klasör kimliğinin görünmesi beklenen süre geçti
    await denetle()
    await olunca(() => expect(document.querySelector('dialog')!.textContent).toContain('başka bir ortak klasöre geçti')) // ekran yüklenmedi
    expect(document.querySelector<HTMLInputElement>('dialog input')?.value).toBe('Uydurma bölüm')
    await carpiyaBas()
    await bekle(2500)
    expect([soru() !== undefined, cikildi]).toEqual([true, false])
    await dugmeyeBas(yanit)
    if (yanit === 'Kapat') return kapandi()
    await bekle(100)
    expect([soru(), cikildi]).toEqual([undefined, false])
  })

  it('"Kapat" dendi, yazı alınamıyor: en çok 2 sn sonra kapanıyor', async () => {
    await kartta()
    await kutuAc('Doz', '5 mg')
    await bolumEkle('Uydurma bölüm')
    await carpiyaBas()
    const asil = program.arge.yaziVerildi
    program.arge.yaziVerildi = (no, y) => (y === true ? new Promise(() => undefined) : asil(no, y)) // son yanıt gelmiyor
    await dugmeyeBas('Kapat')
    const basi = Date.now()
    await kapandi()
    expect(Date.now() - basi).toBeLessThan(3500)
  })

  it('Aktarım sürüyorsa önce aktarım sorusu; ikisi birlikte çıkmıyor', async () => {
    await kartta()
    await bolumEkle('Uydurma bölüm')
    let yanitla!: (k: boolean) => void
    vi.spyOn(program.kurulum.kapanisSorusu as KapanisSorusu, 'sor').mockReturnValue(new Promise((r) => (yanitla = r)))
    await carpiyaBas()
    await bekle(200)
    expect(soru()).toBeUndefined()
    yanitla(true)
    await olunca(() => expect(soru()).toBeDefined())
    await dugmeyeBas('Geri dön')
    await bekle(50)
    expect(cikildi).toBe(false)
  })
})

describe('Windows oturumu kapanıyor (F3-51)', { timeout: 60_000 }, () => {
  const oturumBitti = (): void => kapanma({ preventDefault: () => undefined }, true)

  it('Soru çıkmıyor; geçerli yazı kaydediliyor, penceredeki yazılar ve geçersiz yazı sonraki açılışta şeritte', async () => {
    await kartta()
    ;(await kutuAc('Proje başlangıç tarihi', '12.1')).blur()
    await kutuAc('Doz', '5 mg')
    await bolumEkle('Uydurma bölüm')
    await bekle(400)
    oturumBitti()
    await kapandi()
    expect([soru(), await bekleyenler()]).toEqual([undefined, ['5 mg']])
    await yenidenAc()
    expect(seritler().sort()).toEqual([SAKLANAN('Bölüm adı', 'Uydurma bölüm'), SAKLANAN('Proje başlangıç tarihi', '12.1')])
  })

  it('Windows programı beklemeden sonlandırdı: yazılar yine saklanmış', async () => {
    await kartta()
    await kutuAc('Doz', '5 mg')
    await bekle(400)
    void oturumKapaniyor(program.kurulum) // dönmeden önce yazılır
    expect(JSON.parse(readFileSync(join(program.o.yerelKok, YARIM_YAZILAR_DOSYASI), 'utf8'))).toMatchObject([{ proje: 'Deneme Ürün', alan: 'Doz', metin: '5 mg' }])
  })

  it('Açık soru varken oturum kapanıyor: soru beklenmiyor', async () => {
    await kartta()
    await bolumEkle('Uydurma bölüm')
    await bekle(400)
    await carpiyaBas()
    expect(soru()).toBeDefined()
    oturumBitti()
    await kapandi()
    await yenidenAc()
    expect(seritler()).toEqual([SAKLANAN('Bölüm adı', 'Uydurma bölüm')])
  })

  it('Arama kutusundaki yazı ve değiştirilmemiş kutu bildirilmiyor', async () => {
    await kartta()
    fireEvent.change(await kutuAc('Doz', '5 mg'), { target: { value: '5 mg' } })
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' })
    await bekle(100)
    fireEvent.click(alan('Doz')) // açık, değiştirilmemiş
    await bekle(400)
    program.kurulum.yarimYazilar!.oturumKapaniyor()
    expect(existsSync(join(program.o.yerelKok, YARIM_YAZILAR_DOSYASI))).toBe(false)
    await listeyeDon()
    const arama = document.querySelector<HTMLInputElement>('input[type="search"]')!
    arama.focus()
    fireEvent.change(arama, { target: { value: 'Den' } })
    await bekle(400)
    void oturumKapaniyor(program.kurulum)
    expect(existsSync(join(program.o.yerelKok, YARIM_YAZILAR_DOSYASI))).toBe(false)
  })
})
