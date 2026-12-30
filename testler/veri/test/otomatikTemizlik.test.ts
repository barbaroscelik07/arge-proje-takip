import { mkdtempSync, readdirSync, readFileSync, rmSync, truncateSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('./yardimci/webdav')).webdavTaklidi(await asil()))
import {
  BAKIM_BOLUMU,
  bekleyenleriGonder,
  birlestirmeyiHazirla,
  bolumuOku,
  cakismalariBul,
  GUNLUK_SILME_SINIRI,
  kayitAdiCoz,
  kayitMetni,
  kayitYaz,
  kaydiBeklet,
  klasorKimligiBekle,
  klasorKimligiYaz,
  klasorYapisiniKur,
  ortakDayanak,
  OZET_SEMA_SURUMU,
  ozetiGuncelle,
  otomatikTemizlik,
  secimleBirlestir,
  sonKayitAdlari,
  VERI_SEMA_SURUMU,
  yedekAl,
  yeniKlasorKimligi,
  type Kayit,
  type OtomatikTemizlikAyari,
  type OtomatikTemizlikSonucu,
  type YedekSonucu
} from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'
import { webdav } from './yardimci/webdav'

// F5-34: Eski kayıtların silinmesi (TASARIM.md "Otomatik temizlik" 1–7; YOL_HARITASI.md F5-P3 tablosu). Gerçek dosyalarla, geçici klasörde;
// adlar uydurmadır. Hangi kaydın seçildiği temizlik.test.ts'tedir.
const GUN = 86_400_000
const SIMDI = new Date(2026, 11, 30, 10)
const once = (gun: number, simdi = SIMDI): string => new Date(simdi.getTime() - gun * GUN).toISOString()
const GECMIS = 'gecmis_2026'
let kok = ''
beforeEach(async () => {
  kok = mkdtempSync(join(tmpdir(), 'arge-temizlik-'))
  await klasorYapisiniKur(kok)
  await klasorKimligiYaz(kok, yeniKlasorKimligi(), new Date(2026, 9, 1))
})
afterEach(() => {
  webdav.kapat()
  rmSync(kok, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})

const yolu = (...p: string[]): string => join(kok, ...p)
const proje = (kimlik = 'P-0001'): string => yolu('projeler', kimlik)
const kayit = (bolum: string, n: number, dayanak: string[], veri: unknown, tarih = once(0), sema = VERI_SEMA_SURUMU): Kayit => ({ sema, bolum, n, dayanak, tarih, veri, degisenAlanlar: [] })
// Bölümün son kaydından r<son>'a kadar zincir; son kayıt bugünün, ondan öncekiler "yas" gün öncesinindir.
async function zincir(klasor: string, bolum: string, son: number, yas = 60, veri: (n: number) => unknown = (n) => ({ n }), sema = VERI_SEMA_SURUMU): Promise<string[]> {
  const s = await bolumuOku(klasor, bolum)
  const adlar = s.esas === null ? [] : [s.esas.ad]
  for (let n = adlar.length + 1; n <= son; n++) adlar.push(await kayitYaz(klasor, kayit(bolum, n, n === 1 ? [] : [adlar.at(-1)!], veri(n), once(n === son ? 0 : yas), sema)))
  return adlar
}
const ozetYaz = async (kimlik: string, tarih = SIMDI): Promise<void> => void (await ozetiGuncelle(yolu('ozetler'), proje(kimlik), kimlik, () => ({ ad: 'özet' }), { tarih }))
// İki proje; her birinde genel r1–r25, geçmiş r1–r12, tedarik r1–r12; özet r1–r9.
async function ortakKlasor(): Promise<void> {
  for (const kimlik of ['P-0001', 'P-0002']) {
    await projeOlustur(kok, { tarih: new Date(once(70)) })
    await zincir(proje(kimlik), 'genel', 25)
    await zincir(proje(kimlik), GECMIS, 12, 3, (n) => ({ girisler: Array.from({ length: n }, (_, i) => ({ kimlik: `k${i}`, tarih: once(50), bolum: 'genel', kayit: 'x', alan: 'a' })) }))
    await zincir(proje(kimlik), 'tedarik', 12)
    await zincir(yolu('ozetler'), kimlik, 8, 5, () => ({ ozet: {}, kaynaklar: {} }), OZET_SEMA_SURUMU)
    await ozetYaz(kimlik)
  }
}
const yedek = async (simdi = SIMDI): Promise<YedekSonucu> => {
  const s = await yedekAl(kok, { simdi })
  expect(s.durum).toBe('tamamlandı')
  return s
}
const temizle = async (ayar: Partial<OtomatikTemizlikAyari> = {}, y?: YedekSonucu): Promise<OtomatikTemizlikSonucu> => otomatikTemizlik(kok, y ?? (await yedek(ayar.simdi)), { simdi: SIMDI, arasiMs: 0, ...ayar })
const dosyalar = (): Map<string, string> =>
  new Map(readdirSync(kok, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => join(d.parentPath, d.name).slice(kok.length + 1).replaceAll('\\', '/')).sort().map((y) => [y, readFileSync(join(kok, y), 'latin1')]))
const nler = (klasor: string, bolum: string): number[] => readdirSync(klasor).map(kayitAdiCoz).filter((k) => k?.bolum === bolum).map((k) => k!.n).sort((a, b) => a - b)
const aralik = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const agdaSirala = (yollar: string[]): string[] => [...yollar].sort()
const silmeIstekleri = (): string[] => webdav.islemler.filter((i) => i.islem === 'unlink').map((i) => i.yol)
// Bütün bölümlerde: son kayıt duruyor, çakışma ve bozuk kayıt yok.
async function saglam(): Promise<void> {
  for (const k of ['P-0001', 'P-0002']) {
    for (const [klasor, bolum, n] of [[proje(k), 'genel', 25], [proje(k), GECMIS, 12], [proje(k), 'tedarik', 12], [yolu('ozetler'), k, 9]] as const) {
      const s = await bolumuOku(klasor, bolum)
      expect([k, bolum, s.esas?.kayit.n, cakismalariBul(s).cakisanlar, s.bozuklar]).toEqual([k, bolum, n, [], []])
    }
  }
}

describe('eski kayıtların silinmesi (F5-34)', { timeout: 60_000 }, () => {
  it('Bitti: özet ve geçmişte son 5, öteki bölümlerde son 10 revizyon kalıyor; başka hiçbir dosyaya dokunulmuyor', async () => {
    await ortakKlasor()
    const eski = dosyalar()
    const s = await temizle()
    expect([s.durdu, s.atlananlar]).toEqual([undefined, []])
    for (const k of ['P-0001', 'P-0002']) {
      expect([nler(proje(k), 'genel'), nler(proje(k), GECMIS), nler(proje(k), 'tedarik'), nler(yolu('ozetler'), k)]).toEqual([aralik(16, 25), aralik(8, 12), aralik(3, 12), aralik(5, 9)])
    }
    const yeni = dosyalar()
    for (const [y, icerik] of yeni) if (!y.startsWith('yedekler/')) expect([y, eski.get(y)]).toEqual([y, icerik]) // hiçbir şey yazılmadı, değişmedi
    expect(agdaSirala(s.silinenler)).toEqual([...eski.keys()].filter((y) => !yeni.has(y)))
    await saglam()
    expect((await temizle()).silinenler).toEqual([])
  })

  describe('Bitti: o günün yedeği yok, yarım ya da doğrulanmamış: hiçbir dosya silinmiyor', () => {
    it.each([
      ['yedek alınamadı', async (): Promise<YedekSonucu> => ({ durum: 'alınamadı', hata: 'EIO' })],
      ['doğrulanamadı', async () => {
        webdav.kur(kok, { sonHata: (i, y) => (i === 'writeFile' && y.endsWith('.zip') ? (truncateSync(join(kok, y), 100), null) : null) })
        return yedekAl(kok, { simdi: SIMDI })
      }],
      ['"tamamlandı" kaydı ağda yok', async () => {
        const y = await yedek()
        if (y.durum === 'tamamlandı') rmSync(yolu('yedekler', y.kayit))
        return y
      }],
      ['"tamamlandı" kaydı yarım', async () => {
        const y = await yedek()
        if (y.durum === 'tamamlandı') truncateSync(yolu('yedekler', y.kayit), 30)
        return y
      }],
      ['dünün yedeği', () => yedek(new Date(once(1)))]
    ])('%s', async (_, al) => {
      await ortakKlasor()
      const y = await al()
      webdav.kur(kok)
      const s = await temizle({}, y)
      expect([s.silinenler, silmeIstekleri(), s.durdu]).toEqual([[], [], expect.any(String)])
    })
  })

  // Hiçbir zaman silinmeyenler: her durumda klasöre dosyalar konur (ya da var olan biri değiştirilir), temizlikten sonra hepsi yerindedir ve
  // içerikleri aynıdır. Dönen adlar kalması beklenenlerdir.
  const eskiKayit = (bolum: string, n: number): string => kayitMetni(kayit(bolum, n, n === 1 ? [] : [`${bolum}_r${n - 1}_00000001.dat`], {}, once(900)))
  const koy = (y: string, icerik: string): string => (writeFileSync(join(kok, y), icerik), y)
  const onbes = (klasor: string, bolum: string): string[] => aralik(1, 15).map((n) => koy(`${klasor}/${bolum}_r${n}_00000001.dat`, eskiKayit(bolum, n)))
  const adi = (klasor: string, bas: string): string => readdirSync(yolu(...klasor.split('/'))).find((ad) => ad.startsWith(bas))!
  const HIC_SILINMEYENLER: [string, () => Promise<string[]>, () => number[], number[]][] = [
    ['geçerli son kayıt (yıllardır değişmemiş bölüm)', async () => [`projeler/P-0001/${adi('projeler/P-0001', 'patent_r1_')}`], () => nler(proje(), 'patent'), [1]],
    ['birleştirilmemiş dal ve dayanağı', async () => {
      const r3 = adi('projeler/P-0001', 'genel_r3_')
      const dal = await kayitYaz(proje(), kayit('genel', 4, [r3], { n: 'dal' }, once(300)))
      return [`projeler/P-0001/${r3}`, `projeler/P-0001/${dal}`]
    }, () => nler(proje(), 'genel'), [3, 4, ...aralik(4, 25)]],
    ['dönüşümden önceki yedek kayıt', async () => {
      const r1 = `ozetler/${adi('ozetler', 'P-0002_r1_')}`
      return [koy(r1, kayitMetni(kayit('P-0002', 1, [], { ozet: {}, kaynaklar: {} }, once(300), OZET_SEMA_SURUMU - 1)))]
    }, () => nler(yolu('ozetler'), 'P-0002'), [1, ...aralik(5, 9)]],
    ['bozuk ve boş kayıt', async () => [koy('projeler/P-0001/genel_r2_00000bad.dat', '{"yarım'), koy('projeler/P-0001/genel_r1_00000bad.dat', '')], () => nler(proje(), 'genel'), [1, 2, ...aralik(16, 25)]],
    ['doküman', async () => [koy('projeler/P-0001/dokumanlar/rapor.pdf', 'x'), ...onbes('projeler/P-0001/dokumanlar', 'genel')], () => nler(proje(), 'genel'), aralik(16, 25)],
    ['sistem\\ ve cop_kutusu\\ kaydı', async () => [...onbes('sistem', 'kisi_listesi'), ...onbes('cop_kutusu', 'genel')], () => nler(proje(), 'genel'), aralik(16, 25)],
    ['tanınmayan dosya ve bölüm', async () => [
      koy('projeler/P-0001/not.txt', 'elle konmuş'),
      koy('projeler/P-0001/genel_r1_00000001 - Kopya.dat', eskiKayit('genel', 1)),
      koy('ozetler/baska.dat', 'x'),
      ...onbes('projeler/P-0001', 'yeni_bolum'),
      ...onbes('ozetler', 'ozel')
    ], () => nler(proje(), 'genel'), aralik(16, 25)]
  ]
  it.each(HIC_SILINMEYENLER)('Bitti: hiç silinmiyor: %s; ötekiler temizleniyor', async (_, hazirla, bolum, kalan) => {
    await ortakKlasor()
    const kalacaklar = await hazirla()
    const eski = dosyalar()
    const s = await temizle()
    const yeni = dosyalar()
    expect([s.durdu, s.atlananlar, bolum()]).toEqual([undefined, [], kalan])
    for (const y of kalacaklar) expect([y, yeni.get(y)]).toEqual([y, eski.get(y)])
    expect(nler(proje('P-0002'), 'genel')).toEqual(aralik(16, 25))
    const g = await bolumuOku(proje(), 'genel')
    for (const uc of cakismalariBul(g).dalUclari) expect(ortakDayanak(g, g.esas!.ad, uc).ortak).toBe(adi('projeler/P-0001', 'genel_r3_'))
  })

  it('Günde en çok 2.000 dosya; sınırda duruyor, ertesi gün sürüyor', async () => {
    expect(GUNLUK_SILME_SINIRI).toBe(2000)
    await ortakKlasor()
    const s = await temizle({ sinir: 7 })
    expect([s.silinenler.length, s.durdu]).toEqual([7, 'SINIR'])
    await saglam()
    const yarin = new Date(SIMDI.getTime() + GUN)
    const s2 = await temizle({ simdi: yarin })
    expect([s2.durdu, nler(proje('P-0002'), 'genel')]).toEqual([undefined, aralik(16, 25)])
    await saglam()
  })

  it('Silinecek kaydı olmayan bölüm ağdan yeniden okunmuyor: bilgisayardaki kopya yeter', async () => {
    await ortakKlasor()
    await temizle()
    const y = await yedek()
    webdav.kur(kok)
    await temizle({ yereldenOku: async (klasor, ad) => readFileSync(join(kok, ...klasor, ad)) }, y)
    expect(webdav.islemler.filter((i) => i.islem === 'readFile').map((i) => i.yol.split('/')[0])).toEqual(['yedekler'])
    expect(silmeIstekleri()).toEqual([])
  })
})

describe('emin olunmayan yerde silinmiyor (F5-34)', { timeout: 60_000 }, () => {
  it('Bitti: bilgisayarın saati en yeni kayıttan 2 günden fazla ileride: o gün temizlik yok; 2 gün ileride: var', async () => {
    await ortakKlasor()
    webdav.kur(kok)
    for (const gun of [2.1, 40, 4000]) {
      const s = await temizle({ simdi: new Date(SIMDI.getTime() + gun * GUN) })
      expect([gun, s.silinenler, s.durdu, silmeIstekleri()]).toEqual([gun, [], 'SAAT', []])
    }
    expect((await temizle({ simdi: new Date(SIMDI.getTime() + 1.9 * GUN) })).silinenler.length).toBeGreaterThan(0)
  })

  it('Saat geride: bütün kayıtlar yeni görünüyor, hiçbir şey silinmiyor', async () => {
    await ortakKlasor()
    expect((await temizle({ simdi: new Date(once(200)) })).silinenler).toEqual([])
  })

  // Liste, verilen adları göstermez (klasörde dururlar).
  const gizle = (klasor: string, bolum: string, sec: (n: number) => boolean): string[] => {
    const adlar = readdirSync(klasor).filter((ad) => kayitAdiCoz(ad)?.bolum === bolum && sec(kayitAdiCoz(ad)!.n))
    for (const ad of adlar) webdav.gizliler.add(join(klasor, ad))
    return adlar
  }
  it.each([
    ['son kayıtlar', (n: number) => n >= 24],
    ['ortadan bir kayıt', (n: number) => n === 9],
    ['kalacak kayıtlardan biri', (n: number) => n === 20],
    ['en eski kayıt', (n: number) => n === 1],
    ['en eski yarısı', (n: number) => n <= 8]
  ])('Bitti: klasör listesi eksik geldi (%s görünmüyor): o bölüm atlanıyor, ötekiler temizleniyor; liste düzelince sahte çakışma yok', async (_, sec) => {
    await ortakKlasor()
    const y = await yedek()
    webdav.kur(kok)
    gizle(proje(), 'genel', sec)
    const s = await temizle({}, y)
    expect(s.atlananlar.map((a) => a.yer)).toEqual(['projeler/P-0001/genel'])
    webdav.gorunsun()
    expect([nler(proje(), 'genel'), nler(proje('P-0002'), 'genel')]).toEqual([aralik(1, 25), aralik(16, 25)])
    await saglam()
  })

  it('Liste silme sürerken eksik geldi (son kayıt görünmüyor): bölüm bırakılıyor; ara kayıt görünmüyorsa yine sırayla siliniyor', async () => {
    await ortakKlasor()
    const y = await yedek()
    let i = 0
    webdav.kur(kok, { sonHata: (islem, yol) => (islem === 'unlink' && yol.startsWith('projeler/P-0001/genel') && ++i === 4 ? (gizle(proje(), 'genel', (n) => n === 25), null) : null) })
    const s = await temizle({}, y)
    webdav.gorunsun()
    expect([s.atlananlar, nler(proje(), 'genel')]).toEqual([[{ yer: 'projeler/P-0001/genel', neden: 'EKSIK_LISTE' }], aralik(5, 25)])
    i = 0
    webdav.kur(kok, { sonHata: (islem, yol) => (islem === 'unlink' && yol.startsWith('projeler/P-0001/genel') && ++i === 2 ? (gizle(proje(), 'genel', (n) => n === 9), null) : null) })
    await temizle({}, y)
    webdav.gorunsun()
    expect(nler(proje(), 'genel')).toEqual(aralik(16, 25))
    await saglam()
  })

  it('Bir kayıt o an okunamıyor (bozuk değil): bölüm atlanıyor; sonra okununca sahte çakışma yok', async () => {
    await ortakKlasor()
    const y = await yedek()
    const r1 = readdirSync(proje()).find((ad) => ad.startsWith('genel_r1_'))!
    let kez = 0
    webdav.kur(kok, { hata: (islem, yol) => (islem === 'readFile' && yol.endsWith(r1) && ++kez <= 2 ? 'EIO' : null) }) // ön bakışta ve okumada
    const s = await temizle({}, y)
    expect([s.atlananlar, nler(proje(), 'genel')]).toEqual([[{ yer: 'projeler/P-0001/genel', neden: 'EIO' }], aralik(1, 25)])
    await saglam()
  })

  it('Projenin son özeti bozuk: listenin eksik olup olmadığı anlaşılamaz, o projeye dokunulmuyor', async () => {
    await ortakKlasor()
    writeFileSync(yolu('ozetler', readdirSync(yolu('ozetler')).find((ad) => ad.startsWith('P-0001_r9_'))!), '{"yarım')
    const s = await temizle()
    expect([s.durdu, s.atlananlar]).toEqual([undefined, [{ yer: 'projeler/P-0001', neden: 'OZET_YOK' }]])
    expect([nler(proje(), 'genel'), nler(proje('P-0002'), 'genel')]).toEqual([aralik(1, 25), aralik(16, 25)])
  })

  it('Dayanak zinciri çözülemiyor: o bölüm atlanıyor. Özeti olmayan proje ve listelenemeyen klasör atlanıyor', async () => {
    await ortakKlasor()
    await kayitYaz(proje(), kayit('genel', 6, ['genel_r5_deadbeef.dat'], { n: 'kopuk' }, once(300)))
    expect((await temizle()).atlananlar).toEqual([{ yer: 'projeler/P-0001/genel', neden: 'KOPUK_DAL' }])
    expect(nler(proje(), 'genel')).toHaveLength(26)

    const p3 = await projeOlustur(kok, { tarih: new Date(once(70)) })
    await zincir(p3.klasor, 'genel', 20)
    expect((await temizle()).atlananlar).toHaveLength(1) // P-0003'e hiç bakılmadı
    expect(nler(p3.klasor, 'genel')).toEqual(aralik(1, 20))
    await ozetYaz('P-0003')
    const y = await yedek()
    webdav.kur(kok, { hata: (islem, yol) => (islem === 'readdir' && yol === 'projeler/P-0003' ? 'EIO' : null) })
    expect((await temizle({}, y)).atlananlar).toContainEqual({ yer: 'projeler/P-0003', neden: 'EIO' })
  })
})

describe('temizlik sürerken olanlar (F5-34)', { timeout: 60_000 }, () => {
  // P-0001 genel bölümünde kaçıncı silmeden sonra "is" çalışsın.
  const silinirken = (kacinci: number, is: () => void, ek: Partial<Parameters<typeof webdav.kur>[1]> = {}): void => {
    let i = 0
    webdav.kur(kok, { sonHata: (islem, yol) => (islem === 'unlink' && yol.startsWith('projeler/P-0001/genel') && ++i === kacinci ? (is(), null) : null), ...ek })
  }

  it('Bitti: yarıda kesildi (program kapanıyor): duruyor, kalan kayıtlar okunuyor; ertesi gün sürüyor', async () => {
    await ortakKlasor()
    const y = await yedek()
    let acik = true
    silinirken(6, () => (acik = false))
    const s = await temizle({ devam: () => acik }, y)
    expect([s.durdu, nler(proje(), 'genel'), silmeIstekleri().at(-1)]).toEqual(['KAPANIS', aralik(7, 25), expect.stringContaining('genel_r6_')])
    await saglam()
    expect((await temizle({ simdi: new Date(SIMDI.getTime() + GUN) })).durdu).toBeUndefined()
    expect(nler(proje(), 'genel')).toEqual(aralik(16, 25))
    await saglam()
  })

  it.each([['bakım açıldı', 'BAKIM'], ['yol başka bir ortak klasörü gösteriyor', 'BASKA_KLASOR']])('%s: hiçbir dosya daha silinmiyor', async (ne, neden) => {
    await ortakKlasor()
    const y = await yedek()
    const kimlik = readdirSync(yolu('sistem')).find((ad) => ad.startsWith('klasor_kimligi'))!
    klasorKimligiBekle(kok, [kimlik])
    silinirken(3, () => {
      if (neden === 'BAKIM') writeFileSync(yolu('sistem', `${BAKIM_BOLUMU}_r1_00000001.dat`), kayitMetni(kayit(BAKIM_BOLUMU, 1, [], { acik: true })))
      else rmSync(yolu('sistem', kimlik))
    })
    const s = await temizle({}, y)
    expect([ne, s.durdu, nler(proje(), 'genel'), nler(proje(), 'tedarik')]).toEqual([ne, neden, aralik(4, 25), aralik(1, 12)])
    await saglam()
  })

  it.each(['EACCES', 'EBUSY', 'EIO'])('Bir dosya silinemiyor (%s): bölüm orada bırakılıyor (atlanıp sürdürülmüyor), sahte çakışma yok; ertesi gün siliniyor', async (kod) => {
    await ortakKlasor()
    const y = await yedek()
    webdav.kur(kok, { hata: (islem, yol) => (islem === 'unlink' && yol.includes('P-0001/genel_r4_') ? kod : null) })
    const s = await temizle({}, y)
    expect([s.atlananlar, nler(proje(), 'genel'), nler(proje('P-0002'), 'genel')]).toEqual([[{ yer: 'projeler/P-0001/genel', neden: kod }], aralik(4, 25), aralik(16, 25)])
    await saglam()
    webdav.kapat()
    await temizle({}, y)
    expect(nler(proje(), 'genel')).toEqual(aralik(16, 25))
  })

  it('Windows, başka biri okurken silinen dosya için kısa süre "erişim yok" diyor: bölüm bırakılmıyor, temizlik tamamlanıyor', async () => {
    await ortakKlasor()
    const y = await yedek()
    const denenen = new Set<string>()
    webdav.kur(kok, { hata: (islem, yol) => (islem === 'unlink' && !denenen.has(yol) && denenen.add(yol).size % 9 === 1 ? 'EPERM' : null) })
    const s = await temizle({}, y)
    expect([s.atlananlar, nler(proje(), 'genel')]).toEqual([[], aralik(16, 25)])
    await saglam()
  })

  it('Ağ kısa süre koptu ve duran dosya için "yok" dedi: bölüm bırakılıyor, sahte çakışma yok', async () => {
    await ortakKlasor()
    const y = await yedek()
    webdav.kur(kok, { hata: (islem, yol) => (islem === 'unlink' && yol.includes('P-0001/genel_r4_') ? 'ENOENT' : null) })
    const s = await temizle({}, y)
    expect([s.atlananlar, nler(proje(), 'genel')]).toEqual([[{ yer: 'projeler/P-0001/genel', neden: 'ENOENT' }], aralik(4, 25)])
    await saglam()
  })

  it('Silme isteğinin yanıtı gelmedi (dosya silindi): sahte çakışma yok; ertesi gün sürüyor', async () => {
    await ortakKlasor()
    const y = await yedek()
    webdav.kur(kok, { sonHata: (islem, yol) => (islem === 'unlink' && yol.includes('P-0001/genel_r4_') ? 'ETIMEDOUT' : null) })
    await temizle({}, y)
    expect(nler(proje(), 'genel')).toEqual(aralik(5, 25))
    await saglam()
    webdav.kapat()
    await temizle({}, y)
    expect(nler(proje(), 'genel')).toEqual(aralik(16, 25))
  })

  it.each([0, 3])('Bitti: iki bilgisayar aynı anda temizliyor (ağ gecikmesi %d ms): hata yok, kalması gereken hiçbir kayıt silinmiyor', async (ms) => {
    await ortakKlasor()
    const [a, b] = [await yedek(), await yedek()]
    const once = [...dosyalar().keys()]
    webdav.kur(kok, { okumaMs: ms, yazmaMs: ms })
    let bitti = false
    const okuyan = (async () => {
      while (!bitti) {
        for (const [klasor, bolum, n] of [[proje(), 'genel', 25], [proje(), GECMIS, 12], [yolu('ozetler'), 'P-0001', 9]] as const) {
          const s = await bolumuOku(klasor, bolum)
          expect([bolum, s.esas?.kayit.n, cakismalariBul(s).cakisanlar, s.bozuklar]).toEqual([bolum, n, [], []])
        }
      }
    })()
    const [x, z] = await Promise.all([temizle({}, a), temizle({}, b)])
    bitti = true
    await okuyan
    webdav.kapat()
    // Bölümü öteki tam silerken okuyan bilgisayar zinciri kopuk görüp o bölümü ona bırakabilir; silmeye başlayan bitirir.
    expect([x.durdu, z.durdu, [...x.atlananlar, ...z.atlananlar].filter((y) => y.neden !== 'KOPUK_DAL')]).toEqual([undefined, undefined, []])
    expect([nler(proje(), 'genel'), nler(proje('P-0002'), GECMIS), nler(yolu('ozetler'), 'P-0001')]).toEqual([aralik(16, 25), aralik(8, 12), aralik(5, 9)])
    // Windows'ta iki bilgisayar aynı dosyayı aynı anda silerse ikisi de "silindi" yanıtı alabilir; dosya iki sonuçta da görünür.
    const kalan = dosyalar()
    expect([...new Set([...x.silinenler, ...z.silinenler])].sort()).toEqual(once.filter((y) => !kalan.has(y)))
    await saglam()
  })

  it('İki bilgisayar aynı anda temizliyor, liste silinenleri göstermeyi sürdürüyor: hata yok, sahte çakışma yok', async () => {
    await ortakKlasor()
    const [a, b] = [await yedek(), await yedek()]
    webdav.kur(kok, { okumaMs: 2, sonHata: (islem, yol) => {
      if (islem !== 'unlink') return null
      const parcalar = yol.split('/')
      const klasor = yolu(...parcalar.slice(0, -1))
      webdav.hayaletler.set(klasor, [...(webdav.hayaletler.get(klasor) ?? []), parcalar.at(-1)!])
      return null
    } })
    const [x, z] = await Promise.all([temizle({}, a), temizle({}, b)])
    webdav.kapat()
    expect([x.durdu, z.durdu]).toEqual([undefined, undefined])
    await saglam()
  })

  it('Bitti: silme sürerken eski dayanaklı bir dal geldi: dal ve dayanağı kalıyor, birleştirilebiliyor', async () => {
    await ortakKlasor()
    const y = await yedek()
    const r9 = readdirSync(proje()).find((ad) => ad.startsWith('genel_r9_'))!
    const dal = 'genel_r10_000000da.dat'
    silinirken(4, () => writeFileSync(join(proje(), dal), kayitMetni(kayit('genel', 10, [r9], { n: 'dal' }, once(50)))))
    expect((await temizle({}, y)).atlananlar).toEqual([])
    expect(nler(proje(), 'genel')).toEqual([9, 10, ...aralik(10, 25)])
    const s = await bolumuOku(proje(), 'genel')
    expect(ortakDayanak(s, s.esas!.ad, dal).ortak).toBe(r9)
  })

  it('Bitti: silme sürerken kullanıcılar kaydediyor: yeni kayıtlar duruyor, temizlik sürüyor', async () => {
    await ortakKlasor()
    const y = await yedek()
    let i = 0
    let son = Object.values(sonKayitAdlari(readdirSync(proje()).filter((ad) => ad.startsWith('genel_'))))[0]
    webdav.kur(kok, { sonHata: (islem, yol) => {
      if (islem !== 'unlink' || !yol.startsWith('projeler/P-0001/genel')) return null
      const yeni = `genel_r${26 + i}_000000aa.dat`
      writeFileSync(join(proje(), yeni), kayitMetni(kayit('genel', 26 + i++, [son], { n: 'yeni' })))
      son = yeni
      return null
    } })
    expect((await temizle({}, y)).atlananlar).toEqual([])
    expect(nler(proje(), 'genel')).toEqual(aralik(16, 40))
    expect(cakismalariBul(await bolumuOku(proje(), 'genel')).cakisanlar).toEqual([])
  })

  it('Yarım görünen yeni kayıt (yazılıyor): dokunulmuyor, sonra okunuyor', async () => {
    await ortakKlasor()
    const y = await yedek()
    const son = (await bolumuOku(proje(), 'genel')).esas!.ad
    const yeni = join(proje(), 'genel_r26_000000aa.dat')
    silinirken(4, () => writeFileSync(yeni, ''))
    await temizle({}, y)
    writeFileSync(yeni, kayitMetni(kayit('genel', 26, [son], { n: 26 })))
    const s = await bolumuOku(proje(), 'genel')
    expect([s.esas!.kayit.n, cakismalariBul(s).cakisanlar, nler(proje(), 'genel')]).toEqual([26, [], aralik(16, 26)])
  })
})

describe('uzun süre bağlanmamış bilgisayar (F5-34)', { timeout: 60_000 }, () => {
  it.each([[{ n: 25, b: 'eski' }, 0], [{ n: 5, b: 'uzaktan' }, 2]])('Bitti: bekleyen değişikliğin dayanağı silinmiş (%j): kaybolmuyor; değer farklıysa soruluyor, aynıysa sorulmuyor', async (veri, soru) => {
    await projeOlustur(kok, { tarih: new Date(once(70)) })
    const adlar = await zincir(proje(), 'genel', 25, 60, (n) => ({ n, b: 'eski' }))
    await ozetYaz('P-0001')
    const bekleyen = join(kok, '..', `${kok.split(/[\\/]/).at(-1)}-bekleyen`)
    try {
      const giris = { kimlik: 'uzaktan', tarih: once(50), bolum: 'genel', kayit: 'x', alan: 'n' }
      await zincir(proje(), GECMIS, 12, 3, () => ({ girisler: [] }))
      const g5 = readdirSync(proje()).find((ad) => ad.startsWith(`${GECMIS}_r5_`))!
      await kaydiBeklet('projeler/P-0001', kayit('genel', 6, [adlar[4]], veri, once(50)), bekleyen, 'test')
      await kaydiBeklet('projeler/P-0001', kayit(GECMIS, 6, [g5], { girisler: [giris] }, once(50)), bekleyen, 'test')
      await ozetYaz('P-0001')
      expect((await temizle()).silinenler.length).toBeGreaterThan(20)
      expect(readdirSync(proje())).not.toContain(adlar[4])

      const g = await bekleyenleriGonder(kok, bekleyen)
      expect(g.gonderilenler).toHaveLength(2)
      let s = await bolumuOku(proje(), 'genel')
      const [uc] = cakismalariBul(s).dalUclari
      const m = birlestirmeyiHazirla(s, s.esas!.ad, uc, null)
      if (soru === 0) expect(m).toMatchObject({ durum: 'hazır', kayit: { veri } })
      else {
        if (m.durum !== 'soru gerekiyor') throw new Error(m.durum)
        expect(m.cakismalar.map((c) => [c.alan, c.esasDeger, c.dalDeger, c.ortakBilinmiyor])).toEqual([['n', 25, 5, true], ['b', 'eski', 'uzaktan', true]])
        expect((await temizle({ simdi: new Date(SIMDI.getTime() + GUN) })).atlananlar.map((a) => a.yer)).toContain('projeler/P-0001/genel') // soru yanıtlanana kadar
        await secimleBirlestir(proje(), s, s.esas!.ad, uc, { n: 'esas', b: 'dal' })
        s = await bolumuOku(proje(), 'genel')
        expect([s.esas!.kayit.veri, cakismalariBul(s).dalUclari]).toEqual([{ n: 25, b: 'uzaktan' }, []])
      }
    } finally {
      rmSync(bekleyen, { recursive: true, force: true })
    }
  })
})
