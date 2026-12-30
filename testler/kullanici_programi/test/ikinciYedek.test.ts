import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, truncateSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { BAKIM_BOLUMU, DokumanYedegi, ikinciYerKlasoru, kayitYaz, klasorKimligiYaz, sonDokumanYedegi, VERI_SEMA_SURUMU, yedekleriListele, type OtomatikTemizlikSonucu } from '@arge/veri'
import { dokumanHazirla, dokumanVazgec, type DokumanAyari } from '../../../kullanici_programi/src/main/dokumanlar'
import { DOKUMAN_SIRASI_DOSYASI } from '../../../kullanici_programi/src/main/dokumanSirasi'
import { GunlukYedek } from '../../../kullanici_programi/src/main/gunlukYedek'
import { IkinciYedek } from '../../../kullanici_programi/src/main/ikinciYedek'
import { kapanistaKaydet } from '../../../kullanici_programi/src/main/kurulum'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import type { DokumanHazirlamaSonucu } from '../../../kullanici_programi/src/kopru'
import { webdav } from '../../veri/test/yardimci/webdav'

// F5-37, F5-38: İkinci yedek yerine ne zaman ve hangi programın yazdığı; doküman eklenince kopyalama, sırası ve uyarı (TASARIM.md "İkinci
// yedek yeri" 3–5, 7, 9, 10). Dosya düzeyi: testler/veri/test/dokumanYedegi.test.ts. Ekran: yedekYeri.test.tsx. Dosyalar uydurmadır.
const KIMLIK = 'klasor_kimligi_r1_0000000a.dat'
const P = 'P-0001'
let tmp = ''
let ag = ''
let yer = ''
let simdi = new Date()
beforeEach(async () => {
  sonKayitlariUnut()
  tmp = mkdtempSync(join(tmpdir(), 'arge-ikinci-'))
  ag = join(tmp, 'ag')
  yer = join(tmp, 'yedek')
  for (const k of [ag, yer, join(tmp, 'yedek2')]) mkdirSync(k)
  simdi = new Date(2026, 11, 28, 9)
  await yeniProje(ortam('kurucu'), 'Ürün X')
  await klasorKimligiYaz(ag, KIMLIK, simdi)
})
const acik: { o: VeriOrtami; ikinci: IkinciYedek }[] = []
afterEach(async () => {
  webdav.kapat()
  for (const { o, ikinci } of acik.splice(0)) await kapat(o).then(() => ikinci.bak(false))
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})
const ortam = (ad: string): VeriOrtami => ({ agYolu: ag, yerelKok: join(tmp, ad), simdi: () => simdi })
const kapat = (o: VeriOrtami, sure = 5000): Promise<void> => kapanistaKaydet(Promise.resolve({ okuyucu: null, izleyici: new ProgramDurumuIzleyici(o, 'hazır'), otomatik: null, ortam: o }), o.yerelKok, sure)

// Bir bilgisayardaki program: günlük yedek, ikinci yer ve doküman ekleme.
function program(ad = 'A', kimlikler: () => readonly string[] = () => [KIMLIK]) {
  const o = ortam(ad)
  const uyarilar: (number | null)[] = []
  const temizlikler: OtomatikTemizlikSonucu[] = []
  const ikinci = new IkinciYedek(o, { kimlikler, degisti: (u) => u !== undefined && uyarilar.push(u) })
  const y = new GunlukYedek(o, { uyari: () => undefined, bekleme: () => 0, temizlendi: (s) => temizlikler.push(s), ikinci: (alindi) => void (son = ikinci.bak(alindi)) })
  let son: Promise<void> = Promise.resolve()
  acik.push({ o, ikinci })
  return {
    o,
    ikinci,
    uyarilar,
    temizlikler,
    bak: async (): Promise<void> => (await y.bak(), son), // saatte bir yapılan
    bitti: (): Promise<void> => ikinci['sira'],
    sec: (yol = yer) => ikinci.sec({ yoluSor: async () => yol, agKlasoru: async (x) => x }),
    ekle: (kaynak: string, ayar: DokumanAyari = {}, kimlik = P): Promise<DokumanHazirlamaSonucu> => dokumanHazirla(o, { kimlik, kaynak, saklama: 'kopya' }, { kopyalandi: (d) => ikinci.dokumanEklendi(d), ...ayar })
  }
}
const kapandi = async (p: ReturnType<typeof program>): Promise<void> => {
  await kapat(p.o)
  await p.bitti()
  sonKayitlariUnut()
}
function dosya(ad: string, icerik = `içerik ${ad}`): string {
  const yol = join(tmp, 'belgeler', ad)
  mkdirSync(join(tmp, 'belgeler'), { recursive: true })
  writeFileSync(yol, icerik)
  return yol
}
const HAZIR = expect.objectContaining({ durum: 'hazır' })
const projede = (): string[] => readdirSync(join(ag, 'projeler', P, 'dokumanlar')).sort()
const altinda = (ne: string, kok = yer): string => join(kok, 'ARGE_Takip_Yedek', KIMLIK.replace('.dat', ''), ne)
const kopyada = (kok = yer): Record<string, string> => {
  const k = join(altinda('dokumanlar', kok), P)
  return existsSync(k) ? Object.fromEntries(readdirSync(k).sort().map((ad) => [ad, readFileSync(join(k, ad), 'utf8')])) : {}
}
const listede = async (): Promise<string[]> => [...(await new DokumanYedegi(ag, await ikinciYerKlasoru(ag, yer), { simdi: () => simdi, devam: () => true }).kopyalar(P)).keys()].sort()
const gunluk = async (kok = yer): Promise<unknown[]> => (existsSync(altinda('gunluk', kok)) ? (await yedekleriListele(altinda('', kok), 'gunluk')).map((y) => [y.gun, y.gecerli]) : [])
const dokumanGunu = async (kok = yer): Promise<string | undefined> => (await sonDokumanYedegi(ag, kok))?.gun
const sirada = (ad = 'A'): string[] => (existsSync(join(tmp, ad, DOKUMAN_SIRASI_DOSYASI)) ? (JSON.parse(readFileSync(join(tmp, ad, DOKUMAN_SIRASI_DOSYASI), 'utf8')) as { ad: string }[]).map((d) => d.ad) : [])
const ikinciYerYok = (): void => webdav.kur(tmp, { hata: (i, yol) => (yol.startsWith('yedek/') && i !== 'readdir' && i !== 'stat' ? 'EACCES' : null) })

describe('doküman eklenince ikinci kopya (F5-38)', { timeout: 60_000 }, () => {
  it('Bitti: kopya aynı kaynak dosyadan, arkada yazılıyor; ekleme onu beklemiyor. Yer seçilmemişse hiçbir şey yapılmıyor', async () => {
    const p = program()
    expect(await p.ekle(dosya('Önce.docx'))).toEqual(HAZIR)
    await p.bitti()
    expect([sirada(), readdirSync(yer)]).toEqual([[], []])
    expect(await p.sec()).toBe('seçildi')
    await p.bitti()
    webdav.kur(tmp, { hata: () => null })
    let birak = (): void => undefined
    const bekle = new Promise<void>((r) => (birak = r))
    const asil = DokumanYedegi.prototype.kopyala
    vi.spyOn(DokumanYedegi.prototype, 'kopyala').mockImplementation(async function (this: DokumanYedegi, ...a) {
      await bekle
      return asil.apply(this, a)
    })
    expect(await p.ekle(dosya('Rapor.docx'))).toEqual(HAZIR)
    expect([kopyada()['Rapor.docx'], sirada()]).toEqual([undefined, ['Rapor.docx']])
    birak()
    await p.bitti()
    vi.restoreAllMocks()
    expect([kopyada()['Rapor.docx'], await listede(), sirada()]).toEqual(['içerik Rapor.docx', ['Rapor.docx', 'Önce.docx'], []])
    expect(webdav.islemler.filter((i) => i.islem === 'open' && i.yol === `ag/projeler/${P}/dokumanlar/Rapor.docx`)).toHaveLength(1) // projedeki kopya yalnızca yazıldı, okunmadı
  })

  it('Bitti: ikinci yere yazılamadı: doküman ekleme bozulmuyor; program açıkken ve sonraki açılışta yeniden deneniyor', async () => {
    const p = program()
    await p.sec()
    await p.bitti()
    ikinciYerYok()
    expect(await p.ekle(dosya('Bir.docx'))).toEqual(HAZIR)
    expect(await p.ekle(dosya('İki.docx'))).toEqual(HAZIR)
    await p.bak()
    expect([projede(), sirada(), kopyada()]).toEqual([['Bir.docx', 'İki.docx'], ['Bir.docx', 'İki.docx'], {}])
    await kapandi(p)
    const yeni = program()
    await yeni.bak()
    expect(sirada()).toEqual(['Bir.docx', 'İki.docx'])
    webdav.kapat()
    await yeni.bak()
    expect([Object.keys(kopyada()), sirada()]).toEqual([['Bir.docx', 'İki.docx'], []])
  })

  it('Kaynak dosya bu arada değiştiyse ondan kopyalanmıyor; projedeki dosya günlük karşılaştırmayla kopyalanıyor. Kaynak silindiyse de öyle', async () => {
    const p = program()
    await p.sec()
    await p.bitti()
    ikinciYerYok()
    for (const ad of ['Değişen.docx', 'Silinen.docx']) await p.ekle(dosya(ad))
    await p.bitti()
    webdav.kapat()
    dosya('Değişen.docx', 'kaynağın yeni hali')
    rmSync(join(tmp, 'belgeler', 'Silinen.docx'))
    await p.ekle(dosya('Üçüncü.docx')) // sıra işleniyor
    await p.bitti()
    expect([kopyada(), sirada()]).toEqual([{ 'Üçüncü.docx': 'içerik Üçüncü.docx' }, ['Silinen.docx']])
    simdi = new Date(2026, 11, 29, 9)
    await p.bak()
    expect(kopyada()).toMatchObject({ 'Değişen.docx': 'içerik Değişen.docx', 'Silinen.docx': 'içerik Silinen.docx' })
    await p.bak()
    expect(sirada()).toEqual([])
  })

  it('Projedeki dosya bu arada değiştirildiyse kaynaktan kopyalanmıyor (değişiklik gözden kaçmasın)', async () => {
    const p = program()
    await p.sec()
    await p.bitti()
    ikinciYerYok()
    await p.ekle(dosya('Rapor.docx', 'aaa'))
    await p.bitti()
    webdav.kapat()
    await new Promise((r) => setTimeout(r, 2100)) // tarih farkı 2 saniyeden az olmasın
    writeFileSync(join(ag, 'projeler', P, 'dokumanlar', 'Rapor.docx'), 'bbb')
    simdi = new Date(2026, 11, 29, 9)
    await p.bak()
    expect([kopyada(), sirada()]).toEqual([{ 'Rapor.docx': 'bbb' }, []])
  })

  it('"Vazgeç": projedeki dosya siliniyor, ikinci yere kopyalanmıyor, sıradan çıkıyor', async () => {
    const p = program()
    await p.sec()
    await p.bitti()
    const s = await p.ekle(dosya('Rapor.docx'), {
      kopyalandi: async (d) => {
        ikinciYerYok()
        await p.ikinci.dokumanEklendi(d)
        dokumanVazgec(p.o)
      }
    })
    await p.bitti()
    webdav.kapat()
    await p.bak()
    expect([s, projede(), kopyada(), sirada()]).toEqual([{ durum: 'vazgeçildi' }, [], {}, []])
  })

  it('Bitti: 50 MB\'tan büyük doküman kaynaktan kopyalanıyor, ağdan okunmuyor; ilk denemede yazılamasa da', async () => {
    const p = program()
    await p.sec()
    await p.bitti()
    const kaynak = dosya('Video.mp4')
    truncateSync(kaynak, 50_000_001)
    let yazilamaz = true
    webdav.kur(tmp, { hata: (i, yol) => ((i === 'open' && yol.startsWith('ag/') && projede().includes('Video.mp4')) || (yazilamaz && i === 'open' && yol.startsWith('yedek/')) ? 'EFBIG' : null) })
    expect(await p.ekle(kaynak)).toEqual(HAZIR)
    await p.bitti()
    expect(sirada()).toEqual(['Video.mp4'])
    yazilamaz = false
    simdi = new Date(2026, 11, 29, 9)
    await p.bak()
    expect([await listede(), sirada(), (await sonDokumanYedegi(ag, yer))?.alinamayanlar]).toEqual([['Video.mp4'], [], []])
  })

  it('Yerel diske yazılamıyorsa da ekleme bozulmuyor ve kopya yazılıyor', async () => {
    const p = program()
    await p.sec()
    await p.bitti()
    webdav.kur(join(tmp, 'A'), { hata: (i) => (i === 'writeFile' || i === 'mkdir' ? 'ENOSPC' : null) })
    expect(await p.ekle(dosya('Rapor.docx'))).toEqual(HAZIR)
    await p.bitti()
    expect([kopyada(), sirada()]).toEqual([{ 'Rapor.docx': 'içerik Rapor.docx' }, []])
  })

  it('Program başka bir ortak klasöre geçince önceki klasörün sırası o klasöre yazılmıyor, dönünce sürüyor', async () => {
    const p = program()
    await p.sec()
    await p.bitti()
    ikinciYerYok()
    await p.ekle(dosya('Rapor.docx'))
    await p.bitti()
    webdav.kapat()
    await kapandi(p)
    const baska = program('A', () => ['klasor_kimligi_r1_0000000b.dat'])
    await baska.bak()
    expect(sirada()).toEqual(['Rapor.docx'])
    await kapandi(baska)
    const geri = program()
    await geri.bak()
    expect([sirada(), kopyada()]).toEqual([[], { 'Rapor.docx': 'içerik Rapor.docx' }])
  })

  it('Kopyalanırken program kapanıyor: kapanış beklemiyor, yarım dosya listeye geçmiyor; sonraki açılışta kopyalanıyor', async () => {
    const p = program()
    await p.sec()
    await p.bitti()
    webdav.kur(tmp, { hata: () => null })
    let basladi = (): void => undefined
    const kopyalaniyor = new Promise<void>((r) => (basladi = r))
    webdav.ayar.hata = (i, yol) => (i === 'open' && yol.startsWith('yedek/') && basladi(), null)
    await p.ekle(dosya('Rapor.docx', 'x'.repeat(40 * 1024 * 1024)))
    await kopyalaniyor
    const t = performance.now()
    await kapandi(p)
    expect(performance.now() - t).toBeLessThan(1000)
    webdav.kapat()
    expect([await listede(), sirada()]).toEqual([[], ['Rapor.docx']])
    await program().bak()
    expect([await listede(), sirada()]).toEqual([['Rapor.docx'], []])
  })

  it('Bakım açıkken kopyalanmıyor, sırada bekliyor; bakım bitince kopyalanıyor', async () => {
    const p = program()
    await p.sec()
    await p.bitti()
    const bakim = (acik: boolean, n: number, dayanak: string[] = []): Promise<string> => kayitYaz(join(ag, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n, dayanak, tarih: simdi.toISOString(), veri: { acik }, degisenAlanlar: [] })
    let kayit = ''
    await p.ekle(dosya('Rapor.docx'), { kopyalandi: async (d) => ((kayit = await bakim(true, 1)), p.ikinci.dokumanEklendi(d)) })
    await p.bak()
    expect([kopyada(), sirada(), await gunluk()]).toEqual([{}, ['Rapor.docx'], []])
    await bakim(false, 2, [kayit])
    await p.bak()
    expect([Object.keys(kopyada()), sirada(), await gunluk()]).toEqual([['Rapor.docx'], [], [['2026-12-28', true]]])
  })
})

describe('günde bir kez (F5-37, F5-38)', { timeout: 60_000 }, () => {
  const saat = (s: number, dakika = 0): Date => (simdi = new Date(2026, 11, 29, s, dakika))
  async function hazirla(): Promise<{ a: ReturnType<typeof program>; b: ReturnType<typeof program> }> {
    const a = program('A')
    await a.sec()
    await a.bitti()
    for (const ad of ['Bir.docx', 'İki.docx']) writeFileSync(join(ag, 'projeler', P, 'dokumanlar', ad), ad)
    return { a, b: program('B') }
  }

  it('Bitti: günlük yedeği alan program zip\'i ve dokümanları kopyalıyor; öteki programlar aynı gün yeniden kopyalamıyor', async () => {
    const { a, b } = await hazirla()
    saat(9)
    await a.bak()
    expect([await gunluk(), Object.keys(kopyada()), await dokumanGunu()]).toEqual([[['2026-12-29', true]], ['Bir.docx', 'İki.docx'], '2026-12-29'])
    webdav.kur(tmp)
    saat(15)
    await b.bak()
    await a.bak()
    expect(webdav.islemler.filter((i) => ['open', 'writeFile', 'unlink'].includes(i.islem))).toEqual([])
  })

  it('Bitti: yedeği alan bilgisayarın ikinci yere yetkisi yok: atlıyor, temizlik yine yapılıyor; başka bir bilgisayar bir saat sonra tamamlıyor', async () => {
    const { a, b } = await hazirla()
    ikinciYerYok()
    saat(9)
    await a.bak()
    expect([a.temizlikler.length, await dokumanGunu(), kopyada()]).toEqual([1, '2026-12-28', {}])
    webdav.kapat()
    saat(9, 40)
    await b.bak()
    expect([await dokumanGunu(), await gunluk()]).toEqual(['2026-12-28', []]) // yedeği alan program sürüyor olabilir
    saat(10, 40)
    await b.bak()
    expect([await dokumanGunu(), await gunluk(), Object.keys(kopyada())]).toEqual(['2026-12-29', [['2026-12-29', true]], ['Bir.docx', 'İki.docx']])
  })

  it('Başka bir program kopyalamayı sürdürürken (son bir saatte listeye yazılmış) üstlenilmiyor; yarıda kaldıysa üstleniliyor', async () => {
    const { a, b } = await hazirla()
    saat(9)
    // A, birinci dokümandan sonra kapanıyor.
    const asil = DokumanYedegi.prototype.kopyala
    vi.spyOn(DokumanYedegi.prototype, 'kopyala').mockImplementation(async function (this: DokumanYedegi, ...x) {
      saat(10, 30) // ilk kopya uzun sürdü
      await asil.apply(this, x)
      await kapat(a.o)
    })
    await a.bak()
    vi.restoreAllMocks()
    expect([Object.keys(kopyada()), await dokumanGunu()]).toEqual([['Bir.docx'], '2026-12-28'])
    saat(11, 15)
    await b.bak()
    expect(await dokumanGunu()).toBe('2026-12-28')
    saat(12, 15)
    await b.bak()
    expect([await dokumanGunu(), Object.keys(kopyada())]).toEqual(['2026-12-29', ['Bir.docx', 'İki.docx']])
  })

  it('İkinci yer hiç yanıt vermiyorken ortak klasördeki günlük yedek ve temizlik sonraki gün de sürüyor', async () => {
    const { a } = await hazirla()
    vi.spyOn(DokumanYedegi.prototype, 'tamamla').mockReturnValue(new Promise(() => undefined))
    saat(9)
    const y = new GunlukYedek(a.o, { uyari: () => undefined, bekleme: () => 0, temizlendi: (s) => a.temizlikler.push(s), ikinci: (alindi) => void a.ikinci.bak(alindi) })
    await y.bak()
    simdi = new Date(2026, 11, 30, 9)
    await y.bak()
    vi.restoreAllMocks()
    expect([a.temizlikler.length, (await yedekleriListele(ag)).map((x) => x.gun)]).toEqual([2, ['2026-12-30', '2026-12-29']])
    a.ikinci['sira'] = Promise.resolve()
  })

  it('Sürerken, sırası gelmemiş bir projeye eklenen doküman da kaynağından kopyalanıyor, ağdan okunmuyor', async () => {
    const { a } = await hazirla()
    await yeniProje(ortam('kurucu'), 'Ürün Y')
    webdav.kur(tmp)
    saat(9)
    const asil = DokumanYedegi.prototype.kopyala
    let eklendi: Promise<unknown> | null = null
    vi.spyOn(DokumanYedegi.prototype, 'kopyala').mockImplementation(async function (this: DokumanYedegi, ...x) {
      await (eklendi ??= a.ekle(dosya('Sonradan.docx'), {}, 'P-0002'))
      return asil.apply(this, x)
    })
    await a.bak()
    await a.bitti()
    vi.restoreAllMocks()
    expect([await listede(), readdirSync(join(altinda('dokumanlar'), 'P-0002')), sirada()]).toEqual([['Bir.docx', 'İki.docx'], ['Sonradan.docx'], []])
    expect(webdav.islemler.filter((i) => i.islem === 'open' && i.yol.startsWith('ag/projeler/P-0002'))).toHaveLength(1) // yalnızca projeye yazılırken
  })

  it('Bitti: yer değişince süren kopyalama eski yerde duruyor, eski yerdekilere dokunulmuyor; yeni yere baştan kopyalanıyor', async () => {
    const { a } = await hazirla()
    const yeni = join(tmp, 'yedek2')
    saat(9)
    const asil = DokumanYedegi.prototype.kopyala
    let secildi: Promise<unknown> | null = null
    vi.spyOn(DokumanYedegi.prototype, 'kopyala').mockImplementation(async function (this: DokumanYedegi, ...x) {
      await asil.apply(this, x)
      await (secildi ??= a.sec(yeni))
    })
    await a.bak()
    await a.bitti()
    vi.restoreAllMocks()
    expect([Object.keys(kopyada()), Object.keys(kopyada(yeni))]).toEqual([['Bir.docx'], ['Bir.docx', 'İki.docx']])
    expect([await dokumanGunu(), await dokumanGunu(yeni), await gunluk(yeni)]).toEqual(['2026-12-28', '2026-12-29', [['2026-12-29', true]]])
  })

  it('Bitti: 7 gündür tamamlanmamışsa uyarı veriliyor, ikinci yere ulaşamayan bilgisayarda da; tamamlanınca kalkıyor. Yer seçilmemişse uyarı yok', async () => {
    const yok = program('C')
    simdi = new Date(2027, 0, 20)
    await yok.bak()
    expect(yok.uyarilar).toEqual([null])
    simdi = new Date(2026, 11, 28, 9)
    const { a, b } = await hazirla()
    ikinciYerYok()
    for (const gun of [3, 4, 6]) {
      simdi = new Date(2027, 0, gun, 9)
      await a.bak()
      await b.bak()
    }
    expect([a.uyarilar, b.uyarilar]).toEqual([[null, null, 7, 9], [null, 7, 9]])
    webdav.kapat()
    simdi = new Date(2027, 0, 7, 9)
    await a.bak()
    await b.bak()
    expect([a.uyarilar.at(-1), b.uyarilar.at(-1)]).toEqual([null, null])
  })
})
