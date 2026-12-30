import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { bilgiAlaniDegeri, bolumuOku, cakismalariBul, gecmisiOku, kayitAdiCoz, kayitYaz, ozetiGuncelle, VERI_SEMA_SURUMU, type Kayit, type OtomatikTemizlikSonucu, type YedekUyarisi } from '@arge/veri'
import type { ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { cakismalariGetir } from '../../../kullanici_programi/src/main/cakismalar'
import { GunlukYedek } from '../../../kullanici_programi/src/main/gunlukYedek'
import { kapanistaKaydet } from '../../../kullanici_programi/src/main/kurulum'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { bilgiDegistir, projeKartiniGetir } from '../../../kullanici_programi/src/main/projeKartiVerisi'
import { izlenenKayit, sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { oturumdaYazilanlariUnut } from '../../../kullanici_programi/src/main/yazilanKayitlar'
import { webdav } from '../../veri/test/yardimci/webdav'

// F5-34: Otomatik temizliğin programdaki yeri: günlük yedeği alan bilgisayar yapar, kullanıcı ve kapanış beklemez; dayandığı kayıt silinmiş
// değişiklik kaybolmaz (YOL_HARITASI.md F5-P3 tablosu). Gerçek dosyalarla, geçici klasörde; adlar uydurmadır.
const KIMLIK = 'P-0001'
const GUN = 86_400_000
let tmp = ''
let ag = ''
let simdi = new Date()
let yedekler: GunlukYedek[] = []
const proje = (): string => join(ag, 'projeler', KIMLIK)
const ortam = (ad: string): VeriOrtami => ({ agYolu: ag, yerelKok: join(tmp, ad), simdi: () => simdi })
const nler = (bolum = 'genel'): number[] => readdirSync(proje()).map(kayitAdiCoz).filter((k) => k?.bolum === bolum).map((k) => k!.n).sort((a, b) => a - b)
const aralik = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const alan = async (ad: string): Promise<unknown> => bilgiAlaniDegeri((await bolumuOku(proje(), 'genel')).esas!.kayit.veri, 'genel', ad)
const unut = (): void => (sonKayitlariUnut(), oturumdaYazilanlariUnut())

beforeEach(async () => {
  unut()
  tmp = mkdtempSync(join(tmpdir(), 'arge-otomatik-'))
  ag = join(tmp, 'ag')
  mkdirSync(ag)
  simdi = new Date(2026, 9, 1, 9)
  await yeniProje(ortam('kurucu'), 'Ürün X')
})
afterEach(() => {
  webdav.kapat()
  yedekler.forEach((y) => y.durdur())
  yedekler = []
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})

// Başka bilgisayarlar: genel bölümüne r<son>'a kadar kayıt, r25'te farmasötik form "Tablet"; özet de yenilenir.
async function baskalari(son: number): Promise<void> {
  let s = (await bolumuOku(proje(), 'genel')).esas!
  for (let n = s.kayit.n + 1; n <= son; n++) {
    const veri = structuredClone(s.kayit.veri) as any
    if (n === 25) veri.bilgiBolumleri.genel.alanlar.farmasotik_form.deger = 'Tablet'
    const kayit: Kayit = { sema: VERI_SEMA_SURUMU, bolum: 'genel', n, dayanak: [s.ad], tarih: simdi.toISOString(), veri, degisenAlanlar: [] }
    s = { ad: await kayitYaz(proje(), kayit), kayit }
  }
  await ozetYenile()
}
const ozetYenile = (): Promise<unknown> => ozetiGuncelle(join(ag, 'ozetler'), proje(), KIMLIK, () => ({}), { tarih: simdi })
function yedekci(ad: string) {
  const temizlikler: OtomatikTemizlikSonucu[] = []
  const olaylar: string[] = []
  const y = new GunlukYedek(ortam(ad), { uyari: (u: YedekUyarisi | null) => olaylar.push(u === null ? 'uyarı yok' : 'uyarı'), bekleme: () => 0, bitti: (s) => olaylar.push(s.durum), temizlendi: (s) => (olaylar.push('temizlendi'), temizlikler.push(s)) })
  yedekler.push(y)
  return { y, temizlikler, olaylar }
}
async function kullanici(ad: string) {
  const o = ortam(ad)
  const izleyici = new ProgramDurumuIzleyici(o, 'hazır')
  const otomatik = new OtomatikKayit({ ...izlenenKayit(o, izleyici), gecikme: 10, yenidenDeneme: 50 })
  const v = (await projeKartiniGetir(o, KIMLIK, otomatik)) as ProjeKartiVerisi
  return {
    o,
    izleyici,
    otomatik,
    doz: (deger: string) => bilgiDegistir(otomatik, { kimlik: KIMLIK, dosyalar: v.dosyalar, islem: { tur: 'deger', bolum: 'genel', alan: 'doz', deger } }, simdi),
    kapan: (yedek: GunlukYedek | null = null) => kapanistaKaydet(Promise.resolve({ okuyucu: null, izleyici, otomatik, ortam: o, yedek: yedek ?? undefined } as never), o.yerelKok, 5_000)
  }
}
const olunca = (f: () => unknown): Promise<unknown> => vi.waitFor(f, { timeout: 15_000, interval: 20 })

describe('otomatik temizlik programda (F5-34)', { timeout: 60_000 }, () => {
  it('Bitti: günlük yedeği alan bilgisayar, yedek tamamlanınca temizliyor; aynı gün ötekiler temizlemiyor; uyarı durumu temizliği beklemiyor', async () => {
    await baskalari(24)
    simdi = new Date(simdi.getTime() + 40 * GUN)
    await baskalari(25)
    const a = yedekci('A')
    await a.y.bak()
    expect(a.olaylar).toEqual(['tamamlandı', 'uyarı yok', 'temizlendi'])
    expect([a.temizlikler[0].durdu, a.temizlikler[0].atlananlar, nler()]).toEqual([undefined, [], aralik(16, 25)])
    const b = yedekci('B')
    await b.y.bak()
    await a.y.bak()
    expect([b.temizlikler, a.temizlikler.length]).toEqual([[], 1])
  })

  it('Bitti: yedek alınamadıysa hiçbir dosya silinmiyor', async () => {
    await baskalari(24)
    simdi = new Date(simdi.getTime() + 40 * GUN)
    await baskalari(25)
    webdav.kur(ag, { hata: (i, yol) => (i === 'writeFile' && yol.startsWith('yedekler/') ? 'EIO' : null) })
    const a = yedekci('A')
    await a.y.bak()
    expect([nler(), webdav.islemler.filter((i) => i.islem === 'unlink' && !i.yol.startsWith('yedekler/'))]).toEqual([aralik(1, 25), []])
  })

  it('Bitti: temizlik sürerken program kapanıyor: kapanış beklemiyor, kullanıcının değişikliği yazılıyor, silme duruyor; ertesi gün sürüyor', async () => {
    await baskalari(39)
    simdi = new Date(simdi.getTime() + 40 * GUN)
    await baskalari(40)
    const u = await kullanici('A')
    const { y, temizlikler } = yedekci('A')
    let silinen = 0
    webdav.kur(ag, { sonHata: (i, yol) => (i === 'unlink' && yol.startsWith('projeler/') && silinen++, null) })
    const suren = y.bak()
    await olunca(() => expect(silinen).toBeGreaterThan(2))
    await u.doz('5 mg')
    const t = performance.now()
    await u.kapan(y)
    expect(performance.now() - t).toBeLessThan(3000)
    const kapanista = silinen
    await suren
    expect(silinen - kapanista).toBeLessThanOrEqual(1) // o an silinmekte olan
    expect(nler().length).toBeGreaterThan(12)
    webdav.kapat()
    expect(temizlikler).toEqual([expect.objectContaining({ durdu: 'KAPANIS' })])
    unut()
    await new ProgramDurumuIzleyici(ortam('A'), 'hazır').denetle() // bekleyen kayıt gönderilir
    expect([await alan('doz'), cakismalariBul(await bolumuOku(proje(), 'genel')).cakisanlar]).toEqual(['5 mg', []])
    simdi = new Date(simdi.getTime() + GUN)
    await yedekci('B').y.bak()
    expect(nler()).toEqual(aralik(32, 41))
    expect(await alan('doz')).toBe('5 mg')
  })

  it('Temizlik sürerken kullanıcının kaydı ağa yazılıyor ve duruyor; açık kart hatasız okunuyor', async () => {
    await baskalari(39)
    simdi = new Date(simdi.getTime() + 40 * GUN)
    await baskalari(40)
    const u = await kullanici('A')
    webdav.kur(ag, { okumaMs: 5, yazmaMs: 5 })
    const { y, temizlikler } = yedekci('A')
    const suren = y.bak()
    await olunca(() => expect(nler().length).toBeLessThan(38))
    await u.doz('7 mg')
    await olunca(async () => expect(await alan('doz')).toBe('7 mg'))
    expect(nler().length).toBeGreaterThan(11) // temizlik hâlâ sürüyor
    expect(await projeKartiniGetir(ortam('B'), KIMLIK, new OtomatikKayit(izlenenKayit(ortam('B'), new ProgramDurumuIzleyici(ortam('B'), 'hazır'))))).toHaveProperty('dosyalar')
    await suren
    expect([temizlikler[0].durdu, await alan('doz'), cakismalariBul(await bolumuOku(proje(), 'genel')).cakisanlar]).toEqual([undefined, '7 mg', []])
    await u.kapan(y)
  })
})

describe('dayandığı kayıt temizlenmiş değişiklik (F5-34)', { timeout: 60_000 }, () => {
  beforeEach(() => baskalari(3)) // kart r3'ü gösteriyor
  // Ötekiler 40 gün çalıştı, bölüm temizlendi: r1–r15 artık yok.
  async function aradan(): Promise<void> {
    await baskalari(24)
    simdi = new Date(simdi.getTime() + 40 * GUN)
    await baskalari(25)
    await yedekci('B').y.bak()
    expect(nler()).toEqual(aralik(16, 25))
  }
  // Soru: doz ve farmasötik form; iki değer de duruyor. Geçmişteki giriş de kaybolmadı.
  async function soruluyor(o: VeriOrtami, deger: string): Promise<void> {
    await olunca(async () => expect(cakismalariBul(await bolumuOku(proje(), 'genel')).dalUclari).toHaveLength(1))
    const sorular = JSON.stringify(await cakismalariGetir(o, KIMLIK))
    expect([sorular.includes(deger), sorular.includes('Tablet')]).toEqual([true, true])
    await olunca(async () => expect((await gecmisiOku(proje(), 2026)).filter((g) => g.yeni === deger)).toHaveLength(1))
  }

  it('Bitti: 40 gün kapalı kalan bilgisayarın bekleyen değişikliği: gönderiliyor, farklı alanlar soruluyor, kaybolmuyor', async () => {
    const u = await kullanici('A')
    webdav.kur(ag, { hata: () => 'ENETUNREACH' })
    await u.doz('5 mg')
    await u.otomatik.hemenKaydet(KIMLIK, 'genel')
    await u.kapan()
    webdav.kapat()
    unut()
    await aradan()
    unut()
    const o = ortam('A')
    await new ProgramDurumuIzleyici(o, 'hazır').denetle()
    await soruluyor(o, '5 mg')
  })

  it.each(['kaydedince', 'kapanışta'])('Kart 40 gün açık kaldı, sonra değer girildi (%s): değişiklik saklanıyor ve soruluyor', async (ne) => {
    const u = await kullanici('A')
    await aradan()
    unut()
    const o = ortam('A')
    await u.doz('9 mg')
    if (ne === 'kaydedince') await u.otomatik.hemenKaydet(KIMLIK, 'genel')
    await u.kapan()
    unut()
    await new ProgramDurumuIzleyici(o, 'hazır').denetle()
    await soruluyor(o, '9 mg')
  })
})
