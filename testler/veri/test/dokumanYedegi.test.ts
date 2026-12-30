import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, truncateSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('./yardimci/webdav')).webdavTaklidi(await asil()))
import {
  BAKIM_BOLUMU,
  dokumanYedegiUyarisi,
  DokumanYedegi,
  dosyaHali,
  ikinciYerKlasoru,
  kayitYaz,
  klasorKimligiYaz,
  klasorYapisiniKur,
  sonDokumanYedegi,
  VERI_SEMA_SURUMU,
  yedekAl
} from '../../../ortak/veri/src/index'
import { webdav } from './yardimci/webdav'

// F5-38: Dokümanların ikinci yedek yerindeki kopyaları ve listeleri (TASARIM.md "İkinci yedek yeri" 2–6, 8, 9). Geçici klasörde, uydurma
// dosyalarla. Ne zaman yapıldığı ve ekleme: testler/kullanici_programi/test/ikinciYedek.test.ts.
const YER = '\\\\ornek\\Yedek'
let tmp = ''
let kok = ''
let klasor = ''
let simdi = new Date()
beforeEach(async () => {
  simdi = new Date(2026, 11, 28, 10)
  tmp = mkdtempSync(join(tmpdir(), 'arge-dokumanlar-'))
  kok = join(tmp, 'ag')
  mkdirSync(kok)
  mkdirSync(join(tmp, 'yedek'))
  await klasorYapisiniKur(kok)
  await klasorKimligiYaz(kok, 'klasor_kimligi_r1_0000000a.dat', simdi)
  klasor = await ikinciYerKlasoru(kok, join(tmp, 'yedek'))
})
afterEach(() => {
  webdav.kapat()
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})
const [P1, P2] = ['P-0001', 'P-0002']
const projede = (proje: string, ad: string): string => join(kok, 'projeler', proje, 'dokumanlar', ad)
let saat = Date.parse('2026-12-01T08:00:00.000Z')
function koy(proje: string, ad: string, icerik: string | Buffer = `${proje} ${ad}`): string {
  mkdirSync(join(kok, 'projeler', proje, 'dokumanlar'), { recursive: true })
  writeFileSync(projede(proje, ad), icerik)
  saat += 60_000
  utimesSync(projede(proje, ad), new Date(saat), new Date(saat))
  return projede(proje, ad)
}
const yedek = (devam = (): boolean => true): DokumanYedegi => new DokumanYedegi(kok, klasor, { simdi: () => (simdi = new Date(simdi.getTime() + 1)), devam }) // aynı anda iki kayıt olmasın
const tamamla = (y = yedek()): Promise<void> => y.tamamla(YER)
const kopyada = (proje: string): Record<string, string> => {
  const k = join(klasor, 'dokumanlar', proje)
  return existsSync(k) ? Object.fromEntries(readdirSync(k).sort().map((ad) => [ad, readFileSync(join(k, ad), 'utf8')])) : {}
}
const listede = async (proje: string): Promise<Record<string, string[]>> => Object.fromEntries([...(await yedek().kopyalar(proje))].map(([ad, k]) => [ad, k.map((x) => x.ad)]))
const son = (): Promise<unknown> => sonDokumanYedegi(kok, YER)

describe('günlük karşılaştırma (F5-38)', () => {
  it('Bitti: bütün projelerin dokümanları birebir kopyalanıyor, "tamamlandı" kaydı en son yazılıyor; ikinci seferde hiçbir şey kopyalanmıyor', async () => {
    koy(P1, 'Rapor.docx')
    koy(P1, 'Büyükçe.pdf', Buffer.alloc(2.5 * 1024 * 1024, 7).toString())
    koy(P2, 'Rapor.docx', 'öteki projenin')
    koy(P1, '~$Rapor.docx') // Word'ün geçici dosyası
    mkdirSync(projede(P1, 'klasör'))
    mkdirSync(join(kok, 'projeler', 'P-0003')) // dokümanı yok
    koy('başka klasör', 'Not.txt')
    webdav.kur(tmp)
    await tamamla()
    expect(webdav.islemler.filter((i) => i.islem === 'writeFile').at(-1)!.yol).toMatch(/^ag\/yedekler\/dokuman_yedegi_2026-12-28_r1_[0-9a-f]{8}\.dat$/)
    expect(kopyada(P1)).toEqual({ 'Büyükçe.pdf': Buffer.alloc(2.5 * 1024 * 1024, 7).toString(), 'Rapor.docx': 'P-0001 Rapor.docx' })
    expect(kopyada(P2)).toEqual({ 'Rapor.docx': 'öteki projenin' })
    expect(readdirSync(join(klasor, 'dokumanlar'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()).toEqual([P1, P2])
    expect(await son()).toEqual({ gun: '2026-12-28', tarih: simdi.toISOString(), alinamayanlar: [] })
    simdi = new Date(2026, 11, 29)
    webdav.kur(tmp)
    await tamamla()
    expect(webdav.islemler.filter((i) => i.islem === 'open')).toEqual([])
    expect(Object.keys(kopyada(P1))).toHaveLength(2)
    expect(await son()).toMatchObject({ gun: '2026-12-29' })
  })

  it('Bitti: değişen doküman (boyutu ya da yalnızca tarihi) tarihli yeni adla kopyalanıyor, eski kopya duruyor; aynı gün yeniden değişirse numara alıyor', async () => {
    koy(P1, 'Rapor.docx', 'bir')
    koy(P1, 'Not', 'uzantısız')
    await tamamla()
    koy(P1, 'Rapor.docx', 'iki') // boyutu aynı
    writeFileSync(projede(P1, 'Not'), 'uzantısız, değişti')
    utimesSync(projede(P1, 'Not'), new Date(saat - 60_000), new Date(saat - 60_000)) // tarihi aynı
    await tamamla()
    koy(P1, 'Rapor.docx', 'üçüncü hali')
    await tamamla()
    expect(kopyada(P1)).toEqual({ 'Rapor.docx': 'bir', 'Rapor (2026-12-28).docx': 'iki', 'Rapor (2026-12-28) (2).docx': 'üçüncü hali', Not: 'uzantısız', 'Not (2026-12-28)': 'uzantısız, değişti' })
    expect(await listede(P1)).toEqual({ 'Rapor.docx': ['Rapor.docx', 'Rapor (2026-12-28).docx', 'Rapor (2026-12-28) (2).docx'], Not: ['Not', 'Not (2026-12-28)'] })
  })

  it('Bitti: kopyalama yarıda kesilirse dosya listeye geçmiyor, yeniden kopyalanıyor; "tamamlandı" yazılmıyor, kopyalanmış olanlar yeniden kopyalanmıyor', async () => {
    for (const ad of ['A.pdf', 'B.pdf', 'C.pdf']) koy(P1, ad, Buffer.alloc(3 * 1024 * 1024, ad.charCodeAt(0)).toString())
    // Program B kopyalanırken kapanıyor.
    let kapandi = false
    const devam = (): boolean => !(kapandi ||= existsSync(join(klasor, 'dokumanlar', P1, 'B.pdf')) && readFileSync(join(klasor, 'dokumanlar', P1, 'B.pdf')).length > 0)
    await expect(tamamla(yedek(devam))).rejects.toMatchObject({ code: 'KAPANIS' })
    expect([await son(), await listede(P1)]).toEqual([null, { 'A.pdf': ['A.pdf'] }])
    // Yarım dosya silinememişti.
    writeFileSync(join(klasor, 'dokumanlar', P1, 'B.pdf'), 'yarım')
    webdav.kur(tmp)
    await tamamla()
    expect(webdav.islemler.filter((i) => i.islem === 'open' && i.yol.includes('A.pdf'))).toEqual([])
    expect(await listede(P1)).toEqual({ 'A.pdf': ['A.pdf'], 'B.pdf': ['B (2).pdf'], 'C.pdf': ['C.pdf'] })
    expect(kopyada(P1)['B (2).pdf']).toBe(readFileSync(projede(P1, 'B.pdf'), 'utf8'))
    expect(kopyada(P1)['B.pdf']).toBe('yarım')
  })

  it('Kopyalanırken değiştirilen doküman listeye geçmiyor, adı alınamayanlarda; sonra değişmiş hali kopyalanıyor', async () => {
    koy(P1, 'Rapor.docx', Buffer.alloc(2 * 1024 * 1024, 1).toString())
    let degisti = false
    const devam = (): boolean => {
      if (!degisti && existsSync(join(klasor, 'dokumanlar', P1, 'Rapor.docx'))) koy(P1, 'Rapor.docx', Buffer.alloc(2 * 1024 * 1024, (degisti = true) ? 2 : 0).toString())
      return true
    }
    await tamamla(yedek(devam))
    expect([degisti, kopyada(P1), await listede(P1), await son()]).toEqual([true, {}, {}, expect.objectContaining({ alinamayanlar: ['Rapor.docx'] })])
    await tamamla()
    expect(kopyada(P1)).toEqual({ 'Rapor.docx': readFileSync(projede(P1, 'Rapor.docx'), 'utf8') })
    expect(await son()).toMatchObject({ alinamayanlar: [] })
  })

  it('Bitti: proje çöpe taşınınca, doküman listeden kaldırılınca ya da projedeki dosya silinince kopya kalıyor; ikinci yerde hiçbir kopya silinmiyor', async () => {
    koy(P1, 'Rapor.docx')
    koy(P1, 'Not.txt')
    await tamamla()
    rmSync(projede(P1, 'Rapor.docx'))
    webdav.kur(tmp)
    await tamamla()
    rmSync(join(kok, 'projeler', P1), { recursive: true })
    await tamamla()
    expect(kopyada(P1)).toEqual({ 'Rapor.docx': 'P-0001 Rapor.docx', 'Not.txt': 'P-0001 Not.txt' })
    expect(Object.keys(await listede(P1))).toHaveLength(2)
    expect(webdav.islemler.filter((i) => i.islem === 'unlink' && !/deneme_/.test(i.yol))).toEqual([])
  })

  it('Tek tek alınamayan dosyalar işi durdurmuyor, adları yazılıyor: ağdan okunamayan ve ikinci yerin kabul etmediği dosya; sonra alınınca listeden düşüyor', async () => {
    for (const ad of ['Okunamayan.pdf', 'Tamam.pdf', 'Tür.json']) koy(P1, ad)
    koy(P2, 'Tamam.pdf')
    webdav.kur(tmp, { hata: (i, yol) => (i === 'open' && (yol === 'ag/projeler/P-0001/dokumanlar/Okunamayan.pdf' || (yol.startsWith('yedek/') && yol.endsWith('.json'))) ? 'EIO' : null) })
    await tamamla()
    webdav.kapat()
    expect(await son()).toMatchObject({ alinamayanlar: ['Okunamayan.pdf', 'Tür.json'] })
    expect([Object.keys(kopyada(P1)), Object.keys(kopyada(P2))]).toEqual([['Tamam.pdf'], ['Tamam.pdf']])
    await tamamla()
    expect([await son(), Object.keys(kopyada(P1))]).toEqual([expect.objectContaining({ alinamayanlar: [] }), ['Okunamayan.pdf', 'Tamam.pdf', 'Tür.json']])
  })

  it('Listede görünen ama bu arada silinmiş dosya "alınamadı" sayılmıyor', async () => {
    koy(P1, 'A.pdf')
    webdav.kur(tmp)
    webdav.hayaletler.set(join(kok, 'projeler', P1, 'dokumanlar'), ['Silinen.pdf'])
    await tamamla()
    expect(await son()).toMatchObject({ alinamayanlar: [] })
  })

  it('Bitti: ikinci yere yazılamıyorsa (yetki yok ya da iş sürerken koptu) "tamamlandı" yazılmıyor: başka bilgisayar tamamlar', async () => {
    for (const ad of ['A.pdf', 'B.pdf']) koy(P1, ad)
    webdav.kur(tmp, { hata: (i, yol) => (yol.startsWith('yedek/') && ['writeFile', 'open', 'mkdir'].includes(i) ? 'EACCES' : null) })
    await expect(tamamla()).rejects.toMatchObject({ code: 'EACCES' })
    let koptu = false
    webdav.kur(tmp, { hata: (i, yol) => ((koptu ||= yol.startsWith('yedek/') && i === 'open' && yol.endsWith('B.pdf')) && yol.startsWith('yedek/') ? 'ENETUNREACH' : null) })
    await expect(tamamla()).rejects.toMatchObject({ code: 'ENETUNREACH' })
    webdav.kapat()
    expect([koptu, await son()]).toEqual([true, null])
    await tamamla()
    expect([Object.keys(kopyada(P1)), await son()]).toEqual([['A.pdf', 'B.pdf'], expect.objectContaining({ alinamayanlar: [] })])
  })

  // RET 1 (DEN-226): ikinci yerden gelen "bulunamadı", dokümanın projeden silindiği anlamına gelmez.
  it.each(['EACCES', 'EIO', 'EPERM', 'ENOENT'])('İkinci yerde projenin klasörü açılamıyor (%s): doküman sessizce geçilmiyor, adı alınamayanlarda; düzelince kopyalanıyor', async (kod) => {
    koy(P1, 'A.pdf')
    koy(P2, 'B.pdf')
    webdav.kur(tmp, { hata: (i, yol) => (i === 'mkdir' && yol.endsWith('/dokumanlar/P-0001') ? kod : null) })
    await tamamla()
    expect([await son(), kopyada(P1), Object.keys(kopyada(P2))]).toEqual([expect.objectContaining({ alinamayanlar: ['A.pdf'] }), {}, ['B.pdf']])
    webdav.kapat()
    await tamamla()
    expect([await son(), Object.keys(kopyada(P1))]).toEqual([expect.objectContaining({ alinamayanlar: [] }), ['A.pdf']])
  })

  it('İkinci yer bir dosyayı ENOENT ile reddediyor: adı alınamayanlarda', async () => {
    for (const ad of ['A.pdf', 'B.pdf']) koy(P1, ad)
    webdav.kur(tmp, { hata: (i, yol) => (i === 'open' && yol.startsWith('yedek/') && yol.endsWith('A.pdf') ? 'ENOENT' : null) })
    await tamamla()
    expect([await son(), Object.keys(kopyada(P1))]).toEqual([expect.objectContaining({ alinamayanlar: ['A.pdf'] }), ['B.pdf']])
  })

  it('Son projede ikinci yer ENOENT ile kopuyor ya da klasörü yok oluyor: "tamamlandı" yazılmıyor; yer dönünce tamamlanıyor', async () => {
    koy(P1, 'A.pdf')
    koy(P2, 'B.pdf')
    let koptu = false
    webdav.kur(tmp, { hata: (i, yol) => ((koptu ||= i === 'open' && yol.startsWith('yedek/') && yol.endsWith('B.pdf')) && yol.startsWith('yedek/') ? 'ENOENT' : null) })
    await expect(tamamla()).rejects.toMatchObject({ code: 'ENOENT' })
    let silindi = false
    webdav.kur(tmp, { hata: (i, yol) => (i === 'open' && yol.startsWith('yedek/') && yol.endsWith('B.pdf') && (rmSync(klasor, { recursive: true }), (silindi = true)), null) })
    await expect(tamamla()).rejects.toMatchObject({ code: 'ENOENT' })
    webdav.kapat()
    expect([koptu, silindi, existsSync(klasor), await son()]).toEqual([true, true, false, null])
    await ikinciYerKlasoru(kok, join(tmp, 'yedek'))
    await tamamla()
    expect([await son(), Object.keys(kopyada(P1)), Object.keys(kopyada(P2))]).toEqual([expect.objectContaining({ alinamayanlar: [] }), ['A.pdf'], ['B.pdf']])
  })

  it('Ortak klasör okunamazsa ya da bakım başlarsa iş bitiyor, dosyalar "alınamadı" sayılmıyor', async () => {
    koy(P1, 'A.pdf')
    koy(P2, 'B.pdf')
    webdav.kur(tmp, { hata: (_, yol) => (yol.startsWith('ag/projeler/P-0002') ? 'ENETUNREACH' : null) })
    await expect(tamamla()).rejects.toMatchObject({ code: 'ENETUNREACH' })
    webdav.kapat()
    await kayitYaz(join(kok, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n: 1, dayanak: [], tarih: simdi.toISOString(), veri: { acik: true }, degisenAlanlar: [] })
    await expect(tamamla()).rejects.toMatchObject({ code: 'BAKIM' })
    expect([Object.keys(kopyada(P1)), kopyada(P2), await son()]).toEqual([['A.pdf'], {}, null])
  })

  it('Kopya listeye yazılırken yanıt gelmezse: kopya silinmiyor, sonra listede olduğu görülüyor', async () => {
    koy(P1, 'A.pdf')
    webdav.kur(tmp, { sonHata: (i, yol) => (i === 'writeFile' && yol.includes('dokumanlar/P-0001_r1') ? 'ETIMEDOUT' : null) })
    await tamamla()
    webdav.kapat()
    expect([kopyada(P1), await listede(P1)]).toEqual([{ 'A.pdf': 'P-0001 A.pdf' }, { 'A.pdf': ['A.pdf'] }])
    await tamamla()
    expect(Object.keys(kopyada(P1))).toEqual(['A.pdf'])
  })
})

describe('kopya listesi (F5-38)', () => {
  it('İki bilgisayar aynı anda, birbirinin listesini görmeden yazıyor: iki listenin kopyaları birleşiyor, sonra hiçbir şey yeniden kopyalanmıyor', async () => {
    for (const ad of ['A.pdf', 'B.pdf', 'C.pdf']) koy(P1, ad)
    webdav.kur(tmp, { gecListe: true })
    const [a, b] = [yedek(), yedek()]
    const ekle = async (y: DokumanYedegi, ad: string): Promise<void> => y.kopyala(P1, ad, projede(P1, ad), await dosyaHali(projede(P1, ad)))
    await Promise.all([ekle(a, 'A.pdf').then(() => ekle(a, 'C.pdf')), ekle(b, 'B.pdf').then(() => ekle(b, 'C.pdf'))])
    webdav.gorunsun()
    const liste = await listede(P1)
    expect([liste['A.pdf'], liste['B.pdf'], liste['C.pdf'].sort()]).toEqual([['A.pdf'], ['B.pdf'], ['C (2).pdf', 'C.pdf']])
    webdav.kur(tmp)
    await tamamla()
    expect(webdav.islemler.filter((i) => i.islem === 'open')).toEqual([])
  })

  it('Listenin eski kayıtları birikmiyor (son 5 revizyon); listedeki hiçbir kopya kaybolmuyor', async () => {
    const y = yedek()
    for (let i = 0; i < 14; i++) koy(P1, `Rapor ${i}.pdf`)
    await tamamla(y)
    expect(readdirSync(join(klasor, 'dokumanlar')).filter((ad) => ad.startsWith(`${P1}_r`))).toHaveLength(5)
    expect(Object.keys(await listede(P1))).toHaveLength(14)
    expect((await y.kopyalar(P1)).size).toBe(14)
  })

  it('Son yazma zamanı: hiç yazılmadıysa 0, sonra en yeni listeninki', async () => {
    expect(await yedek().sonYazma()).toBe(0)
    koy(P1, 'A.pdf')
    await tamamla()
    simdi = new Date(2026, 11, 28, 12)
    koy(P2, 'B.pdf')
    await tamamla()
    simdi = new Date(2026, 11, 28, 14)
    koy(P1, 'A.pdf')
    await tamamla()
    expect(new Date(await yedek().sonYazma()).getHours()).toBe(14)
  })
})

describe('50 MB\'tan büyük doküman (F5-38)', () => {
  const okunamaz = (): void => webdav.kur(tmp, { hata: (i, yol) => (i === 'open' && yol.startsWith('ag/') ? 'EFBIG' : null) }) // Windows, WebDAV klasöründeki büyük dosyayı açmaz
  function buyuk(yol: string, tarih: number): void {
    writeFileSync(yol, 'x')
    truncateSync(yol, 50_000_001)
    utimesSync(yol, new Date(tarih), new Date(tarih))
  }

  it('Bitti: kaynak dosyadan kopyalanıyor, ağdan okunmuyor; günlük karşılaştırma da ağdan okumadan geçiyor, ağın bildirdiği tarih oynasa da', async () => {
    koy(P1, 'Video.mp4')
    const kaynak = join(tmp, 'Video.mp4')
    buyuk(kaynak, saat - 5_000)
    buyuk(projede(P1, 'Video.mp4'), saat)
    okunamaz()
    const y = yedek()
    await y.kopyala(P1, 'Video.mp4', kaynak, await dosyaHali(projede(P1, 'Video.mp4')))
    await tamamla(y)
    expect(webdav.islemler.filter((i) => i.islem === 'open' && i.yol.startsWith('ag/'))).toEqual([])
    expect(await son()).toMatchObject({ alinamayanlar: [] })
    webdav.kapat()
    buyuk(projede(P1, 'Video.mp4'), saat + 60_000)
    okunamaz()
    await tamamla(y)
    expect([await son(), (await listede(P1))['Video.mp4']]).toEqual([expect.objectContaining({ alinamayanlar: [] }), ['Video.mp4']])
  })

  it('Kaynaktan kopyalanamamış büyük doküman ağdan da okunamıyorsa adı alınamayanlarda', async () => {
    koy(P1, 'Video.mp4')
    buyuk(projede(P1, 'Video.mp4'), saat)
    okunamaz()
    await tamamla()
    expect(await son()).toMatchObject({ alinamayanlar: ['Video.mp4'] })
  })
})

describe('son doküman yedeği ve uyarısı (F5-38)', () => {
  const uyari = (gun: Date): Promise<number | null> => dokumanYedegiUyarisi(kok, { yol: YER, tarih: new Date(2026, 11, 20, 15).toISOString() }, `2026-12-${String(gun.getDate()).padStart(2, '0')}`)

  it('Bitti: hiç alınmadıysa gün yerin seçildiği günden, alındıysa son yedekten sayılıyor; 7 günden azken uyarı yok', async () => {
    expect([await uyari(new Date(2026, 11, 26)), await uyari(new Date(2026, 11, 27)), await uyari(new Date(2026, 11, 30))]).toEqual([null, 7, 10])
    simdi = new Date(2026, 11, 22)
    await tamamla()
    expect([await uyari(new Date(2026, 11, 28)), await uyari(new Date(2026, 11, 29))]).toEqual([null, 7])
  })

  it('Yer değişince önceki yerin yedeği sayılmıyor; eski yere dönünce yine sayılıyor', async () => {
    await tamamla()
    expect(await sonDokumanYedegi(kok, '\\\\ornek\\Baska')).toBeNull()
    simdi = new Date(2026, 11, 29)
    await yedek().tamamla('\\\\ornek\\Baska')
    expect(await son()).toMatchObject({ gun: '2026-12-28' })
  })

  it('30 günden eski "tamamlandı" kayıtları siliniyor; günlük yedeğe dokunulmuyor ve günlük yedek onları yedek saymıyor', async () => {
    simdi = new Date(2026, 10, 27)
    await yedekAl(kok, { simdi })
    await tamamla()
    simdi = new Date(2026, 10, 28)
    await tamamla()
    simdi = new Date(2026, 11, 28)
    await tamamla()
    expect(readdirSync(join(kok, 'yedekler')).map((ad) => ad.replace(/_[0-9a-f]{8}/, '')).sort()).toEqual(['dokuman_yedegi_2026-11-28_r1.dat', 'dokuman_yedegi_2026-12-28_r1.dat', 'yedek_2026-11-27_1.zip', 'yedek_2026-11-27_r1.dat'])
  })
})
