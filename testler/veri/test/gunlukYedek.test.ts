import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, truncateSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('./yardimci/webdav')).webdavTaklidi(await asil()))
import {
  BAKIM_BOLUMU,
  birlestirmeyiHazirla,
  cakismalariBul,
  gununYedegiVar,
  kayitYaz,
  klasorKimligiYaz,
  klasorYapisiniKur,
  ozetiGuncelle,
  parcalaraAyir,
  projeleriOku,
  VERI_SEMA_SURUMU,
  yedekAl,
  yedekleriListele,
  yeniKlasorKimligi,
  type BolumOkumaSonucu,
  type Kayit,
  type YedekAyari,
  type YedekSonucu
} from '../../../ortak/veri/src/index'
import { zipGirdisi } from '../../../ortak/veri/src/yedekZipi'
import { projeOlustur } from './yardimci/proje'
import { webdav } from './yardimci/webdav'

// F5-30, F5-31: Günlük yedek (TASARIM.md "Günlük yedek" 1–5; YOL_HARITASI.md F5-P1 tablosu). Geçici klasörde, uydurma verilerle.
const SIMDI = new Date(2026, 11, 28, 10, 0)
const BUGUN = '2026-12-28'
let kok = ''
let cikti = ''
beforeEach(() => {
  kok = mkdtempSync(join(tmpdir(), 'arge-yedek-'))
  cikti = mkdtempSync(join(tmpdir(), 'arge-cikti-'))
})
afterEach(() => {
  webdav.kapat()
  for (const k of [kok, cikti]) rmSync(k, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})

const kayit = (bolum: string, n: number, dayanak: string[], veri: unknown): Kayit => ({ sema: VERI_SEMA_SURUMU, bolum, n, dayanak, tarih: SIMDI.toISOString(), veri, degisenAlanlar: [] })
const uretici = (): unknown => ({ ad: 'özet' })
const ozetYaz = (kimlik: string): Promise<unknown> => ozetiGuncelle(join(kok, 'ozetler'), join(kok, 'projeler', kimlik), kimlik, uretici)
const al = (ayar: Partial<YedekAyari> = {}): Promise<YedekSonucu> => yedekAl(kok, { simdi: SIMDI, ...ayar })
async function tamam(ayar: Partial<YedekAyari> = {}): Promise<Extract<YedekSonucu, { durum: 'tamamlandı' }>> {
  const s = await al(ayar)
  if (s.durum !== 'tamamlandı') throw new Error(s.hata)
  return s
}
const dosyalar = (klasor: string): Map<string, Buffer> =>
  new Map(
    (readdirSync(klasor, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => join(d.parentPath, d.name).slice(klasor.length + 1)) as string[]).sort().map((y) => [y.replaceAll('\\', '/'), readFileSync(join(klasor, y))])
  )
const yedekte = (): string[] => (existsSync(join(kok, 'yedekler')) ? readdirSync(join(kok, 'yedekler')).sort() : [])
// Zip, programdan bağımsız bir araçla açılır (Windows'un tar'ı zip de açar).
const ac = (ad: string): void => void (process.platform === 'win32' ? execFileSync('tar', ['-xf', join(kok, 'yedekler', ad), '-C', cikti]) : execFileSync('unzip', ['-q', join(kok, 'yedekler', ad), '-d', cikti]))
const bakim = (acik: boolean, n: number, dayanak: string[] = []): Promise<string> => kayitYaz(join(kok, 'sistem'), kayit(BAKIM_BOLUMU, n, dayanak, { acik }))

// Üç proje: P-0001'de eski kayıtlar ve birleştirilmemiş dal, P-0002 çöpte, P-0003 sade. Dokümanlar, bozuk kayıt, kimlik kaydı.
async function ortakKlasor() {
  await klasorYapisiniKur(kok)
  await klasorKimligiYaz(kok, yeniKlasorKimligi(), new Date(2026, 11, 1))
  const [p1, p2] = [await projeOlustur(kok, { urunAdi: 'Ürün Ş' }), await projeOlustur(kok), await projeOlustur(kok)]
  let son = p1.kayitlar.patent
  const patent = [son]
  for (let n = 2; n <= 6; n++) patent.push((son = await kayitYaz(p1.klasor, kayit('patent', n, [son], { a: n, b: 'eski', c: 1 }))))
  // Dal: r3'ten ayrılan r4', r5'
  const d4 = await kayitYaz(p1.klasor, kayit('patent', 4, [patent[2]], { a: 3, b: 'dal', c: 1 }))
  const d5 = await kayitYaz(p1.klasor, kayit('patent', 5, [d4], { a: 99, b: 'dal', c: 1 }))
  let gorev = p1.kayitlar.gorevler
  for (let n = 2; n <= 4; n++) gorev = await kayitYaz(p1.klasor, kayit('gorevler', n, [gorev], { n }))
  await kayitYaz(p2.klasor, kayit('cop_kutusu', 1, [], { cop: { copte: true, tarih: SIMDI.toISOString() } }))
  const bozuk = 'projeler/P-0001/genel_r2_00000bad.dat'
  writeFileSync(join(kok, bozuk), '{"sema":1,"bol')
  writeFileSync(join(p1.klasor, 'dokumanlar', 'rapor.pdf'), 'x'.repeat(5000))
  for (const k of ['P-0001', 'P-0002', 'P-0003']) await ozetYaz(k)
  return { p1, patent, dal: [d4, d5], gorev, bozuk }
}
const okunan = async (klasor: string) => new Map((await projeleriOku(join(klasor, 'projeler'))).map((p) => [p.kimlik, p.bolumler]))
const hali = (s: BolumOkumaSonucu) => ({ esas: s.esas, uclar: cakismalariBul(s).dalUclari })

describe('günlük yedeğin alınması (F5-30)', { timeout: 60_000 }, () => {
  it('Bitti: zip\'teki dosyalar ortak klasördekilerle birebir aynı; dışarıda yalnızca eski kayıtlar, bozuk kayıt, dokümanlar ve yedekler\\ kalıyor', async () => {
    const { patent, dal, gorev, bozuk } = await ortakKlasor()
    const once = dosyalar(kok)
    const s = await tamam()
    expect(yedekte()).toEqual([s.kayit, ...s.parcalar].sort())
    ac(s.parcalar[0])
    const zip = dosyalar(cikti)
    expect(s.dosyaSayisi).toBe(zip.size)
    for (const [ad, icerik] of zip) expect([ad, icerik.equals(once.get(ad)!)]).toEqual([ad, true])
    const disarida = [...once.keys()].filter((ad) => !zip.has(ad))
    const p1 = (ad: string): string => `projeler/P-0001/${ad}`
    const eskiGorevler = [...once.keys()].filter((ad) => ad.startsWith(p1('gorevler_')) && ad !== p1(gorev))
    expect(disarida.sort()).toEqual([bozuk, p1('dokumanlar/rapor.pdf'), p1(patent[0]), p1(patent[1]), ...eskiGorevler].sort())
    for (const ad of [...patent.slice(2), ...dal]) expect(zip.has(p1(ad))).toBe(true) // dal, dayanağı ve zincir
    // Yedek dışında hiçbir şey değişmedi
    const sonra = dosyalar(kok)
    expect([...sonra.keys()].filter((ad) => !ad.startsWith('yedekler/')).map((ad) => [ad, sonra.get(ad)!.equals(once.get(ad)!)])).toEqual([...once.keys()].map((ad) => [ad, true]))
  })

  it('Bitti: yedekten açılan klasörde her bölümün son kaydı, birleştirilmemiş dal ve sorusu aynı', async () => {
    const { patent, dal } = await ortakKlasor()
    const s = await tamam()
    ac(s.parcalar[0])
    const [asil, donen] = [await okunan(kok), await okunan(cikti)]
    expect([...donen.keys()]).toEqual(['P-0001', 'P-0002', 'P-0003'])
    for (const [k, bolumler] of asil) {
      expect([...donen.get(k)!.keys()].sort()).toEqual([...bolumler.keys()].sort())
      for (const [b, x] of bolumler) expect(hali(donen.get(k)!.get(b)!)).toEqual(hali(x))
    }
    const soru = (m: typeof asil): unknown => birlestirmeyiHazirla(m.get('P-0001')!.get('patent')!, patent[5], dal[1], null)
    expect(soru(donen)).toEqual(soru(asil))
    expect(soru(donen)).toMatchObject({ durum: 'soru gerekiyor' })
  })

  it('Zinciri kopuk dalda bölümün bütün kayıtları yedeğe giriyor', async () => {
    const { p1 } = await ortakKlasor()
    await kayitYaz(p1.klasor, kayit('gorevler', 3, ['gorevler_r2_deadbeef.dat'], { n: 'kopuk' }))
    const s = await tamam()
    ac(s.parcalar[0])
    const gorevler = (k: string): string[] => readdirSync(join(k, 'projeler', 'P-0001')).filter((ad) => ad.startsWith('gorevler_')).sort()
    expect(gorevler(cikti)).toEqual(gorevler(kok))
  })

  it('Bilgisayardaki geçerli kopya kullanılıyor (ağdan okunmuyor); bozuk kopyanın yerine ağdaki okunuyor', async () => {
    const { bozuk } = await ortakKlasor()
    const yerel = dosyalar(kok)
    webdav.kur(kok)
    const s = await tamam({ yereldenOku: async (klasor, ad) => (klasor[1] === 'P-0003' ? Buffer.from('{') : (yerel.get([...klasor, ad].join('/')) ?? null)) })
    const okunanlar = webdav.islemler.filter((i) => i.islem === 'readFile' && !i.yol.startsWith('yedekler/') && !i.yol.startsWith('sistem/bakim')).map((i) => i.yol)
    expect(okunanlar.filter((y) => !y.startsWith('projeler/P-0003/'))).toEqual([bozuk])
    expect(okunanlar.length).toBeGreaterThan(5)
    webdav.kapat()
    ac(s.parcalar[0])
    for (const [ad, icerik] of dosyalar(cikti)) expect([ad, icerik.equals(yerel.get(ad)!)]).toEqual([ad, true])
  })

  it('Bitti: sınırı geçecek zip parçalara bölünüyor; projenin kayıtları aynı parçada; parçalar birlikte klasörün tamamı', async () => {
    await ortakKlasor()
    const tek = await tamam()
    ac(tek.parcalar[0])
    const butun = dosyalar(cikti)
    rmSync(cikti, { recursive: true })
    const s = await tamam({ parcaSiniri: Math.ceil(tek.boyut / 2) })
    expect(s.parcalar.length).toBeGreaterThan(1)
    const projeninParcasi = new Map<string, Set<number>>()
    for (const [i, ad] of s.parcalar.entries()) {
      expect(readFileSync(join(kok, 'yedekler', ad)).length).toBeLessThanOrEqual(Math.ceil(tek.boyut / 2))
      rmSync(cikti, { recursive: true, force: true })
      mkdirSync(cikti)
      ac(ad)
      for (const y of dosyalar(cikti).keys()) if (y.startsWith('projeler/')) projeninParcasi.set(y.split('/')[1], (projeninParcasi.get(y.split('/')[1]) ?? new Set()).add(i))
    }
    expect([...projeninParcasi].map(([p, x]) => [p, x.size]).sort()).toEqual([['P-0001', 1], ['P-0002', 1], ['P-0003', 1]])
    rmSync(cikti, { recursive: true })
    mkdirSync(cikti)
    for (const ad of s.parcalar) ac(ad)
    expect([...dosyalar(cikti)]).toEqual([...butun])
    expect((JSON.parse(readFileSync(join(kok, 'yedekler', s.kayit), 'utf8')) as Kayit).veri).toEqual({ parcalar: s.parcalar })
  })

  it('Parçalara ayırma: tek başına sığmayan proje bölünüyor, sığan bölünmüyor; hiçbir dosya kaybolmuyor', async () => {
    const g = async (proje: string, sayi: number) => Promise.all(Array.from({ length: sayi }, (_, i) => zipGirdisi(`${proje}/${i}`, Buffer.from(Array.from({ length: 300 }, (_x, j) => (i * 7919 + j * 104729) % 251)))))
    const gruplar = [await g('A', 3), await g('B', 12), await g('C', 3)]
    const p = parcalaraAyir(gruplar, 2000)
    expect(p.flat()).toEqual(gruplar.flat())
    const parcasi = (proje: string): number[] => p.flatMap((x, i) => (x.some((y) => y.ad.startsWith(proje)) ? [i] : []))
    expect([parcasi('A').length, parcasi('B').length > 1, parcasi('C').length]).toEqual([1, true, 1])
  })
})

describe('yedeğin geçersiz kaldığı durumlar (F5-30; yol haritasındaki tablo)', { timeout: 60_000 }, () => {
  const gecerli = async (): Promise<boolean> => gununYedegiVar(await yedekleriListele(kok), BUGUN)

  it.each([
    ['klasör listesi okunamadı', 'readdir', /^projeler\/P-0002$/],
    ['projeler\\ listesi okunamadı', 'readdir', /^projeler$/],
    ['bir kayıt okunamadı', 'readFile', /^projeler\/P-0003\/genel_r1/],
    ['bir özet okunamadı', 'readFile', /^ozetler\/P-0002_/],
    ['ağa yazılamıyor', 'writeFile', /^yedekler\//],
    ['zip geri okunamıyor', 'readFile', /^yedekler\/.*\.zip$/]
  ] as const)('Bitti: %s: "tamamlandı" yazılmıyor, hata fırlatılmıyor; sorun geçince yeniden alınabiliyor', async (_ad, islem, yol) => {
    await ortakKlasor()
    webdav.kur(kok, { hata: (i, y) => (i === islem && yol.test(y) ? 'EIO' : null) })
    expect(await al()).toEqual({ durum: 'alınamadı', hata: 'EIO' })
    webdav.kapat()
    expect(yedekte()).toEqual([]) // bu denemenin parçası da kalmadı
    await tamam()
    expect(await gecerli()).toBe(true)
  })

  it('Bitti: klasör listesi eksik geldi (bir proje ya da bir bölüm görünmüyor): yedek tamamlanmıyor', async () => {
    const { p1 } = await ortakKlasor()
    const gizle = (yol: string): void => void webdav.gizliler.add(yol)
    webdav.kur(kok)
    gizle(join(p1.klasor, p1.kayitlar.formulasyon))
    expect(await al()).toEqual({ durum: 'alınamadı', hata: 'EKSIK_LISTE' })
    // Listede görünmeyen ama duran proje yine de yedeğe girer
    webdav.kur(kok)
    gizle(join(kok, 'projeler', 'P-0003'))
    const s = await tamam()
    webdav.kapat()
    ac(s.parcalar[0])
    expect(readdirSync(join(cikti, 'projeler')).sort()).toEqual(['P-0001', 'P-0002', 'P-0003'])
    // Gerçekten silinmiş proje (özeti kalmış) yedeği engellemez
    rmSync(join(kok, 'projeler', 'P-0003'), { recursive: true })
    await tamam()
  })

  it('Bitti: zip bozuk yazıldı (geri okunan farklı): geçersiz', async () => {
    await ortakKlasor()
    webdav.kur(kok, {
      hata: (i, y) => {
        if (i === 'readFile' && y.endsWith('.zip')) truncateSync(join(kok, y), 500)
        return null
      }
    })
    expect(await al()).toEqual({ durum: 'alınamadı', hata: 'DOGRULANAMADI' })
    expect(await gecerli()).toBe(false)
  })

  it('Bitti: yarıda kesildi (program kapandı ya da öldü): geçerli sayılmıyor, yeniden alınıyor', async () => {
    await ortakKlasor()
    const tek = await tamam()
    for (const ad of yedekte()) rmSync(join(kok, 'yedekler', ad))
    // Her kesilme yerinde: yazma sayısı kadar sonra program durur
    for (let sinir = 0; sinir < 3; sinir++) {
      let yazma = 0
      webdav.kur(kok, { hata: (i) => (i === 'writeFile' && yazma++ >= sinir ? 'ECANCELED' : null) })
      const s = await al({ parcaSiniri: Math.ceil(tek.boyut / 2), devam: () => yazma <= sinir })
      webdav.kapat()
      expect(s.durum).toBe('alınamadı')
      expect(await gecerli()).toBe(false)
    }
    await tamam()
    expect(await gecerli()).toBe(true)
  })

  it('Program zip yazıldıktan sonra kapanmaya başladı: "tamamlandı" yazılmıyor, dosya silinmeye de çalışılmıyor', async () => {
    await ortakKlasor()
    let kapaniyor = false
    webdav.kur(kok, { sonHata: (i, y) => ((kapaniyor ||= i === 'writeFile' && y.endsWith('.zip')), null) })
    expect(await al({ devam: () => !kapaniyor })).toEqual({ durum: 'alınamadı', hata: 'KAPANIS' })
    expect(webdav.islemler.filter((i) => i.islem === 'unlink' || (i.islem === 'writeFile' && i.yol.endsWith('.dat')))).toEqual([])
    expect(await gecerli()).toBe(false)
  })

  it('Program kapanıyorsa ya da bakım açıksa yedekler\\ klasörüne hiçbir şey yazılmıyor', async () => {
    await ortakKlasor()
    expect(await al({ devam: () => false })).toEqual({ durum: 'alınamadı', hata: 'KAPANIS' })
    const a = await bakim(true, 1)
    expect(await al()).toEqual({ durum: 'alınamadı', hata: 'BAKIM' })
    expect(yedekte()).toEqual([])
    await bakim(false, 2, [a])
    await tamam()
  })

  it('Bakım yedek alınırken açıldı: sonraki parça ve "tamamlandı" yazılmıyor, dosya da silinmiyor', async () => {
    await ortakKlasor()
    let acildi = false
    webdav.kur(kok, {
      sonHata: (i, y) => {
        if (i === 'writeFile' && y.endsWith('.zip') && !acildi) {
          acildi = true
          writeFileSync(join(kok, 'sistem', 'bakim_r1_0000000a.dat'), JSON.stringify(kayit(BAKIM_BOLUMU, 1, [], { acik: true })))
        }
        return null
      }
    })
    expect(await al()).toEqual({ durum: 'alınamadı', hata: 'BAKIM' })
    expect(yedekte().map((ad) => ad.slice(-4))).toEqual(['.zip'])
    expect(await gecerli()).toBe(false)
  })

  it('"Tamamlandı" kaydının yanıtı gelmedi: yazıldıysa yedek geçerli, parçalarına dokunulmuyor', async () => {
    await ortakKlasor()
    webdav.kur(kok, { sonHata: (i, y) => (i === 'writeFile' && y.endsWith('.dat') ? 'EIO' : null) })
    expect(await al()).toEqual({ durum: 'alınamadı', hata: 'EIO' })
    webdav.kapat()
    expect(await gecerli()).toBe(true)
  })

  it('Bitti: parçalardan biri eksik ya da "tamamlandı" kaydı yarım: yedeğin tamamı geçersiz', async () => {
    await ortakKlasor()
    const s = await tamam({ parcaSiniri: 3000 })
    expect(s.parcalar.length).toBeGreaterThan(2)
    const ikinci = join(kok, 'yedekler', s.parcalar[1])
    const icerik = readFileSync(ikinci)
    rmSync(ikinci)
    expect(await gecerli()).toBe(false)
    writeFileSync(ikinci, icerik)
    expect(await gecerli()).toBe(true)
    truncateSync(join(kok, 'yedekler', s.kayit), 40)
    expect(await gecerli()).toBe(false)
  })

  it('Bitti: yedek alınırken proje değişti ve bir kayıt yarım göründü: her bölümün geçerli bir kaydı yedekte, yarım kayıt yok', async () => {
    const { p1 } = await ortakKlasor()
    // Okuma sürerken: yeni kayıtlar geliyor; genel r2 listede ama içeriği henüz yarım; bir eski kayıt listelendikten sonra siliniyor
    let yapildi = false
    webdav.kur(kok, {
      hata: (i, y) => {
        if (i === 'readFile' && y.startsWith('projeler/P-0001/') && !yapildi) {
          yapildi = true
          writeFileSync(join(p1.klasor, 'tedarik_r2_0000000b.dat'), JSON.stringify(kayit('tedarik', 2, [p1.kayitlar.tedarik], { yeni: 1 })))
          rmSync(join(p1.klasor, p1.kayitlar.gorevler))
        }
        return null
      }
    })
    const s = await tamam()
    webdav.kapat()
    ac(s.parcalar[0])
    const donen = (await okunan(cikti)).get('P-0001')!
    expect([...donen.keys()].sort()).toEqual([...(await okunan(kok)).get('P-0001')!.keys()].sort())
    for (const b of donen.values()) expect([b.bolum, b.esas !== null, b.bozuklar]).toEqual([b.bolum, true, []])
  })

  it('Bitti: iki bilgisayar aynı anda aldı, biri ötekini geç gördü: ikisi de geçerli, proje verisi aynı', async () => {
    await ortakKlasor()
    const once = [...dosyalar(kok)]
    webdav.kur(kok, { gecListe: true })
    const [a, b] = await Promise.all([tamam(), tamam()])
    expect(await gecerli()).toBe(false) // henüz listede görünmüyorlar
    webdav.gorunsun()
    expect((await yedekleriListele(kok)).map((y) => [y.gun, y.gecerli, y.kayit])).toEqual(expect.arrayContaining([[BUGUN, true, a.kayit], [BUGUN, true, b.kayit]]))
    webdav.kapat()
    expect([...dosyalar(kok)].filter(([ad]) => !ad.startsWith('yedekler/'))).toEqual(once)
  })
})
