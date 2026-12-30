import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('./yardimci/webdav')).webdavTaklidi(await asil()))
import {
  BAKIM_BOLUMU,
  gunlukYedegiKopyala,
  ikinciYerKlasoru,
  kayitYaz,
  klasorKimligiYaz,
  klasorYapisiniKur,
  ortakKlasorunIcindeMi,
  VERI_SEMA_SURUMU,
  yazmayiDene,
  yedekAl,
  yedekleriListele,
  yedekYeriniKaydet,
  yedekYeriniOku,
  type Kayit
} from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'
import { webdav } from './yardimci/webdav'

// F5-37: İkinci yedek yerinin dosyaları (TASARIM.md "İkinci yedek yeri" 1, 2, 7). Geçici klasörde, uydurma verilerle. Seçme ve ekran:
// testler/kullanici_programi/test/yedekYeri.test.tsx.
const SIMDI = new Date(2026, 11, 28, 10, 0)
const BUGUN = '2026-12-28'
const KIMLIK = 'klasor_kimligi_r1_0000000a'
let tmp = ''
let kok = ''
let yer = ''
beforeEach(async () => {
  tmp = mkdtempSync(join(tmpdir(), 'arge-ikinci-'))
  kok = join(tmp, 'ag')
  yer = join(tmp, 'yedek yeri')
  mkdirSync(kok)
  mkdirSync(yer)
  await klasorYapisiniKur(kok)
  await klasorKimligiYaz(kok, `${KIMLIK}.dat`, SIMDI)
})
afterEach(() => {
  webdav.kapat()
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})
const ayar = (simdi = SIMDI, devam = (): boolean => true) => ({ simdi, devam })
const bakimAc = (): Promise<string> => kayitYaz(join(kok, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n: 1, dayanak: [], tarih: SIMDI.toISOString(), veri: { acik: true }, degisenAlanlar: [] })

describe('ikinci yedek yerinin kaydı (F5-37)', () => {
  const yaz = (yol: string, yazilanlar = new Map<string, Kayit>()): Promise<void> => yedekYeriniKaydet(kok, yol, yazilanlar, ayar())
  const oku = async (): Promise<string | undefined> => (await yedekYeriniOku(kok))?.yol

  it('Bitti: yol yalnızca sistem\\ altındaki yedek_yeri kaydında; seçilmemişken null; değişince yenisi geçerli, eski kayıt duruyor', async () => {
    expect(await yedekYeriniOku(kok)).toBeNull()
    await yaz('\\\\ornek\\Yedek')
    expect(await yedekYeriniOku(kok)).toEqual({ yol: '\\\\ornek\\Yedek', tarih: SIMDI.toISOString() })
    await yaz('\\\\ornek\\Yeni')
    expect(await oku()).toBe('\\\\ornek\\Yeni')
    expect(readdirSync(join(kok, 'sistem')).filter((ad) => ad.startsWith('yedek_yeri_')).map((ad) => ad.replace(/[0-9a-f]{8}\.dat$/, '')).sort()).toEqual(['yedek_yeri_r1_', 'yedek_yeri_r2_'])
  })

  it('İki bilgisayar aynı anda seçerse hepsi aynı yeri görüyor; sonraki seçim ikisinin de önüne geçiyor', async () => {
    await Promise.all([yaz('A'), yaz('B')])
    const ilk = await oku()
    expect(['A', 'B']).toContain(ilk)
    expect(await oku()).toBe(ilk)
    await yaz('C')
    expect(await oku()).toBe('C')
  })

  it('Az önce yazılan yer, ağın listesinde henüz görünmezken de biliniyor ve değiştirilebiliyor', async () => {
    const yazilanlar = new Map<string, Kayit>()
    webdav.kur(kok, { gecListe: true })
    await yaz('A', yazilanlar)
    expect([(await yedekYeriniOku(kok, yazilanlar))?.yol, await oku()]).toEqual(['A', undefined])
    await yaz('B', yazilanlar)
    webdav.gorunsun()
    expect([(await yedekYeriniOku(kok, yazilanlar))?.yol, await oku()]).toEqual(['B', 'B'])
  })

  it('Yarım yazılmış kaydın yerine önceki yer geçerli; yeni seçim onun da önüne geçiyor', async () => {
    await yaz('A')
    writeFileSync(join(kok, 'sistem', 'yedek_yeri_r2_0000000b.dat'), '{"sema":1,')
    expect(await oku()).toBe('A')
    await yaz('B')
    expect(await oku()).toBe('B')
    expect(readdirSync(join(kok, 'sistem')).some((ad) => ad.startsWith('yedek_yeri_r3_'))).toBe(true)
  })

  it('Bakım açıkken yazılmıyor', async () => {
    await bakimAc()
    await expect(yaz('A')).rejects.toMatchObject({ code: 'BAKIM' })
    expect(await oku()).toBeUndefined()
  })
})

describe('ikinci yedek yerinin denenmesi (F5-37)', () => {
  it('Bitti: ortak klasörün kendisi ve içi tanınıyor, başka adla gelinse de; yanındaki ve üstündeki klasör ortak klasörün içi değil', async () => {
    const ic = join(kok, 'projeler', 'P-0001', 'dokumanlar')
    mkdirSync(ic, { recursive: true })
    const baskaAd = join(tmp, 'Z')
    symlinkSync(kok, baskaAd, 'junction')
    for (const [yol, beklenen] of [[kok, true], [ic, true], [baskaAd, true], [join(baskaAd, 'projeler'), true], [yer, false], [tmp, false]] as const) expect([yol, await ortakKlasorunIcindeMi(kok, yol)]).toEqual([yol, beklenen])
  })

  it('Yanında başka bir ortak klasör olan ya da onun içindeki yer seçilebilir', async () => {
    mkdirSync(join(yer, 'sistem'))
    await klasorKimligiYaz(yer, 'klasor_kimligi_r1_0000000c.dat', SIMDI)
    expect(await ortakKlasorunIcindeMi(kok, yer)).toBe(false)
  })

  it('Klasör düzeni kuruluyor, deneme dosyası siliniyor; yerdeki öteki dosyalara dokunulmuyor', async () => {
    writeFileSync(join(yer, 'başkasının.txt'), 'x')
    const klasor = await ikinciYerKlasoru(kok, yer)
    expect(klasor).toBe(join(yer, 'ARGE_Takip_Yedek', KIMLIK))
    await yazmayiDene(klasor)
    expect(await ikinciYerKlasoru(kok, yer)).toBe(klasor)
    expect(readdirSync(yer, { recursive: true }).map(String).sort()).toEqual(['ARGE_Takip_Yedek', join('ARGE_Takip_Yedek', KIMLIK), 'başkasının.txt'].sort())
  })

  it('Yer yoksa açılmıyor, hata veriyor; yazılamıyorsa hata veriyor', async () => {
    await expect(ikinciYerKlasoru(kok, join(tmp, 'olmayan'))).rejects.toMatchObject({ code: 'ENOENT' })
    expect(existsSync(join(tmp, 'olmayan'))).toBe(false)
    const klasor = await ikinciYerKlasoru(kok, yer)
    webdav.kur(yer, { hata: (i) => (i === 'writeFile' ? 'EACCES' : null) })
    await expect(yazmayiDene(klasor)).rejects.toMatchObject({ code: 'EACCES' })
  })
})

describe('günlük yedeğin ikinci kopyası (F5-37)', () => {
  let klasor = ''
  const kopyada = (): string[] => (existsSync(join(klasor, 'gunluk')) ? readdirSync(join(klasor, 'gunluk')).sort() : [])
  const kopyala = (simdi = SIMDI, devam?: () => boolean): Promise<void> => gunlukYedegiKopyala(kok, klasor, ayar(simdi, devam))
  const liste = async (): Promise<unknown[]> => (await yedekleriListele(klasor, 'gunluk')).map((y) => [y.gun, y.gecerli])
  beforeEach(async () => {
    for (let i = 0; i < 3; i++) await projeOlustur(kok, { urunAdi: `Ürün ${i}` })
    klasor = await ikinciYerKlasoru(kok, yer)
  })
  const al = (simdi = SIMDI) => yedekAl(kok, { simdi, parcaSiniri: 5_000 })

  it('Bitti: o günün yedeği bütün parçalarıyla birebir kopyalanıyor, "tamamlandı" kaydı en son yazılıyor; ikinci kez kopyalanmıyor', async () => {
    const s = await al()
    if (s.durum !== 'tamamlandı') throw new Error(s.hata)
    expect(s.parcalar.length).toBeGreaterThan(1)
    webdav.kur(yer)
    await kopyala()
    expect(webdav.islemler.filter((i) => i.islem === 'writeFile').at(-1)!.yol).toMatch(/gunluk\/yedek_2026-12-28_r1_[0-9a-f]{8}\.dat$/)
    webdav.kapat()
    const [kopya] = await yedekleriListele(klasor, 'gunluk')
    expect([kopya.gecerli, kopya.tarih, kopya.parcalar.length]).toEqual([true, SIMDI.toISOString(), s.parcalar.length])
    s.parcalar.forEach((ad, i) => expect(readFileSync(join(klasor, 'gunluk', kopya.parcalar[i])).equals(readFileSync(join(kok, 'yedekler', ad)))).toBe(true))
    const once = kopyada()
    await kopyala()
    expect(kopyada()).toEqual(once)
  })

  it('Ortak klasörde o günün geçerli yedeği yoksa bir şey yazılmıyor', async () => {
    await kopyala()
    await al(new Date(2026, 11, 27))
    writeFileSync(join(kok, 'yedekler', `yedek_${BUGUN}_0000000a_1.zip`), 'yarım')
    await kopyala()
    expect(kopyada()).toEqual([])
  })

  it('Kopyalama yarıda kalırsa kopya geçersiz, sonra baştan kopyalanıyor; başka bilgisayarın yarım kopyası engel olmuyor', async () => {
    await al()
    webdav.kur(yer, { hata: (i, yol) => (i === 'writeFile' && yol.endsWith('_2.zip') ? 'EIO' : null) })
    await expect(kopyala()).rejects.toMatchObject({ code: 'EIO' })
    expect(kopyada()).toEqual([]) // yarım parça silindi
    webdav.kur(yer, { hata: (i, yol) => ((i === 'writeFile' && yol.endsWith('_2.zip')) || i === 'unlink' ? 'EIO' : null) })
    await expect(kopyala()).rejects.toMatchObject({ code: 'EIO' })
    expect(kopyada()).toHaveLength(1) // silinemedi
    webdav.kapat()
    await expect(kopyala(SIMDI, () => false)).rejects.toMatchObject({ code: 'KAPANIS' })
    expect(await liste()).toEqual([[BUGUN, false]])
    await kopyala()
    expect((await liste()).sort()).toEqual([[BUGUN, false], [BUGUN, true]])
  })

  it('Saklama kuralı aynı: 30 günden eski ve yarım kopyalar siliniyor, en yeni 5 kalıyor; ortak klasördekilere ve öteki dosyalara dokunulmuyor', async () => {
    for (const gun of [1, 2, 3, 20]) {
      await al(new Date(2026, 10, gun))
      await kopyala(new Date(2026, 10, gun))
    }
    writeFileSync(join(klasor, 'gunluk', 'yedek_2026-12-20_0000000a_1.zip'), 'yarım')
    writeFileSync(join(klasor, 'gunluk', 'not.txt'), 'x')
    for (const gun of [26, 27, 28]) {
      await al(new Date(2026, 11, gun))
      if (gun < 28) await kopyala(new Date(2026, 11, gun))
    }
    const ortakta = readdirSync(join(kok, 'yedekler'))
    await kopyala()
    expect(await liste()).toEqual([['2026-12-28', true], ['2026-12-27', true], ['2026-12-26', true], ['2026-11-20', true], ['2026-11-03', true]])
    expect(kopyada()).toContain('not.txt')
    expect(readdirSync(join(kok, 'yedekler'))).toEqual(ortakta)
  })

  it('Bakım açıkken kopyalanmıyor', async () => {
    await al()
    await bakimAc()
    await expect(kopyala()).rejects.toMatchObject({ code: 'BAKIM' })
    expect(kopyada()).toEqual([])
  })
})
