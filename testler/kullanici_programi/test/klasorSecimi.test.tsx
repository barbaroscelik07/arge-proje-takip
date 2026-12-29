// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { klasorKimligiYaz, yeniKlasorKimligi } from '@arge/veri'
import { BAGLANTI_DOSYASI, baglantiAyariniHazirla, type BaglantiDurumu } from '../../../kullanici_programi/src/main/baglantiAyari'
import { KlasorSoruKutusu } from '../../../kullanici_programi/src/main/klasorSecimi'
import { copKutusuIsleyici } from '../../../kullanici_programi/src/main/copKutusu'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { KOPRU_KANALLARI, type OzetSatiri } from '../../../kullanici_programi/src/kopru'
import { kapanistaKaydet, kopruyuKur } from '../../../kullanici_programi/src/main/kurulum'
import { izlenenKayit, sonKayitlariUnut, yeniProje } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { KlasorSorusuPenceresi } from '../../../kullanici_programi/src/renderer/src/KlasorSorusu'
import { webdav } from '../../veri/test/yardimci/webdav'

// F4-39: Ortak klasörün seçilmesi (TASARIM.md "Ortak klasörün hatırlanması ve seçimin denetlenmesi" 2–5). Gerçek klasörler, gerçek
// pencereler; yalnızca Electron'un klasör seçme penceresi ve ağ taklittir. Klasör ve proje adları uydurmadır.
let tmp = ''
let program = ''
let yerel = ''
let secilecekler: (string | null)[] = [] // klasör seçme penceresinin sırayla verecekleri
let kutu: KlasorSoruKutusu
let baglanti: Promise<BaglantiDurumu>
const yol = (...p: string[]): string => join(tmp, 'ag', ...p)
const klasor = (...p: string[]): string => {
  mkdirSync(yol(...p), { recursive: true })
  return yol(...p)
}
const bekle = (ms = 0): Promise<void> => act(() => new Promise<void>((r) => setTimeout(r, ms)))
async function projeler(kok: string, sayi: number): Promise<string> {
  for (let i = 0; i < sayi; i++) expect((await yeniProje({ agYolu: kok, yerelKok: join(tmp, 'baska') }, `Uydurma ${i}`)).durum).toBe('oluşturuldu')
  return kok
}
const ayar = (yer: string): unknown => (existsSync(join(yer, BAGLANTI_DOSYASI)) ? JSON.parse(readFileSync(join(yer, BAGLANTI_DOSYASI), 'utf8')) : null)
const kayitliYol = (agYolu: string, ek: object = {}): void => writeFileSync(join(program, BAGLANTI_DOSYASI), JSON.stringify({ agYolu, ...ek }))
const pencere = (): string | null => document.querySelector('dialog')?.textContent ?? null
const dugmeler = (): string[] => [...document.querySelectorAll('dialog button')].map((b) => b.textContent!)
const onerilen = (): string | null => document.activeElement?.textContent ?? null
// Karar verilene kadar hiçbir yere (seçilen klasör, komşuları, ayar) yazılmadı.
const yazilanlar = (): string[] => webdav.islemler.filter((x) => ['mkdir', 'writeFile', 'unlink'].includes(x.islem)).map((x) => x.yol)
const olunca = async (f: () => unknown): Promise<void> => {
  for (const son = Date.now() + 20_000; ; ) {
    try {
      return void (await f())
    } catch (e) {
      if (Date.now() > son) throw e
    }
    await bekle(10)
  }
}
const bas = async (ad: string): Promise<void> => {
  fireEvent.click(screen.getByRole('button', { name: ad }))
  await bekle()
}
// Program açılıyor. Kurulumdan sonraki yazmalar izlenir.
async function ac(...secilen: (string | null)[]): Promise<void> {
  cleanup()
  secilecekler = secilen
  const dinleyen = new Set<() => void>()
  kutu = new KlasorSoruKutusu(() => dinleyen.forEach((f) => f()))
  ;(window as unknown as { arge: object }).arge = {
    klasorSorusu: async () => structuredClone(kutu.soru()),
    klasorYanitla: async (no: number, y: never) => kutu.yanitla(no, y),
    klasorSorusuDegisti: (f: () => void) => (dinleyen.add(f), () => void dinleyen.delete(f))
  }
  render(<KlasorSorusuPenceresi />)
  webdav.kur(tmp, webdav.ayar.kok === '' ? {} : webdav.ayar)
  baglanti = baglantiAyariniHazirla(program, yerel, { yoluSor: async () => (secilecekler.length > 0 ? secilecekler.shift()! : null), kutu })
  await bekle()
}
const soruldu = (metin: string): Promise<void> => olunca(() => expect(pencere()).toContain(metin))
const baglandi = async (agYolu: string): Promise<void> => {
  let b: BaglantiDurumu | undefined
  void baglanti.then((x) => (b = x))
  await olunca(() => expect(b).toMatchObject({ durum: 'hazır', agYolu }))
  await olunca(() => expect(pencere()).toBeNull())
}

beforeEach(() => {
  tmp = mkdtempSync(join(tmpdir(), 'arge-klasor-'))
  program = join(tmp, 'program')
  yerel = join(tmp, 'yerel')
  for (const k of [program, yerel, yol()]) mkdirSync(k)
})
afterEach(() => {
  cleanup()
  webdav.kapat()
  rmSync(tmp, { recursive: true, force: true })
})

describe('seçilen klasörün denetlenmesi (F4-39, madde 2 ve 3)', { timeout: 30_000 }, () => {
  it('Seçilen klasörde proje var: sorulmadan kullanılıyor, yol iki yere de yazılıyor', async () => {
    const ortak = await projeler(klasor('ortak'), 2)
    await ac(ortak)
    await baglandi(ortak)
    expect([ayar(program), ayar(yerel)]).toEqual([{ agYolu: ortak }, { agYolu: ortak }])
    expect(yazilanlar().filter((y) => y.startsWith('ag'))).toEqual([])
  })

  it('Seçilen klasördeki tek proje çöp kutusunda: proje sayılıyor, sorulmuyor', async () => {
    const ortak = await projeler(klasor('ortak'), 1)
    const o = { agYolu: ortak, yerelKok: join(tmp, 'baska') }
    expect(await copKutusuIsleyici(o, new OtomatikKayit(izlenenKayit(o)))({ kimlikler: ['P-0001'], copte: true })).toMatchObject({ yapilan: ['P-0001'] })
    await ac(ortak)
    await baglandi(ortak)
  })

  it.each([
    ['bir üst', ['ortak'], ['ortak', 'bos']],
    ['iki üst', ['ortak'], ['ortak', 'projeler', 'P-0001']],
    ['bir alt', ['ust', 'ortak'], ['ust']]
  ])('Projeler seçilenin yakınında (%s): yol ve sayı gösteriliyor, "Bu klasörü kullan" oraya bağlanıyor; karara kadar hiçbir şey yazılmıyor', async (_, nerede, secilen) => {
    const ortak = await projeler(klasor(...nerede), 3)
    await ac(klasor(...secilen))
    await soruldu('Projeleriniz şu klasörde bulundu:')
    expect(pencere()).toContain(ortak)
    expect(pencere()).toContain('3 proje')
    expect([dugmeler(), onerilen()]).toEqual([['Bu klasörü kullan', 'Başka klasör seç', 'Seçtiğim boş klasörü kullan', 'Kapat'], 'Bu klasörü kullan'])
    expect([yazilanlar(), ayar(program), ayar(yerel)]).toEqual([[], null, null])
    await bas('Bu klasörü kullan')
    await baglandi(ortak)
    expect([ayar(program), ayar(yerel)]).toEqual([{ agYolu: ortak }, { agYolu: ortak }])
  })

  it('Üç üstte ve iki altta olan projeler yakında sayılmıyor', async () => {
    await projeler(klasor('uzak'), 1)
    await projeler(klasor('uzak', 'a', 'b', 'c', 'd', 'e'), 1)
    await ac(yol('uzak', 'a', 'b', 'c'))
    await soruldu('Bu klasörde proje bulunamadı.')
  })

  it('Yakında birden çok klasör: liste çıkıyor, seçmeden kullanılamıyor', async () => {
    await projeler(klasor('ust', 'A'), 1)
    const b = await projeler(klasor('ust', 'B'), 2)
    await ac(yol('ust'))
    await soruldu('Projeleriniz şu klasörde bulundu:')
    expect(screen.getAllByRole('radio').map((r) => [r.getAttribute('aria-label'), (r as HTMLInputElement).checked])).toEqual([[b, false], [yol('ust', 'A'), false]])
    expect((screen.getByRole('button', { name: 'Bu klasörü kullan' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole('radio', { name: b }))
    await bas('Bu klasörü kullan')
    await baglandi(b)
  })

  it('Yakınında da proje yok, klasörde kimlik kaydı var: sorulmadan kullanılıyor', async () => {
    const hazir = klasor('hazir')
    await klasorKimligiYaz(hazir, yeniKlasorKimligi())
    await ac(hazir)
    await baglandi(hazir)
  })

  it('Kimlik kaydı olan boş klasörün yakınında proje var: yine soruluyor (madde 3)', async () => {
    await projeler(klasor('ortak'), 1)
    const yanlis = klasor('ortak', 'yanlis')
    await klasorKimligiYaz(yanlis, yeniKlasorKimligi())
    await ac(yanlis)
    await soruldu('Projeleriniz şu klasörde bulundu:')
  })

  it('Hiçbiri yok: soruluyor, "Başka klasör seç" öneriliyor; "Boş klasör olarak kullan" bağlanıyor, karara kadar hiçbir şey yazılmıyor', async () => {
    const bos = klasor('bos')
    writeFileSync(join(bos, 'Not.txt'), '')
    await ac(bos)
    await soruldu('Bu klasörde proje bulunamadı.')
    expect(pencere()).toContain('Yeni ve boş bir ortak klasör olarak kullanılsın mı?')
    expect([dugmeler(), onerilen()]).toEqual([['Başka klasör seç', 'Boş klasör olarak kullan', 'Kapat'], 'Başka klasör seç'])
    expect([yazilanlar(), ayar(program), ayar(yerel), readdirSync(bos)]).toEqual([[], null, null, ['Not.txt']])
    await bas('Boş klasör olarak kullan')
    await baglandi(bos)
    expect([ayar(program), ayar(yerel)]).toEqual([{ agYolu: bos }, { agYolu: bos }])
  })

  it('"Başka klasör seç": yeni seçilen denetleniyor; klasör seçilmezse soru yeniden çıkıyor', async () => {
    const ortak = await projeler(klasor('uzakta', 'x', 'ortak'), 1)
    await ac(klasor('bos'), null, ortak)
    await soruldu('Bu klasörde proje bulunamadı.')
    await bas('Başka klasör seç')
    await soruldu('Bu klasörde proje bulunamadı.')
    await bas('Başka klasör seç')
    await baglandi(ortak)
  })

  it('"Seçtiğim boş klasörü kullan": önce boş klasör sorusu geliyor; kullanılınca sonraki açılışta yakındaki projeler sorulmuyor', async () => {
    await projeler(klasor('ortak'), 1)
    const bos = klasor('ortak', 'bos')
    await ac(bos)
    await soruldu('Projeleriniz şu klasörde bulundu:')
    await bas('Seçtiğim boş klasörü kullan')
    await soruldu('Yeni ve boş bir ortak klasör olarak kullanılsın mı?')
    expect(yazilanlar()).toEqual([])
    await bas('Boş klasör olarak kullan')
    await baglandi(bos)
    expect(ayar(yerel)).toEqual({ agYolu: bos, kal: true })
    await ac()
    await baglandi(bos)
  })

  it.each([
    ['klasör yok', () => ({}), () => yol('yok')],
    ['proje listesi okunamıyor', () => ({ hata: (i: string, y: string) => (i === 'readdir' && y.endsWith('bozuk/projeler') ? 'EIO' : null) }), () => klasor('bozuk', 'projeler').replace(/.projeler$/, '')],
    ['ağ yarıda koptu', () => ({ hata: (i: string, y: string) => (i === 'readdir' && y.endsWith('bozuk/projeler') ? 'ENOENT' : null) }), () => klasor('bozuk', 'projeler').replace(/.projeler$/, '')],
    ['alt klasör okunamıyor', () => ({ hata: (i: string, y: string) => (i === 'readdir' && y.endsWith('bozuk/alt') ? 'EIO' : null) }), () => klasor('bozuk', 'alt').replace(/.alt$/, '')],
    ['kimliğe bakılamıyor', () => ({ hata: (i: string, y: string) => (i === 'readdir' && y.endsWith('bozuk/sistem') && ++sayac > 1 ? 'EIO' : null) }), () => klasor('bozuk', 'sistem').replace(/.sistem$/, '')]
  ])('Klasör okunamadı (%s): boş sayılmıyor, hiçbir şey kaydedilmiyor; "Yeniden dene" aynı klasöre bakıyor', async (_, hata, sec) => {
    sayac = 0
    const secilen = sec()
    webdav.kur(tmp, hata() as never)
    await ac(secilen)
    await soruldu('Klasör okunamadı.')
    expect(pencere()).toContain('Yolu ve ağ bağlantısını kontrol edin.')
    expect([dugmeler(), onerilen()]).toEqual([['Yeniden dene', 'Başka klasör seç', 'Kapat'], 'Yeniden dene'])
    expect([yazilanlar(), ayar(program), ayar(yerel)]).toEqual([[], null, null])
    await projeler(existsSync(secilen) ? secilen : klasor('yok'), 0)
    webdav.kur(tmp) // düzeldi
    await bas('Yeniden dene')
    await soruldu('Bu klasörde proje bulunamadı.')
  })
  let sayac = 0

  it('İzin olmayan alt klasör ve okunamayan üst klasör seçimi engellemiyor', async () => {
    const bos = klasor('ust', 'bos')
    klasor('ust', 'bos', 'kapali')
    webdav.kur(tmp, { hata: (i, y) => (i === 'readdir' && (y === 'ag/ust' || y === 'ag') ? 'EIO' : i === 'readdir' && y.endsWith('kapali') ? 'EPERM' : null) })
    await ac(bos)
    await soruldu('Bu klasörde proje bulunamadı.')
  })

  it('Bakarken "Klasöre bakılıyor…" yazıyor; pencere kapatılırsa hiçbir şey kaydedilmiyor, sonraki açılışta yeniden soruluyor', async () => {
    const ortak = await projeler(klasor('ortak'), 1)
    webdav.kur(tmp, { okumaMs: 200 })
    await ac(ortak)
    await soruldu('Klasöre bakılıyor…')
    await bas('Kapat')
    expect(await baglanti).toEqual({ durum: 'yol girilmedi' })
    await bekle(600)
    expect([yazilanlar(), ayar(program), ayar(yerel), pencere()]).toEqual([[], null, null, null])
    webdav.kur(tmp)
    await ac(ortak)
    await baglandi(ortak)
  })

  it.each(['yakinda', 'bos', 'okunamadi'])('Soru penceresi kapatılırsa (%s; Esc de) hiçbir şey kaydedilmiyor', async (tur) => {
    if (tur === 'yakinda') await projeler(klasor('ortak'), 1)
    await ac(tur === 'okunamadi' ? yol('yok') : klasor('ortak', 'bos'))
    await soruldu({ yakinda: 'Projeleriniz', bos: 'proje bulunamadı', okunamadi: 'okunamadı' }[tur]!)
    fireEvent(document.querySelector('dialog')!, new Event('cancel', { cancelable: true }))
    expect(await baglanti).toEqual({ durum: 'yol girilmedi' })
    expect([yazilanlar(), ayar(program), ayar(yerel)]).toEqual([[], null, null])
  })

  it('Önceki sorunun geç gelen yanıtı ve listede olmayan yol kullanılmıyor', async () => {
    await projeler(klasor('ortak'), 1)
    await ac(klasor('ortak', 'bos'))
    await soruldu('Projeleriniz')
    const { no } = kutu.soru()!
    kutu.yanitla(no - 1, { tur: 'bos' })
    kutu.yanitla(no, { tur: 'kullan', yol: join(tmp, 'baska') })
    await bekle(20)
    expect(kutu.soru()?.no).toBe(no)
  })
})

describe('kayıtlı yolda proje yoksa açılışta arama (F4-39, madde 4 ve 5)', { timeout: 30_000 }, () => {
  const yanlis = async (): Promise<{ ortak: string; bos: string }> => {
    const ortak = await projeler(klasor('ortak'), 2)
    const bos = klasor('ortak', 'yanlis')
    for (const k of ['sistem', 'projeler', 'ozetler']) mkdirSync(join(bos, k))
    await klasorKimligiYaz(bos, yeniKlasorKimligi())
    kayitliYol(bos)
    return { ortak, bos }
  }

  it('Bitti: önceden yanlış kaydedilmiş yol açılışta yakalanıyor ve düzeliyor; boş klasörler silinmiyor', async () => {
    const { ortak, bos } = await yanlis()
    const once = readdirSync(bos, { recursive: true })
    await ac()
    await soruldu('Projeleriniz şu klasörde bulundu:')
    expect(dugmeler()).toEqual(['Bu klasörü kullan', 'Başka klasör seç', 'Bu klasörde kal', 'Kapat'])
    expect([yazilanlar(), ayar(program), ayar(yerel)]).toEqual([[], { agYolu: bos }, null])
    await bas('Bu klasörü kullan')
    await baglandi(ortak)
    expect([ayar(program), ayar(yerel), readdirSync(bos, { recursive: true })]).toEqual([{ agYolu: ortak }, { agYolu: ortak }, once])
    await ac()
    await baglandi(ortak)
  })

  it('"Bu klasörde kal": bir daha sorulmuyor (yeni sürümde de); başka yol seçilirse denetim yeniden çalışıyor', async () => {
    const { bos } = await yanlis()
    await ac()
    await soruldu('Projeleriniz')
    await bas('Bu klasörde kal')
    await baglandi(bos)
    await ac()
    await baglandi(bos)
    program = join(tmp, 'yeni_surum')
    mkdirSync(program)
    await ac()
    await baglandi(bos)
    // Önceki sürümün ayarında bilgi olmasa da bu bilgisayardaki geçerli
    kayitliYol(bos)
    await ac()
    await baglandi(bos)
    kayitliYol(klasor('ortak', 'ikinci'))
    await ac()
    await soruldu('Projeleriniz')
  })

  it('Program doğrudan yerel klasördeyse de (iki ayar tek dosya) kalma kararı ve düzeltme korunuyor', async () => {
    const { ortak, bos } = await yanlis()
    rmSync(program, { recursive: true })
    yerel = program = join(tmp, 'tek_klasor')
    mkdirSync(program)
    kayitliYol(bos)
    await ac()
    await soruldu('Projeleriniz')
    await bas('Bu klasörde kal')
    await baglandi(bos)
    await ac()
    await baglandi(bos)
    kayitliYol(bos)
    await ac()
    await soruldu('Projeleriniz')
    await bas('Bu klasörü kullan')
    await baglandi(ortak)
    expect(ayar(program)).toEqual({ agYolu: ortak })
  })

  it('Açılışta doğru klasör seçilince projeler listesi yenileniyor (bu bilgisayar o klasörü önceden biliyor)', async () => {
    const { ortak, bos } = await yanlis()
    const calistir = async (yolu: Promise<string>, ilkYol: string): Promise<{ sayi: () => number; liste: () => Promise<OzetSatiri[]>; yenile: () => Promise<void>; kapat: () => Promise<void> }> => {
      sonKayitlariUnut()
      let sayi = 0
      const kanallar = new Map<string, () => Promise<unknown>>()
      const k = kopruyuKur({ handle: (ad, f) => void kanallar.set(ad, f as never) }, yolu.then((agYolu) => ({ durum: 'hazır', agYolu, soruldu: true })), yerel, { ozetlerDegisti: () => void sayi++ }, undefined, Promise.resolve(ilkYol))
      const liste = kanallar.get(KOPRU_KANALLARI.ozetler)! as () => Promise<OzetSatiri[]>
      return { sayi: () => sayi, liste, yenile: async () => void (await (await k).okuyucu!.yenile()), kapat: () => kapanistaKaydet(k, yerel) }
    }
    const ilk = await calistir(Promise.resolve(ortak), ortak)
    await ilk.yenile()
    expect(await ilk.liste()).toHaveLength(2)
    await ilk.kapat()
    let sec = (_: string): void => undefined
    const ikinci = await calistir(new Promise((r) => (sec = r)), bos)
    expect(await ikinci.liste()).toEqual([])
    expect(ikinci.sayi()).toBe(0)
    sec(ortak)
    await olunca(() => expect(ikinci.sayi()).toBeGreaterThan(0))
    expect(await ikinci.liste()).toHaveLength(2)
    await ikinci.kapat()
  })

  it('Pencere kapatılırsa kayıtlı klasörle sürüyor, ayar değişmiyor; sonraki açılışta yeniden soruluyor', async () => {
    const { bos } = await yanlis()
    await ac()
    await soruldu('Projeleriniz')
    await bas('Kapat')
    await baglandi(bos)
    expect([ayar(program), ayar(yerel), yazilanlar()]).toEqual([{ agYolu: bos }, null, []])
    await ac()
    await soruldu('Projeleriniz')
  })

  it('"Başka klasör seç": seçilen klasör 2. maddedeki denetimden geçiyor', async () => {
    await yanlis()
    const bos = klasor('baska_yer', 'x', 'bos')
    await ac(bos)
    await soruldu('Projeleriniz')
    await bas('Başka klasör seç')
    await soruldu('Bu klasörde proje bulunamadı.')
    await bas('Boş klasör olarak kullan')
    await baglandi(bos)
  })

  it('Yakında proje yoksa ya da klasör o an okunamıyorsa sorulmuyor', async () => {
    const bos = klasor('tek', 'bos', 'ortak')
    klasor('tek', 'bos', 'ortak', 'projeler')
    kayitliYol(bos)
    await ac()
    await baglandi(bos)
    await yanlis()
    kayitliYol(yol('ortak', 'yanlis'))
    webdav.kur(tmp, { hata: (i, y) => (i === 'readdir' && y.endsWith('yanlis/projeler') ? 'EIO' : null) })
    await ac()
    await baglandi(yol('ortak', 'yanlis'))
  })

  it('Kayıtlı klasörde proje varken yakınına bakılmıyor', async () => {
    const ortak = await projeler(klasor('ust', 'ortak'), 1)
    await projeler(klasor('ust'), 1)
    kayitliYol(ortak)
    await ac()
    await baglandi(ortak)
    expect(webdav.islemler.filter((x) => x.islem === 'readdir').map((x) => x.yol).sort()).toEqual(['ag/ust/ortak', 'ag/ust/ortak/cop_kutusu', 'ag/ust/ortak/projeler'].filter((y) => existsSync(join(tmp, y))))
  })
})
