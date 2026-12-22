import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isDeepStrictEqual } from 'node:util'
import { bekleyenleriListele, bolumuOku, cakismalariBul, klasorYapisiniKur } from '@arge/veri'
import { kapanistaKaydet, type Kurulum } from '../../../kullanici_programi/src/main/kurulum'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { izlenenKayit, sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'

// F2-24 (DEN-110 (3), D6; MIM-55): Kapanış süren ağ kaydını en fazla bekleme süresi kadar bekler; süre dolarsa
// değişiklik yerel klasöre yazılır. Ağ klasörü altındaki dosya işlemleri yavaş (bekleme süresinden uzun) yanıt veren bir
// ağ gibi geciktirilir.

const { yavas } = vi.hoisted(() => ({ yavas: { kok: '', ms: 0, yalnizYazma: false, kalip: null as RegExp | null } }))
vi.mock('node:fs/promises', async (orijinal) => {
  const m = await orijinal<typeof import('node:fs/promises')>()
  const gecik = async (yol: unknown, yazma: boolean): Promise<void> => {
    const y = String(yol)
    if (yavas.ms > 0 && yavas.kok !== '' && y.startsWith(yavas.kok) && (yazma || !yavas.yalnizYazma) && (yavas.kalip === null || yavas.kalip.test(y))) await new Promise((r) => setTimeout(r, yavas.ms))
  }
  const sar =
    <A extends unknown[], R>(f: (...a: A) => Promise<R>, yazma = false) =>
    async (...a: A): Promise<R> => {
      await gecik(a[0], yazma)
      return f(...a)
    }
  const sarili = { ...m, readdir: sar(m.readdir), readFile: sar(m.readFile), writeFile: sar(m.writeFile, true), open: sar(m.open, true), stat: sar(m.stat), mkdir: sar(m.mkdir, true) }
  return { ...sarili, default: sarili }
})

const YAVAS_MS = 1500
const KAPANIS_MS = 400
const SIRA_MS = 300 // sıra denemesinde ağ işlemlerinin süresi (kapanış süresinden kısa ama kapanış anında sürüyor)
const bekle = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

describe('kapanış, ağ yavaş yanıt verirken (DEN-110 (3))', () => {
  let tmp: string
  let ortam: VeriOrtami

  beforeEach(async () => {
    sonKayitlariUnut()
    yavas.ms = 0
    yavas.yalnizYazma = false
    yavas.kalip = null
    tmp = mkdtempSync(join(tmpdir(), 'arge-yavas-'))
    const ag = join(tmp, 'ag')
    mkdirSync(ag)
    await klasorYapisiniKur(ag)
    let saat = Date.parse('2026-12-22T09:00:00.000Z')
    ortam = { agYolu: ag, yerelKok: join(tmp, 'yerel'), simdi: () => new Date((saat += 1000)) }
    await yeniProje(ortam)
    yavas.kok = ag
  })

  afterEach(async () => {
    yavas.ms = 0
    await bekle(YAVAS_MS * 4) // süren ağ işleri bitsin
    rmSync(tmp, { recursive: true, force: true })
  })

  it('ağ okumaları bekleme süresinden uzun sürerken değişiklik ve geçmişi bekleyen\\ klasöründe (süren ağ kaydı en fazla bekleme süresi kadar bekleniyor)', async () => {
    const klasor = join(ortam.agYolu, 'projeler', 'P-0001')
    const kayit = izlenenKayit(ortam)
    // Başlangıç değerleri (ağ hızlıyken); yerel kopyada da var
    const e0 = (await bolumuOku(klasor, 'tedarik')).esas!.ad
    const e = (await kayit.kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: e0, veri: { a: 'A0' } })) as { ad: string }
    const oto = new OtomatikKayit({ ...kayit, gecikme: 10, yenidenDeneme: 10_000 })
    yavas.ms = YAVAS_MS // ağ artık yavaş
    oto.degisiklik({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: e.ad, onceki: { a: 'A0' }, veri: { a: 'A1' } })
    await bekle(50) // otomatik kayıt başladı, ağın yanıtını bekliyor
    const kurulum = Promise.resolve({ okuyucu: null, izleyici: new ProgramDurumuIzleyici(ortam, 'hazır'), otomatik: oto, ortam } satisfies Kurulum)
    const t0 = Date.now()
    await kapanistaKaydet(kurulum, ortam.yerelKok, KAPANIS_MS)
    expect(Date.now() - t0).toBeGreaterThanOrEqual(KAPANIS_MS - 20) // bekleme süresi doldu (ağ kaydı bitmedi)
    expect(Date.now() - t0).toBeLessThan(KAPANIS_MS + 500) // sonra yalnızca yerel yazma
    const b = (await bekleyenleriListele(join(ortam.yerelKok, 'bekleyen'))).bekleyenler
    expect(b.filter((x) => x.kayit.bolum === 'tedarik').map((x) => x.kayit)).toMatchObject([{ dayanak: [e.ad], veri: { a: 'A1' } }])
    expect(b.flatMap((x) => x.ekler ?? []).filter((x) => x.kayit.bolum === 'gecmis_2026').map((x) => (x.kayit.veri as { girisler: { alan: string; onceki: unknown; yeni: unknown }[] }).girisler.at(-1))).toMatchObject([{ alan: 'a', onceki: 'A0', yeni: 'A1' }])
  })

  // Kapanışta sıra (MIM-50 (2)): ağda A1 kaydı sürerken A2 yazılıp program kapanınca A2 kalıyor.
  async function siraDenemesi(yalnizYazma: boolean): Promise<void> {
    const klasor = join(ortam.agYolu, 'projeler', 'P-0001')
    const bekleyen = join(ortam.yerelKok, 'bekleyen')
    const kayit = izlenenKayit(ortam)
    const e0 = (await bolumuOku(klasor, 'tedarik')).esas!.ad
    const e = (await kayit.kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: e0, veri: { a: 'A0' } })) as { ad: string }
    const oto = new OtomatikKayit({ ...kayit, gecikme: 10, yenidenDeneme: 60_000 })
    yavas.yalnizYazma = yalnizYazma
    yavas.ms = SIRA_MS
    oto.degisiklik({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: e.ad, onceki: { a: 'A0' }, veri: { a: 'A1' } })
    await bekle(60) // A1'in ağ kaydı sürüyor
    oto.degisiklik({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: e.ad, onceki: { a: 'A1' }, veri: { a: 'A2' } })
    const kurulum = Promise.resolve({ okuyucu: null, izleyici: new ProgramDurumuIzleyici(ortam, 'hazır'), otomatik: oto, ortam } satisfies Kurulum)
    await kapanistaKaydet(kurulum, ortam.yerelKok, KAPANIS_MS)
    // Kapanışta sırayla, her biri bir öncekinin üstüne ayrı kayıt (MIM-51): A2, A1'in üstüne. Bekleme süresi dolarken
    // A1'in veri kaydı ağa yazılmamışsa A1 de (birebir aynısı ya da kendisi) bekleyen\ klasöründe, A2'den önce; yazılmışsa
    // A2 ağdaki A1'in üstüne.
    const tedarik = (await bekleyenleriListele(bekleyen)).bekleyenler.filter((x) => x.kayit.bolum === 'tedarik')
    expect(tedarik.at(-1)!.kayit.veri).toEqual({ a: 'A2' })
    if (tedarik.length === 2) {
      expect(tedarik[0].kayit.veri).toEqual({ a: 'A1' })
      expect(tedarik[1].kayit.dayanak).toEqual([tedarik[0].ad])
    } else {
      expect(tedarik).toHaveLength(1)
      const agdaki = (await bolumuOku(klasor, 'tedarik')).kayitlar.get(tedarik[0].kayit.dayanak[0])
      expect(agdaki?.kayit.veri).toEqual({ a: 'A1' })
    }
    // Süren A1 kaydı bitsin (program henüz tamamen kapanmadı)
    for (let i = 0; i < 100 && oto.bekleyenDegisiklikVar(); i++) await bekle(50)
    await bekle(SIRA_MS * 10)
    yavas.ms = 0
    // Program yeniden açıldı: bekleyenler gönderiliyor
    sonKayitlariUnut()
    await new ProgramDurumuIzleyici(ortam, 'hazır').denetle()
    expect((await bekleyenleriListele(bekleyen)).bekleyenler).toEqual([])
    const s = await bolumuOku(klasor, 'tedarik')
    expect(cakismalariBul(s).dalUclari).toEqual([])
    expect(s.esas!.kayit.veri).toEqual({ a: 'A2' }) // A2 kaldı
  }

  it('MIM-50 (2): ağ okumaları yavaşken A1 kaydı sürüyor, A2 yazılıp program kapanıyor → A2 kalıyor (eski kayıt yazılmıyor)', async () => {
    await siraDenemesi(false)
  }, 30_000)

  it('MIM-50 (2): A1 ağa yazılırken (yazma aşamasında) A2 yazılıp program kapanıyor, A1 sonra ağa geçiyor → A2 kalıyor (sıra korunuyor)', async () => {
    await siraDenemesi(true)
    const s = await bolumuOku(join(ortam.agYolu, 'projeler', 'P-0001'), 'tedarik')
    expect([...s.kayitlar.values()].some((o) => isDeepStrictEqual(o.kayit.veri, { a: 'A1' }))).toBe(true) // A1 de ağda (eski kayıt)
  }, 30_000)

  // MIM-51: A1 ağa yazılmış, aynı kaydın geçmiş ve özet işleri sürerken kullanıcı değişikliği geri alıp programı kapatıyor.
  async function geriAlipKapat(onceki: unknown, ara: unknown): Promise<unknown> {
    const klasor = join(ortam.agYolu, 'projeler', 'P-0001')
    const kayit = izlenenKayit(ortam)
    const e0 = (await bolumuOku(klasor, 'tedarik')).esas!.ad
    const e = (await kayit.kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: e0, veri: onceki })) as { ad: string }
    const oto = new OtomatikKayit({ ...kayit, gecikme: 10, yenidenDeneme: 60_000 })
    yavas.kalip = /gecmis_|ozetler/ // yalnızca geçmiş ve özet işleri yavaş; veri kaydı hemen yazılıyor
    yavas.ms = SIRA_MS
    oto.degisiklik({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: e.ad, onceki, veri: ara })
    for (let i = 0; i < 100 && (await bolumuOku(klasor, 'tedarik')).esas!.ad === e.ad; i++) await bekle(10) // ara değerin kaydı yazılana kadar
    expect((await bolumuOku(klasor, 'tedarik')).esas!.kayit.veri).toEqual(ara) // ara değer ağa yazıldı
    expect(oto.bekleyenDegisiklikVar()).toBe(true) // geçmiş ve özet işleri sürüyor
    oto.degisiklik({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: e.ad, onceki: ara, veri: onceki }) // geri alındı
    const kurulum = Promise.resolve({ okuyucu: null, izleyici: new ProgramDurumuIzleyici(ortam, 'hazır'), otomatik: oto, ortam } satisfies Kurulum)
    await kapanistaKaydet(kurulum, ortam.yerelKok, KAPANIS_MS)
    for (let i = 0; i < 200 && oto.bekleyenDegisiklikVar(); i++) await bekle(50)
    await bekle(SIRA_MS * 4)
    yavas.ms = 0
    sonKayitlariUnut() // program yeniden açıldı
    await new ProgramDurumuIzleyici(ortam, 'hazır').denetle()
    expect((await bekleyenleriListele(join(ortam.yerelKok, 'bekleyen'))).bekleyenler).toEqual([])
    const s = await bolumuOku(klasor, 'tedarik')
    expect(cakismalariBul(s).dalUclari).toEqual([])
    return s.esas!.kayit.veri
  }

  it('MIM-51 · Bitti: A1 ağa yazılmış, geçmiş ve özet işleri sürerken A0\'a dönülüp program kapanınca A0 kalıyor', async () => {
    expect(await geriAlipKapat({ a: 'A0' }, { a: 'A1' })).toEqual({ a: 'A0' })
  }, 30_000)

  it('MIM-51 · Bitti: satır ekle (ağa yazıldı) → hemen sil ve program kapanıyor: satır geri gelmiyor', async () => {
    const bos = { a: 'A0', satirSirasi: [], satirlar: {} }
    const satirli = { a: 'A0', satirSirasi: ['r1'], satirlar: { r1: { x: 1 } } }
    expect(await geriAlipKapat(bos, satirli)).toEqual(bos)
  }, 30_000)
})
