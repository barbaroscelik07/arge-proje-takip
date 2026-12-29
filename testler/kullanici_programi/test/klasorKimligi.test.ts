import { mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync, existsSync, cpSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
// Adı değiştirilirken hata verecek yollar: yol parçası → kaç kez
const tasinamaz = vi.hoisted(() => new Map<string, number>())
vi.mock('node:fs/promises', async (asil) => {
  const fs = (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil())
  const rename = async (kaynak: string, hedef: string): Promise<void> => {
    for (const [parca, kalan] of tasinamaz) {
      if (!kaynak.includes(parca) || kalan === 0) continue
      tasinamaz.set(parca, kalan - 1)
      throw Object.assign(new Error('EPERM'), { code: 'EPERM' })
    }
    return fs.rename(kaynak, hedef)
  }
  return { ...fs, rename, default: { ...fs, rename } }
})
import { BAKIM_BOLUMU, bekleyenleriListele, bilgiAlaniDegeri, bolumuOku, kayitYaz, klasorKimlikleri, VERI_SEMA_SURUMU } from '@arge/veri'
import { KOPRU_KANALLARI, type ArgeKopru, type BilgiSonucu, type ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import type { BaglantiDurumu } from '../../../kullanici_programi/src/main/baglantiAyari'
import { kapanistaKaydet, kopruyuKur, sayfaKapisi, type Kurulum } from '../../../kullanici_programi/src/main/kurulum'
import { sonKayitlariUnut, yeniProje } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { oturumdaYazilanlariUnut } from '../../../kullanici_programi/src/main/yazilanKayitlar'
import { etiketOku, klasoruEtkinlestir } from '../../../kullanici_programi/src/main/yerelBilgi'
import { webdav } from '../../veri/test/yardimci/webdav'

// F4-16: Ortak klasör değişince yerel bilgiler karışmaz (TASARIM.md "Ortak klasörün kimliği ve yerel bilgiler" 1–4;
// YOL_HARITASI.md F4-16 tablosu). Program köprüsünden, gerçek dosyalarla çalıştırılır. Adlar uydurmadır.
interface Acik {
  k: Kurulum
  arge: ArgeKopru
  degisti: number[] // klasör değişti bildirimleri
  kapat: () => Promise<void>
}
let tmp = ''
let acik: Acik[] = []
beforeEach(() => void (tmp = mkdtempSync(join(tmpdir(), 'arge-iki-'))))
afterEach(async () => {
  webdav.kapat()
  tasinamaz.clear()
  for (const a of acik) await a.kapat()
  acik = []
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})
const yerel = (...p: string[]): string => join(tmp, 'yerel', ...p)

// Program açılır. unut: önceki çalışmanın belleği yoktur (ikinci bilgisayar açılırken verilmez).
async function ac(ag: string, { ulasilir = true, kok = yerel(), unut = true } = {}): Promise<Acik> {
  if (unut) {
    sonKayitlariUnut()
    oturumdaYazilanlariUnut()
  }
  const m = new Map<string, (...a: unknown[]) => unknown>()
  const degisti: number[] = []
  const b: BaglantiDurumu = ulasilir ? { durum: 'hazır', agYolu: ag, soruldu: false } : { durum: 'ulaşılamıyor', agYolu: ag, soruldu: false, hata: 'ENETUNREACH' }
  const k = await kopruyuKur({ handle: (kanal, f) => void m.set(kanal, f as never) }, Promise.resolve(b), kok, { ozetlerDegisti: () => undefined, klasorDegisti: () => void degisti.push(1) })
  const arge = Object.fromEntries(Object.entries(KOPRU_KANALLARI).map(([ad, kanal]) => [ad, async (...a: unknown[]) => structuredClone(await m.get(kanal)!({}, ...structuredClone(a)))])) as unknown as ArgeKopru
  const a: Acik = { k, arge, degisti, kapat: async () => {
    acik = acik.filter((x) => x !== a)
    await kapanistaKaydet(Promise.resolve(k), kok, 3000)
  } }
  acik.push(a)
  return a
}
const klasor = async (ad: string, ...urunler: string[]): Promise<string> => {
  const ag = join(tmp, ad)
  mkdirSync(ag)
  for (const u of urunler) await yeniProje({ agYolu: ag, yerelKok: join(tmp, 'baska') }, u)
  return ag
}
const ikiKlasor = async (): Promise<[string, string]> => [await klasor('eski', 'Eski ürün'), await klasor('yeni', 'Yeni ürün')]
const agda = async (ag: string): Promise<{ urun: unknown; doz: unknown }> => {
  const v = (await bolumuOku(join(ag, 'projeler', 'P-0001'), 'genel')).esas!.kayit.veri
  return { urun: bilgiAlaniDegeri(v, 'genel', 'urun_adi'), doz: bilgiAlaniDegeri(v, 'genel', 'doz') }
}
const kart = async (a: Acik, ilk?: boolean): Promise<ProjeKartiVerisi> => (await a.arge.projeKarti('P-0001', ilk)) as ProjeKartiVerisi
const dozYaz = async (a: Acik, deger: string): Promise<BilgiSonucu> => a.arge.bilgiDegistir({ kimlik: 'P-0001', dosyalar: (await kart(a)).dosyalar, islem: { tur: 'deger', bolum: 'genel', alan: 'doz', deger } })
const kaydet = (a: Acik): Promise<unknown> => a.k.otomatik!.hemenKaydet('P-0001', 'genel')
const kopuk = (ag: string): void => webdav.kur(ag, { hata: () => 'ENETUNREACH' })
const bekleyenler = async (kok = yerel()): Promise<string[]> => (await bekleyenleriListele(join(kok, 'bekleyen'))).bekleyenler.map((b) => b.hedef)
const oncekiler = (): string[] => (existsSync(yerel('onceki_klasorler')) ? readdirSync(yerel('onceki_klasorler')).sort() : [])
const liste = async (a: Acik): Promise<unknown[]> => (await a.arge.ozetler()).map((s) => (s.ozet as { urun_adi: string } | null)?.urun_adi)
const bakim = (ag: string, acikMi: boolean, n: number): Promise<string> => kayitYaz(join(ag, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n, dayanak: n === 1 ? [] : ['bakim_r1_00000000.dat'], tarih: new Date().toISOString(), veri: { acik: acikMi }, degisenAlanlar: [] })
const olunca = (f: () => unknown): Promise<unknown> => vi.waitFor(f, { timeout: 15_000, interval: 30 })
// Eski klasörde ağ yokken yapılıp bekleyen bir değişiklik
async function bekleyenBirak(ag: string, deger = '99 mg'): Promise<void> {
  const a = await ac(ag)
  await kart(a)
  kopuk(ag)
  await dozYaz(a, deger)
  await a.kapat()
  webdav.kapat()
  expect(await bekleyenler()).toEqual(['projeler/P-0001'])
}
// 0.1.x'in bıraktığı yerel bilgiler: etiket yok
const eskiSurumdenKalsin = (): void => rmSync(yerel('klasor_kimligi.json'))

describe('ortak klasörün kimliği (F4-16; yol haritasındaki tablo)', { timeout: 60_000 }, () => {
  it('Bitti: bağlantı başka klasöre çevrildi, bekleyen kayıt var: yeni klasöre yazılmıyor ve silinmiyor', async () => {
    const [e, y] = await ikiKlasor()
    await bekleyenBirak(e)
    const b = await ac(y)
    await b.k.izleyici.denetle()
    await dozYaz(b, '5 mg')
    await kaydet(b)
    await b.kapat()
    expect([await agda(y), await agda(e)]).toEqual([{ urun: 'Yeni ürün', doz: '5 mg' }, { urun: 'Eski ürün', doz: null }])
    expect(await bekleyenler()).toEqual([])
    expect(await bekleyenler(yerel('onceki_klasorler', oncekiler()[0]))).toEqual(['projeler/P-0001'])
  })

  it("Bitti: iki klasörde de P-0001 var: eski klasörün projesi listede ve kartta hiç görünmüyor", async () => {
    const [e, y] = await ikiKlasor()
    const a = await ac(e)
    await a.k.okuyucu!.yenile()
    await kart(a)
    await a.kapat()
    const b = await ac(y)
    expect(await liste(b)).toEqual([])
    expect((await kart(b, true)).ust.urunAdi).toBe('Yeni ürün')
    await b.k.okuyucu!.yenile()
    expect(await liste(b)).toEqual(['Yeni ürün'])
  })

  it('Bitti: aynı klasörün başka yazılışı başka klasör sayılmıyor; bekleyen kayıtlar yazılıyor', async () => {
    const [e] = await ikiKlasor()
    await bekleyenBirak(e)
    const b = await ac(join(tmp, 'eski') + '/../eski/')
    await b.k.izleyici.denetle()
    expect((await agda(e)).doz).toBe('99 mg')
    expect([oncekiler(), await klasorKimlikleri(e)]).toEqual([[], [expect.any(String)]])
  })

  it('Bitti: klasöre ulaşılamıyor, hangi klasör olduğu bilinmiyor: yerel kopya açılmıyor, hiçbir kayıt yazılmıyor; ulaşılınca doğru klasör açılıyor', async () => {
    const [e, y] = await ikiKlasor()
    await bekleyenBirak(e)
    kopuk(y)
    const b = await ac(y, { ulasilir: false })
    await b.k.izleyici.denetle()
    expect([await liste(b), await b.arge.projeKarti('P-0001'), (await b.arge.programDurumu()).baglanti]).toEqual([[], { hata: 'BAGLANTI_YOK' }, 'ulaşılamıyor'])
    expect(await bekleyenler()).toEqual(['projeler/P-0001'])
    webdav.kapat()
    await b.k.izleyici.denetle()
    await b.k.okuyucu!.yenile()
    expect([await liste(b), (await b.arge.programDurumu()).baglanti, await agda(y)]).toEqual([['Yeni ürün'], 'hazır', { urun: 'Yeni ürün', doz: null }])
  })

  it('Bitti: önceki sürümden kalan yerel bilgiler, klasör değişmedi: bekleyen kayıt gönderiliyor, yerel kopya duruyor', async () => {
    const [e] = await ikiKlasor()
    await bekleyenBirak(e)
    eskiSurumdenKalsin()
    const b = await ac(e)
    expect((await kart(b, true)).ust.urunAdi).toBe('Eski ürün')
    await b.k.izleyici.denetle()
    expect([(await agda(e)).doz, oncekiler(), await bekleyenler()]).toEqual(['99 mg', [], []])
  })

  it('Önceki sürümden kalan bilgiler başka klasörün: yalnızca sistem kaydı ortak olsa da ayrılıyor, gönderilmiyor; eski klasöre dönülünce gönderiliyor', async () => {
    const [e, y] = await ikiKlasor()
    await bekleyenBirak(e)
    eskiSurumdenKalsin()
    mkdirSync(yerel('yerel_kopya', 'sistem'), { recursive: true })
    for (const x of [join(y, 'sistem'), yerel('yerel_kopya', 'sistem')]) writeFileSync(join(x, 'kisi_listesi_r1_aaaaaaaa.dat'), '{}')
    const b = await ac(y)
    await b.k.izleyici.denetle()
    expect([await agda(y), await bekleyenler(), oncekiler()]).toEqual([{ urun: 'Yeni ürün', doz: null }, [], [expect.stringMatching(/^bilinmeyen_/)]])
    await b.kapat()
    const c = await ac(e)
    await c.k.izleyici.denetle()
    expect((await agda(e)).doz).toBe('99 mg')
  })

  it('Önceki sürümden kalan bilgiler: ortak klasörün listesi okunamadan karar verilmiyor; o sürede program salt okunur', async () => {
    const [e] = await ikiKlasor()
    await bekleyenBirak(e)
    eskiSurumdenKalsin()
    webdav.kur(e, { hata: (islem, yol) => (islem === 'readdir' && yol === 'projeler' ? 'EIO' : null) })
    const b = await ac(e)
    expect([(await b.arge.programDurumu()).kimlikYok, await bekleyenler(), oncekiler()]).toEqual([true, ['projeler/P-0001'], []])
    webdav.kapat()
    await b.k.izleyici.denetle() // karar verilir
    await b.k.izleyici.denetle()
    expect([(await b.arge.programDurumu()).kimlikYok, (await agda(e)).doz, oncekiler()]).toEqual([undefined, '99 mg', []])
  })

  it('Bitti: iki bilgisayar aynı anda kimlik yazdı, öteki kayıt 3 sn geç göründü: ikisi de aynı kimliği kullanıyor, o arada yazılan ve bekleyen kayıtlar kaybolmuyor', async () => {
    const [e] = await ikiKlasor()
    webdav.kur(e, { gecListe: 3000 })
    const [a, b] = [await ac(e), await ac(e, { kok: join(tmp, 'yerel2'), unut: false })]
    expect(await klasorKimlikleri(e)).toEqual([])
    await dozYaz(a, '1 mg')
    await b.arge.bilgiDegistir({ kimlik: 'P-0001', dosyalar: (await kart(b)).dosyalar, islem: { tur: 'deger', bolum: 'genel', alan: 'farmasotik_form', deger: 'kapsül' } })
    await olunca(async () => expect(await klasorKimlikleri(e)).toHaveLength(2))
    for (const x of [a, b]) {
      await x.k.izleyici.denetle()
      await x.k.izleyici.denetle()
      expect(x.degisti).toEqual([]) // klasör değişti sayılmadı
    }
    const etiket = (kok: string): string[] => (JSON.parse(readFileSync(join(kok, 'klasor_kimligi.json'), 'utf8')) as { kimlikler: string[] }).kimlikler
    expect([etiket(yerel()), etiket(join(tmp, 'yerel2'))]).toEqual([await klasorKimlikleri(e), await klasorKimlikleri(e)])
    await olunca(async () => {
      const v = await bolumuOku(join(e, 'projeler', 'P-0001'), 'genel')
      expect([...v.kayitlar.values()].flatMap((k) => [bilgiAlaniDegeri(k.kayit.veri, 'genel', 'doz'), bilgiAlaniDegeri(k.kayit.veri, 'genel', 'farmasotik_form')])).toEqual(expect.arrayContaining(['1 mg', 'kapsül']))
    })
  })

  it('Bitti: eski klasöre yeniden bağlanıldı: ayrılmış kayıtlar o klasöre bir kez gönderiliyor', async () => {
    const [e, y] = await ikiKlasor()
    await bekleyenBirak(e)
    const b = await ac(y)
    await b.kapat()
    const c = await ac(e)
    expect((await kart(c, true)).ust.urunAdi).toBe('Eski ürün')
    await c.k.izleyici.denetle()
    await c.k.izleyici.denetle()
    expect([(await agda(e)).doz, await bekleyenler(), readdirSync(join(e, 'projeler', 'P-0001')).filter((a) => a.startsWith('genel')).length]).toEqual(['99 mg', [], 2])
    expect((await agda(y)).doz).toBeNull()
  })

  it('Eski klasöre ağ yokken dönüldü: yolundan tanınıyor, yerel kopyası açılıyor; ağ gelince bekleyen kayıt yazılıyor', async () => {
    const [e, y] = await ikiKlasor()
    await bekleyenBirak(e)
    await (await ac(y)).kapat()
    kopuk(e)
    const c = await ac(e, { ulasilir: false })
    expect((await kart(c)).ust.urunAdi).toBe('Eski ürün')
    webdav.kapat()
    await c.k.izleyici.denetle()
    expect((await agda(e)).doz).toBe('99 mg')
  })
})

describe('ortak klasör program çalışırken değişiyor (F4-16)', { timeout: 60_000 }, () => {
  const yerDegistir = (e: string, y: string): void => {
    renameSync(e, join(tmp, 'kenar'))
    renameSync(y, e)
  }

  // [taşınamayan, kaç kez, ilk denetimde geçildi mi]
  it.each([['yerel_kopya', 3, true], ['klasor_kimligi.json', 3, true], ['yerel_kopya', 15, false]])('Windows %s klasörünü ya da dosyasını o an kullanıyor (%i kez): kısa sürerse aynı denetimde, uzun sürerse sonrakinde yeni klasöre geçiliyor', async (ad, kez, hemen) => {
    const [e, y] = await ikiKlasor()
    const a = await ac(e)
    await kart(a)
    const simdi = Date.now()
    vi.spyOn(Date, 'now').mockImplementation(() => simdi + 120_000)
    yerDegistir(e, y)
    tasinamaz.set(join('yerel', ad), kez)
    await a.k.izleyici.denetle()
    expect(a.k.yedek !== null).toBe(hemen) // yerel bilgiler yeni klasörün olmadıkça salt okunurdur
    await a.k.izleyici.denetle()
    expect([a.k.yedek !== null, await liste(a).then(async () => (await kart(a)).ust.urunAdi), oncekiler().length]).toEqual([true, 'Yeni ürün', 1])
    await a.kapat()
    vi.restoreAllMocks()
  })

  it('Aynı yol başka klasörü göstermeye başladı: sonraki değişiklik ona yazılmıyor; denetimde yeni klasöre geçiliyor, ekran yenileniyor', async () => {
    const [e, y] = await ikiKlasor()
    const a = await ac(e)
    const eskiKart = await kart(a)
    await a.k.izleyici.denetle()
    // Kimliğin yazılmasından bu yana listede görünme süresi geçti
    const simdi = Date.now()
    vi.spyOn(Date, 'now').mockImplementation(() => simdi + 120_000)
    yerDegistir(e, y)
    await a.arge.bilgiDegistir({ kimlik: 'P-0001', dosyalar: eskiKart.dosyalar, islem: { tur: 'deger', bolum: 'genel', alan: 'doz', deger: '7 mg' } })
    await kaydet(a)
    expect([await agda(e), a.degisti]).toEqual([{ urun: 'Yeni ürün', doz: null }, []])
    await a.k.izleyici.denetle()
    expect(a.degisti).toEqual([1])
    await a.k.okuyucu!.yenile()
    expect([await liste(a), (await kart(a)).ust.urunAdi, await agda(e)]).toEqual([['Yeni ürün'], 'Yeni ürün', { urun: 'Yeni ürün', doz: null }])
    expect(await a.arge.kartiGeriAl({ kimlik: 'P-0001', dosyalar: (await kart(a)).dosyalar })).toMatchObject({ durum: expect.not.stringMatching('alındı') }) // geri alma bilgisi önceki klasörün
    await dozYaz(a, '8 mg')
    await kaydet(a)
    await a.kapat()
    vi.restoreAllMocks()
    expect(await agda(e)).toEqual({ urun: 'Yeni ürün', doz: '8 mg' })
    expect(await agda(join(tmp, 'kenar'))).toEqual({ urun: 'Eski ürün', doz: null })
    // Eski klasör yerine konunca ayrılan değişiklik ona gider
    renameSync(e, y)
    renameSync(join(tmp, 'kenar'), e)
    const b = await ac(e)
    await b.k.izleyici.denetle()
    await b.k.izleyici.denetle()
    expect([await agda(e), await agda(y)]).toEqual([{ urun: 'Eski ürün', doz: '7 mg' }, { urun: 'Yeni ürün', doz: '8 mg' }])
  })

  it('Ağ yokken yerel kopyayla açılıp değişiklik yapıldı, ağ gelince yolun başka klasörü gösterdiği görüldü: gönderilmiyor, ayrılıyor', async () => {
    const [e, y] = await ikiKlasor()
    const a = await ac(e)
    await kart(a)
    await a.kapat()
    yerDegistir(e, y)
    const etiket = JSON.parse(readFileSync(yerel('klasor_kimligi.json'), 'utf8')) as object
    writeFileSync(yerel('klasor_kimligi.json'), JSON.stringify({ ...etiket, yazildi: 1 })) // kimlik çok önce yazılmıştı
    kopuk(e)
    const b = await ac(e, { ulasilir: false })
    expect((await kart(b)).ust.urunAdi).toBe('Eski ürün')
    await dozYaz(b, '3 mg')
    webdav.kapat()
    await b.k.izleyici.denetle()
    expect([b.degisti, await agda(e), await bekleyenler(), await bekleyenler(yerel('onceki_klasorler', oncekiler()[0]))]).toEqual([[1], { urun: 'Yeni ürün', doz: null }, [], ['projeler/P-0001']])
  })

  it('Geçiş sürerken program kapatıldı: önceki klasörün değişikliği ayrılmış, yeni klasöre yazılmamış', async () => {
    const [e, y] = await ikiKlasor()
    const a = await ac(e)
    const k = await kart(a)
    const simdi = Date.now()
    vi.spyOn(Date, 'now').mockImplementation(() => simdi + 120_000)
    yerDegistir(e, y)
    await a.arge.bilgiDegistir({ kimlik: 'P-0001', dosyalar: k.dosyalar, islem: { tur: 'deger', bolum: 'genel', alan: 'doz', deger: '7 mg' } })
    const denetim = a.k.izleyici.denetle()
    await a.kapat()
    await denetim
    vi.restoreAllMocks()
    const hepsi = [...(await bekleyenler()), ...(await Promise.all(oncekiler().map((o) => bekleyenler(yerel('onceki_klasorler', o))))).flat()]
    expect([await agda(e), hepsi]).toEqual([{ urun: 'Yeni ürün', doz: null }, ['projeler/P-0001']])
    const etiket = JSON.parse(readFileSync(yerel('klasor_kimligi.json'), 'utf8')) as { kimlikler: string[] }
    if ((await bekleyenler()).length > 0) expect(await klasorKimlikleri(e)).not.toEqual(etiket.kimlikler) // hâlâ kök klasördeyse etiketi önceki klasörünkidir
  })

  it('Eski sayfanın istekleri yanıtsız kalıyor, yenisininkiler işleniyor', async () => {
    const kapi = sayfaKapisi()
    const kanallar = new Map<string, (...a: unknown[]) => unknown>()
    kapi.ipc({ handle: (kanal, f) => void kanallar.set(kanal, f as never) }).handle('x', (_o, a) => `yanıt ${a}`)
    const eski = kapi.sayfa()
    expect(await kanallar.get('x')!({}, eski, 1)).toBe('yanıt 1')
    kapi.ilerlet()
    expect(await Promise.race([kanallar.get('x')!({}, eski, 2), new Promise((r) => setTimeout(() => r('yanıt yok'), 20))])).toBe('yanıt yok')
    expect(await kanallar.get('x')!({}, kapi.sayfa(), 3)).toBe('yanıt 3')
    // F3-51: yarım yazının istekleri klasöre bağlı değildir
    kapi.ipc({ handle: (kanal, f) => void kanallar.set(kanal, f as never) }).handle(KOPRU_KANALLARI.yaziVerildi, (_o, no) => `verildi ${no}`)
    expect(await kanallar.get(KOPRU_KANALLARI.yaziVerildi)!({}, eski, 4)).toBe('verildi 4')
  })
})

describe('kimlik yazılamıyor, disk ve yarım kalma (F4-16)', { timeout: 60_000 }, () => {
  it('Bakım açıkken kimlik yazılmıyor: program salt okunur, bekleyenler bekliyor; bakım bitince kimlik yazılıyor ve gönderiliyor', async () => {
    const [e] = await ikiKlasor()
    await bekleyenBirak(e)
    eskiSurumdenKalsin()
    for (const ad of await klasorKimlikleri(e)) rmSync(join(e, 'sistem', ad))
    await bakim(e, true, 1)
    const b = await ac(e)
    await b.k.izleyici.denetle()
    expect(await b.arge.programDurumu()).toMatchObject({ kimlikYok: true, bakim: 'açık' })
    expect([(await kart(b)).ust.urunAdi, await klasorKimlikleri(e), await bekleyenler()]).toEqual(['Eski ürün', [], ['projeler/P-0001']])
    await bakim(e, false, 2)
    await b.k.izleyici.denetle()
    await b.k.izleyici.denetle()
    expect((await b.arge.programDurumu()).kimlikYok).toBeUndefined()
    expect([(await klasorKimlikleri(e)).length, (await agda(e)).doz, b.degisti]).toEqual([1, '99 mg', []])
  })

  it('Kimlik yazılamazken açılan projelerin geçici kopyası, sonra kimliği yazılamayan başka bir klasörde görünmüyor', async () => {
    const [e, y] = await ikiKlasor()
    for (const [ag, ad] of [[e, 'Eski ürün'], [y, 'Yeni ürün']]) {
      await bakim(ag, true, 1)
      const a = await ac(ag)
      expect(await liste(a)).toEqual([])
      expect((await kart(a, true)).ust.urunAdi).toBe(ad)
      await a.k.okuyucu!.yenile()
      expect(await liste(a)).toEqual([ad])
      await a.kapat()
    }
  })

  it('Kimlik yazma hatası: salt okunur; yazılabilince düzeliyor. (1) Yanıtı gelmeyen yazma ikinci kimlik oluşturmuyor', async () => {
    const e = await klasor('eski', 'Eski ürün')
    webdav.kur(e, { sonHata: (islem, yol) => (islem === 'writeFile' && yol.includes('klasor_kimligi') ? 'EIO' : null) })
    const a = await ac(e)
    expect((await a.arge.programDurumu()).kimlikYok).toBe(true)
    expect(await a.k.otomatik!.hemenKaydet('P-0001', 'genel')).toBeUndefined()
    webdav.kapat()
    await a.k.izleyici.denetle()
    expect([(await a.arge.programDurumu()).kimlikYok, (await klasorKimlikleri(e)).length]).toEqual([undefined, 1])
  })

  it('(1) Yanıtı gelmeyen kimlik yazması listede de görünmüyor: yeniden denemede aynı ad kullanılıyor, ikinci kimlik oluşmuyor', async () => {
    const e = await klasor('eski', 'Eski ürün')
    let bozuk = true
    webdav.kur(e, { gecListe: true, sonHata: (islem, yol) => (bozuk && islem === 'writeFile' && yol.includes('klasor_kimligi') ? 'EIO' : null) })
    const a = await ac(e)
    bozuk = false
    await a.k.izleyici.denetle()
    expect((await a.arge.programDurumu()).kimlikYok).toBeUndefined()
    webdav.gorunsun()
    expect(await klasorKimlikleri(e)).toHaveLength(1)
  })

  it('Az önce yazılan kimlik listede henüz görünmüyorken yapılan değişiklik ağa yazılıyor', async () => {
    const e = await klasor('eski', 'Eski ürün')
    webdav.kur(e, { gecListe: true })
    const a = await ac(e)
    await dozYaz(a, '4 mg')
    await kaydet(a)
    expect([await klasorKimlikleri(e), await bekleyenler()]).toEqual([[], []])
    webdav.gorunsun()
    expect((await agda(e)).doz).toBe('4 mg')
  })

  it('Önceki sürümden yalnızca bekleyen kayıt kalmışsa klasör, dayandığı kayıttan tanınıyor', async () => {
    const [e] = await ikiKlasor()
    await bekleyenBirak(e)
    eskiSurumdenKalsin()
    rmSync(yerel('yerel_kopya'), { recursive: true })
    const b = await ac(e)
    await b.k.izleyici.denetle()
    expect([(await agda(e)).doz, oncekiler()]).toEqual(['99 mg', []])
  })

  it('Yol yalnızca son gösterdiği klasörün etiketinde kalıyor; etiket yazılamazsa öteki klasöre geçilmiyor', async () => {
    const [e] = await ikiKlasor()
    await bekleyenBirak(e)
    const X = ['klasor_kimligi_r1_0000000a.dat']
    webdav.kur(yerel(), { hata: (islem, yol) => (islem === 'writeFile' && yol.startsWith('klasor_kimligi.json') ? 'ENOSPC' : null) })
    await expect(klasoruEtkinlestir(yerel(), e, X)).rejects.toThrow()
    webdav.kapat()
    expect((await etiketOku(yerel()))!.kimlikler).not.toEqual(X)
    await klasoruEtkinlestir(yerel(), e, X)
    expect([(await etiketOku(yerel()))!.yollar, (await etiketOku(yerel('onceki_klasorler', oncekiler()[0])))!.yollar]).toEqual([[e.toLowerCase()], []])
    expect([await bekleyenler(), await bekleyenler(yerel('onceki_klasorler', oncekiler()[0]))]).toEqual([[], ['projeler/P-0001']])
  })

  it('Kimlik yazılıp hemen kapatıldı, liste henüz göstermiyor: yeniden açılınca ikinci kimlik yazılmıyor', async () => {
    const e = await klasor('eski', 'Eski ürün')
    webdav.kur(e, { gecListe: true })
    await (await ac(e)).kapat()
    const b = await ac(e)
    await b.k.izleyici.denetle()
    webdav.gorunsun()
    await b.k.izleyici.denetle()
    expect([(await klasorKimlikleri(e)).length, b.degisti]).toEqual([1, []])
  })

  it('(4) Yerel diske yazılamadığı için bellekte bekleyen kayıt yeni klasöre gönderilmiyor; disk düzelince ayrılıyor', async () => {
    const [e, y] = await ikiKlasor()
    const a = await ac(e)
    const k = await kart(a)
    const simdi = Date.now()
    vi.spyOn(Date, 'now').mockImplementation(() => simdi + 120_000)
    rmSync(yerel('bekleyen'), { recursive: true, force: true })
    writeFileSync(yerel('bekleyen'), '') // bekleyen\ yazılamıyor
    yerDegistir2(e, y)
    await a.arge.bilgiDegistir({ kimlik: 'P-0001', dosyalar: k.dosyalar, islem: { tur: 'deger', bolum: 'genel', alan: 'doz', deger: '7 mg' } })
    await a.k.izleyici.denetle()
    await a.k.izleyici.denetle()
    expect([await agda(e), (await a.arge.programDurumu()).kimlikYok]).toEqual([{ urun: 'Yeni ürün', doz: null }, true])
    rmSync(yerel('bekleyen'))
    await a.k.izleyici.denetle()
    expect([(await a.arge.programDurumu()).kimlikYok, await bekleyenler(), await bekleyenler(yerel('onceki_klasorler', oncekiler()[0]))]).toEqual([undefined, [], ['projeler/P-0001']])
    vi.restoreAllMocks()
  })
  const yerDegistir2 = (e: string, y: string): void => {
    renameSync(e, join(tmp, 'kenar'))
    renameSync(y, e)
  }

  it('Bilgiler ayrılırken program kesildi: sonraki açılışta ayırma sürüyor; bekleyen kayıt yine kendi klasörüne gidiyor', async () => {
    const [e, y] = await ikiKlasor()
    await bekleyenBirak(e)
    const kimlik = (JSON.parse(readFileSync(yerel('klasor_kimligi.json'), 'utf8')) as { kimlikler: string[] }).kimlikler[0]
    // Yalnızca bekleyen\ taşınmıştı
    const kenar = yerel('onceki_klasorler', kimlik.replace('.dat', ''))
    mkdirSync(kenar, { recursive: true })
    cpSync(yerel('klasor_kimligi.json'), join(kenar, 'klasor_kimligi.json'))
    renameSync(yerel('bekleyen'), join(kenar, 'bekleyen'))
    const b = await ac(y)
    expect(await liste(b)).toEqual([])
    await b.k.izleyici.denetle()
    expect([await agda(y), await bekleyenler(kenar)]).toEqual([{ urun: 'Yeni ürün', doz: null }, ['projeler/P-0001']])
    await b.kapat()
    const c = await ac(e)
    await c.k.izleyici.denetle()
    await c.k.izleyici.denetle()
    expect((await agda(e)).doz).toBe('99 mg')
  })

  it('Etiket dosyası bozuksa bilgiler önceki sürümden kalmış gibi klasöre bakılarak tanınıyor', async () => {
    const [e] = await ikiKlasor()
    await bekleyenBirak(e)
    writeFileSync(yerel('klasor_kimligi.json'), '{"kimlik')
    const b = await ac(e)
    await b.k.izleyici.denetle()
    expect([(await agda(e)).doz, oncekiler()]).toEqual(['99 mg', []])
  })
})
