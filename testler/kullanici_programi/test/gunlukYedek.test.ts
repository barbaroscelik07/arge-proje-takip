import { mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { BAKIM_BOLUMU, bilgiAlaniDegeri, bolumuOku, kayitYaz, klasorKimligiYaz, VERI_SEMA_SURUMU, yedekleriListele, yeniKlasorKimligi, type YedekUyarisi } from '@arge/veri'
import { GunlukYedek, YEDEK_BAKMA_ARALIGI_MS } from '../../../kullanici_programi/src/main/gunlukYedek'
import { kapanistaKaydet, kopruyuKur, type Kurulum } from '../../../kullanici_programi/src/main/kurulum'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { bilgiDegistir, projeKartiniGetir } from '../../../kullanici_programi/src/main/projeKartiVerisi'
import { izlenenKayit, sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import type { ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { webdav } from '../../veri/test/yardimci/webdav'

// F5-30, F5-31: Günlük yedeğin zamanı, uyarısı ve kapanışla ilişkisi (TASARIM.md "Günlük yedek" 1, 4, 5). Gerçek dosyalarla,
// geçici klasörde; adlar uydurmadır.
let tmp = ''
let ag = ''
let simdi = new Date()
let yedekler: GunlukYedek[] = []
let kurulumlar: { k: Kurulum; kok: string }[] = []
beforeEach(async () => {
  sonKayitlariUnut()
  tmp = mkdtempSync(join(tmpdir(), 'arge-gunluk-'))
  ag = join(tmp, 'ag')
  simdi = new Date(2026, 11, 28, 10)
  mkdirSync(ag)
  await yeniProje(ortam('kurucu'), 'Ürün X')
})
afterEach(async () => {
  webdav.kapat()
  vi.restoreAllMocks()
  yedekler.forEach((y) => y.durdur())
  for (const { k, kok } of kurulumlar) await kapanistaKaydet(Promise.resolve(k), kok, 3000)
  yedekler = []
  kurulumlar = []
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})
const ortam = (ad: string): VeriOrtami => ({ agYolu: ag, yerelKok: join(tmp, ad), simdi: () => simdi })
function program(o = ortam('A'), bekleme: () => number = () => 0) {
  const uyarilar: (YedekUyarisi | null)[] = []
  const denemeler: string[] = []
  const y = new GunlukYedek(o, { uyari: (u) => uyarilar.push(u), bekleme, bitti: (s) => denemeler.push(s.durum) })
  yedekler.push(y)
  return { o, y, uyarilar, denemeler }
}
const liste = async (klasor = ag) => (await yedekleriListele(klasor)).map((y) => [y.gun, y.gecerli])
const yedekte = (): string[] => readdirSync(join(ag, 'yedekler')).sort()
const olunca = (f: () => unknown): Promise<unknown> => vi.waitFor(f, { timeout: 15_000, interval: 20 })
const bakim = (acik: boolean, n: number, dayanak: string[] = []): Promise<string> => kayitYaz(join(ag, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n, dayanak, tarih: simdi.toISOString(), veri: { acik }, degisenAlanlar: [] })
const kimlik = (tarih: Date): Promise<void> => klasorKimligiYaz(ag, yeniKlasorKimligi(), tarih)

describe('günlük yedek: zamanı ve uyarısı (F5-30, F5-31)', { timeout: 60_000 }, () => {
  it('O günün yedeği yoksa alınıyor, varsa alınmıyor; ertesi gün yeniden alınıyor', async () => {
    const { y, uyarilar } = program()
    await y.bak()
    expect(await liste()).toEqual([['2026-12-28', true]])
    const once = yedekte()
    await y.bak()
    await program(ortam('B')).y.bak()
    expect(yedekte()).toEqual(once)
    simdi = new Date(2026, 11, 29, 0, 5)
    await y.bak()
    expect(await liste()).toEqual([['2026-12-29', true], ['2026-12-28', true]])
    expect(uyarilar).toEqual([null, null, null])
  })

  it('Yarım kalmış yedek varken yeniden alınıyor', async () => {
    writeFileSync(join(ag, 'yedekler', 'yedek_2026-12-28_0000000a_1.zip'), 'yarım')
    await program().y.bak()
    expect((await liste()).sort()).toEqual([['2026-12-28', false], ['2026-12-28', true]])
  })

  it('Rastgele beklerken başka bilgisayar aldıysa alınmıyor; ikisi birden aldıysa ikisi de geçerli', async () => {
    const yavas = program(ortam('A'), () => 400)
    const bakan = yavas.y.bak()
    await program(ortam('B')).y.bak()
    await bakan
    expect(await liste()).toEqual([['2026-12-28', true]])
    simdi = new Date(2026, 11, 29)
    await Promise.all([program(ortam('A')).y.bak(), program(ortam('B')).y.bak()])
    expect((await liste()).filter(([g]) => g === '2026-12-29')).toEqual([['2026-12-29', true], ['2026-12-29', true]])
  })

  it('Açılışta ve sonra saatte bir bakılıyor; durdurulunca bakılmıyor', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    try {
      const { y } = program()
      const bak = vi.spyOn(y, 'bak')
      y.baslat()
      y.baslat()
      expect(bak).toHaveBeenCalledTimes(1)
      vi.advanceTimersByTime(3 * YEDEK_BAKMA_ARALIGI_MS)
      expect(bak).toHaveBeenCalledTimes(4)
      y.durdur()
      vi.advanceTimersByTime(3 * YEDEK_BAKMA_ARALIGI_MS)
      y.baslat()
      expect(bak).toHaveBeenCalledTimes(4)
      await bak.mock.results[0].value
    } finally {
      vi.useRealTimers()
    }
  })

  it('Bitti: ağa yazılamıyor: 3 gün sonra uyarı çıkıyor, gün sayısı artıyor; alınınca kalkıyor. Alınırken uyarı görünmüyor', async () => {
    const { y, uyarilar } = program()
    await y.bak()
    webdav.kur(ag, { hata: (i, yol) => (i === 'writeFile' && yol.startsWith('yedekler/') ? 'EIO' : null) })
    for (const gun of [29, 30, 31, 33]) {
      simdi = new Date(2026, 11, gun, 9)
      await y.bak()
    }
    expect(uyarilar).toEqual([null, null, null, { gun: 3, son: '2026-12-28' }, { gun: 5, son: '2026-12-28' }])
    webdav.kapat()
    simdi = new Date(2027, 0, 20) // uzun tatilden sonra ilk açılış: yalnızca sonuç bildirilir
    const yeni = program(ortam('B'))
    await yeni.y.bak()
    await y.bak()
    expect([yeni.uyarilar, uyarilar.at(-1)]).toEqual([[null], null])
  })

  it('Bitti: hiç yedek yokken gün, ortak klasörün kimlik kaydından sayılıyor; liste okunamıyorsa uyarı kalkıyor', async () => {
    const { y, uyarilar } = program()
    webdav.kur(ag, { hata: (i) => (i === 'writeFile' ? 'EIO' : null) })
    webdav.kapat()
    await kimlik(new Date(2026, 11, 26))
    webdav.kur(ag, { hata: (i) => (i === 'writeFile' ? 'EIO' : null) })
    await y.bak()
    simdi = new Date(2026, 11, 30)
    await y.bak()
    webdav.kur(ag, { hata: () => 'ENETUNREACH' })
    await y.bak()
    expect(uyarilar).toEqual([null, { gun: 4, son: null }, null])
  })

  it('Program salt okunurken (bakım açık) yedek denenmiyor, uyarı yine çıkıyor; bakım bitince alınıyor', async () => {
    await kimlik(new Date(2026, 11, 20))
    const a = await bakim(true, 1)
    const { y, uyarilar, denemeler } = program()
    await y.bak()
    expect([yedekte(), denemeler, uyarilar]).toEqual([[], [], [{ gun: 8, son: null }]])
    await bakim(false, 2, [a])
    await y.bak()
    expect([await liste(), uyarilar.at(-1)]).toEqual([[['2026-12-28', true]], null])
  })

  it('Eskiler yalnızca yeni yedek tamamlanınca siliniyor', async () => {
    const eski = 'yedek_2026-12-20_0000000a_1.zip'
    writeFileSync(join(ag, 'yedekler', eski), 'yarım')
    webdav.kur(ag, { hata: (i, yol) => (i === 'writeFile' && yol.endsWith('.dat') ? 'EIO' : null) })
    await program().y.bak()
    expect(yedekte()).toContain(eski)
    webdav.kapat()
    await program().y.bak()
    expect(yedekte()).not.toContain(eski)
  })
})

describe('günlük yedek: kullanıcı ve kapanış beklemiyor (F5-30)', { timeout: 60_000 }, () => {
  async function kullanici(o: VeriOrtami) {
    const izleyici = new ProgramDurumuIzleyici(o, 'hazır')
    const otomatik = new OtomatikKayit({ ...izlenenKayit(o, izleyici), gecikme: 10, yenidenDeneme: 10 })
    const v = (await projeKartiniGetir(o, 'P-0001', otomatik)) as ProjeKartiVerisi
    const doz = (deger: string) => bilgiDegistir(otomatik, { kimlik: 'P-0001', dosyalar: v.dosyalar, islem: { tur: 'deger', bolum: 'genel', alan: 'doz', deger } }, simdi)
    return { izleyici, otomatik, doz, kapan: (yedek: GunlukYedek) => kapanistaKaydet(Promise.resolve({ okuyucu: null, izleyici, otomatik, ortam: o, yedek }), o.yerelKok, 5_000) }
  }
  const agdakiDoz = async (): Promise<unknown> => bilgiAlaniDegeri((await bolumuOku(join(ag, 'projeler', 'P-0001'), 'genel')).esas!.kayit.veri, 'genel', 'doz')

  it.each([['beklerken', 10_000, 0], ['okurken', 0, 40], ['zip yazılırken', 0, 0]])('Bitti: yedek sürerken (%s) program kapanıyor: kapanış beklemiyor, kullanıcının değişikliği yazılıyor, yedek geçerli sayılmıyor; sonraki açılışta alınıyor', async (ne, bekleme, okumaMs) => {
    const { o, y, uyarilar } = program(ortam('A'), () => bekleme)
    const u = await kullanici(o)
    let zipBirak: (() => void) | null = null
    webdav.kur(ag, { okumaMs })
    const asil = webdav.ayar
    if (ne === 'zip yazılırken') asil.sonHata = (i, yol) => (i === 'writeFile' && yol.endsWith('.zip') ? (zipBirak?.(), null) : null)
    const zipte = new Promise<void>((r) => (zipBirak = r))
    void y.bak()
    if (ne === 'zip yazılırken') await zipte
    else await new Promise((r) => setTimeout(r, 60))
    await u.doz('5 mg')
    const durdur = vi.spyOn(y, 'durdur')
    const t = performance.now()
    await u.kapan(y)
    expect(durdur).toHaveBeenCalled()
    expect(performance.now() - t).toBeLessThan(3000)
    webdav.kapat()
    await new Promise((r) => setTimeout(r, 300))
    expect(await liste()).not.toContainEqual(['2026-12-28', true])
    expect(uyarilar).toEqual([])
    sonKayitlariUnut()
    const yeni = program(ortam('A'))
    await new ProgramDurumuIzleyici(yeni.o, 'hazır').denetle() // bekleyen kayıt gönderilir
    expect(await agdakiDoz()).toBe('5 mg')
    await yeni.y.bak()
    expect(await liste()).toContainEqual(['2026-12-28', true])
  })

  it('Yedek alınırken kullanıcının kaydı ağa yazılıyor; yedek de geçerli', async () => {
    const { o, y } = program()
    const u = await kullanici(o)
    webdav.kur(ag, { okumaMs: 15 })
    const suren = y.bak()
    await u.doz('7 mg')
    await olunca(async () => expect(await agdakiDoz()).toBe('7 mg'))
    await suren
    webdav.kapat()
    expect(await liste()).toEqual([['2026-12-28', true]])
    await u.kapan(y)
  })
})

describe('günlük yedek: programda (F5-30, F5-31)', { timeout: 60_000 }, () => {
  async function ac(yol: string, kok = join(tmp, 'yerel')): Promise<Kurulum> {
    const k = await kopruyuKur({ handle: () => undefined }, Promise.resolve({ durum: 'hazır', agYolu: yol, soruldu: false }), kok, { ozetlerDegisti: () => undefined })
    kurulumlar.push({ k, kok })
    return k
  }

  it('Program açılınca yedek kendiliğinden alınıyor (5–60 sn sonra); ekrandaki durumda uyarı yok', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const k = await ac(ag)
    expect(await liste()).toEqual([])
    k.baslat!()
    await olunca(async () => expect((await liste()).map(([, g]) => g)).toEqual([true]))
    await olunca(() => expect(k.izleyici.durum().yedekUyarisi).toBeNull())
  })

  it('Yol başka bir ortak klasörü gösterince yedek durup yeni klasör için başlıyor; hiçbir yedek ötekinin klasörüne yazılmıyor', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const baska = join(tmp, 'baska_ag')
    mkdirSync(baska)
    await yeniProje({ agYolu: baska, yerelKok: join(tmp, 'k2') }, 'Başka ürün')
    await klasorKimligiYaz(baska, yeniKlasorKimligi())
    await kimlik(new Date())
    const k = await ac(ag)
    k.baslat!()
    const ilk = k.yedek
    renameSync(ag, `${ag}_eski`)
    renameSync(baska, ag)
    await k.izleyici.denetle()
    await olunca(() => expect(k.yedek).not.toBe(ilk))
    await olunca(async () => expect((await liste()).map(([, g]) => g)).toEqual([true]))
    expect(await liste(`${ag}_eski`)).toEqual([])
  })

  it('Ortak klasörün kimliği yazılamıyorsa (salt okunur) yedek alınmıyor', async () => {
    await bakim(true, 1)
    const k = await ac(ag)
    k.baslat!()
    expect([k.yedek ?? null, k.izleyici.durum().kimlikYok]).toEqual([null, true])
  })
})
