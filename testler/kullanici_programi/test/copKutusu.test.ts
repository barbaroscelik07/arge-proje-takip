import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { BAKIM_BOLUMU, bekleyenleriListele, bilgiAlaniDegeri, bolumuOku, cakismalariBul, copDurumu, COP_BOLUMU, gecmisiOku, kayitYaz, klasorYapisiniKur, ozetiOku, VERI_SEMA_SURUMU, type ProjeOzeti } from '@arge/veri'
import type { CopSonucu, OzetSatiri, ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { cakismalariGetir } from '../../../kullanici_programi/src/main/cakismalar'
import { kapanistaKaydet, kopruyuKur, type Kurulum } from '../../../kullanici_programi/src/main/kurulum'
import { bilgiDegistir, projeKartiniGetir } from '../../../kullanici_programi/src/main/projeKartiVerisi'
import { sonKayitlariUnut, veriIsleyicileri, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { oturumdaYazilanlariUnut } from '../../../kullanici_programi/src/main/yazilanKayitlar'
import { webdav } from '../../veri/test/yardimci/webdav'

// F3-23: Projelerin çöp kutusuna taşınması ve geri yüklenmesi; yol haritasındaki tablo ve DENETIM.md D13'ün altı durumu.
// Gerçek dosya işlemleriyle, geçici klasörde; ağ taklittir. Veriler uydurmadır.
const bekle = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))
const [P1, P2, P3] = ['P-0001', 'P-0002', 'P-0003']

describe('çöp kutusuna taşıma ve geri yükleme (F3-23)', { timeout: 60_000 }, () => {
  let tmp: string
  let ag: string
  const acik: [Kurulum, string][] = []

  interface Bilgisayar {
    k: Kurulum
    o: VeriOrtami
    yerel: string
    cop: (copte: boolean, ...kimlikler: string[]) => Promise<CopSonucu>
    liste: () => Promise<[string, string | null][]>
    kapat: (sure?: number) => Promise<void>
  }
  // Kendi yerel klasörü olan bir bilgisayar; programın kendi kurulumuyla.
  async function bilgisayar(ad: string): Promise<Bilgisayar> {
    const yerel = join(tmp, ad)
    const kanallar = new Map<string, (...a: unknown[]) => unknown>()
    const k = await kopruyuKur({ handle: (kanal, f) => void kanallar.set(kanal, f as never) }, Promise.resolve({ durum: 'hazır', agYolu: ag, soruldu: false }), yerel, { ozetlerDegisti: () => undefined })
    acik.push([k, yerel])
    return {
      k,
      o: k.ortam!,
      yerel,
      cop: (copte, ...kimlikler) => kanallar.get('arge:cop-kutusu')!(null, { kimlikler, copte }) as Promise<CopSonucu>,
      liste: async () => ((await kanallar.get('arge:ozetler')!(null)) as OzetSatiri[]).map((s) => [s.kimlik, (s.ozet as ProjeOzeti).copte]),
      kapat: (sure = 5000) => kapanistaKaydet(Promise.resolve(k), yerel, sure)
    }
  }
  const yenidenAc = async (ad: string): Promise<Bilgisayar> => {
    sonKayitlariUnut()
    oturumdaYazilanlariUnut()
    const b = await bilgisayar(ad)
    await b.k.izleyici.denetle()
    return b
  }

  let A: Bilgisayar
  beforeEach(async () => {
    sonKayitlariUnut()
    oturumdaYazilanlariUnut()
    tmp = mkdtempSync(join(tmpdir(), 'arge-cop-'))
    ag = join(tmp, 'ag')
    mkdirSync(ag)
    await klasorYapisiniKur(ag)
    for (const ad of ['Bir', 'İki', 'Üç']) await yeniProje({ agYolu: ag, yerelKok: join(tmp, 'kuran') }, ad)
    A = await bilgisayar('A')
    await A.k.okuyucu!.yenile()
  })
  afterEach(async () => {
    webdav.kapat()
    for (const [k, yerel] of acik.splice(0)) await kapanistaKaydet(Promise.resolve(k), yerel, 5000)
    await bekle(50)
    rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  })

  const klasor = (kimlik: string): string => join(ag, 'projeler', kimlik)
  const icerik = (kimlik: string): Record<string, string> => Object.fromEntries((readdirSync(klasor(kimlik), { recursive: true }) as string[]).filter((a) => a.endsWith('.dat')).map((a) => [a, readFileSync(join(klasor(kimlik), a), 'utf8')]))
  const agda = async (kimlik: string): Promise<boolean> => copDurumu(await bolumuOku(klasor(kimlik), COP_BOLUMU))?.copte ?? false
  const ozette = async (kimlik: string): Promise<string | null> => ((await ozetiOku(join(ag, 'ozetler'), kimlik)).ozet as ProjeOzeti).copte
  const bekleyenler = async (b: Bilgisayar): Promise<string[]> => (await bekleyenleriListele(join(b.yerel, 'bekleyen')).catch(() => ({ bekleyenler: [] }))).bekleyenler.map((x) => `${x.hedef}|${x.kayit.bolum}`)
  const gecmis = async (kimlik: string): Promise<unknown[]> => (await gecmisiOku(klasor(kimlik), new Date().getFullYear())).filter((g) => g.bolum === COP_BOLUMU).map((g) => (g.yeni as { copte: boolean }).copte)
  const bakim = async (acikMi: boolean): Promise<void> => {
    const s = await bolumuOku(join(ag, 'sistem'), BAKIM_BOLUMU)
    await kayitYaz(join(ag, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n: (s.esas?.kayit.n ?? 0) + 1, dayanak: s.esas === null ? [] : [s.esas.ad], tarih: new Date().toISOString(), veri: { acik: acikMi }, degisenAlanlar: [] })
  }
  const dozYaz = async (b: Bilgisayar, kimlik: string, deger: string): Promise<void> => {
    const { dosyalar } = (await projeKartiniGetir(b.o, kimlik, b.k.otomatik!)) as ProjeKartiVerisi
    expect(bilgiDegistir(b.k.otomatik!, { kimlik, dosyalar, islem: { tur: 'deger', bolum: 'genel', alan: 'doz', deger } }).durum).toBe('alındı')
  }
  const doz = async (kimlik: string): Promise<unknown> => bilgiAlaniDegeri((await bolumuOku(klasor(kimlik), 'genel')).esas!.kayit.veri, 'genel', 'doz')

  it('Bitti: proje çöpe taşındı: klasör ve dosyalar yerinde, yalnızca yeni kayıt yazıldı; özet ve liste hemen güncel; geçmişe yazıldı', async () => {
    const once = icerik(P1)
    const cop = readdirSync(join(ag, 'cop_kutusu'))
    expect(await A.cop(true, P1)).toEqual({ yapilan: [P1], yazilmayan: [] })
    const sonra = icerik(P1)
    for (const [ad, x] of Object.entries(once)) expect(sonra[ad]).toBe(x)
    expect(Object.keys(sonra).filter((a) => !(a in once)).map((a) => a.replace(/_r\d+_.*/, '')).sort()).toEqual([COP_BOLUMU, `gecmis_${new Date().getFullYear()}`])
    expect(readdirSync(join(ag, 'cop_kutusu'))).toEqual(cop)
    expect(await ozette(P1)).toMatch(/^\d{4}-/)
    expect((await A.liste()).map(([k, t]) => [k, t !== null])).toEqual([[P1, true], [P2, false], [P3, false]])
    expect(await gecmis(P1)).toEqual([true])
    const kayit = JSON.parse(sonra[Object.keys(sonra).find((a) => a.startsWith(COP_BOLUMU))!].trim().split('\n')[0]) as object
    expect(JSON.stringify(kayit)).not.toMatch(/ki[sş]i|bilgisayar|kullan/i)
  })

  it('Bitti: geri yüklendi: bütün bilgiler ve numara aynı; zaten istenen yerdeki proje yeniden yazılmıyor', async () => {
    const once = (await projeKartiniGetir(A.o, P1)) as ProjeKartiVerisi
    await A.cop(true, P1)
    const n = Object.keys(icerik(P1)).length
    expect(await A.cop(true, P1)).toEqual({ yapilan: [P1], yazilmayan: [] })
    expect(Object.keys(icerik(P1))).toHaveLength(n)
    expect(await A.cop(false, P1)).toEqual({ yapilan: [P1], yazilmayan: [] })
    expect(await agda(P1)).toBe(false)
    expect(await ozette(P1)).toBeNull()
    expect(((await projeKartiniGetir(A.o, P1)) as ProjeKartiVerisi).dosyalar).toEqual(once.dosyalar)
    expect(await gecmis(P1)).toEqual([true, false])
    expect(await A.cop(false, P2)).toEqual({ yapilan: [P2], yazilmayan: [] }) // hiç taşınmamış
    expect(existsSync(join(klasor(P2), COP_BOLUMU))).toBe(false)
    expect(Object.keys(icerik(P2)).some((a) => a.startsWith(COP_BOLUMU))).toBe(false)
  })

  it('Bitti: özet ile proje klasörü uyuşmuyor: proje klasöründeki kayıt geçerli, özet düzeliyor', async () => {
    await kayitYaz(klasor(P1), { sema: VERI_SEMA_SURUMU, bolum: COP_BOLUMU, n: 1, dayanak: [], tarih: '2026-12-24T16:10:00.000Z', veri: { cop: { copte: true, tarih: '2026-12-24T16:10:00.000Z' } }, degisenAlanlar: [] })
    expect(await ozette(P1)).toBeNull()
    await A.k.okuyucu!.projeyiDenetle(P1)
    expect(await ozette(P1)).toBe('2026-12-24T16:10:00.000Z')
    expect((await A.liste())[0][1]).toBe('2026-12-24T16:10:00.000Z')
  })

  it('Bitti: toplu taşımada biri yazılamadı: o proje yerinde kalıyor ve nedeniyle bildiriliyor, ötekiler taşınıyor', async () => {
    let bitir = (): void => undefined
    const is = A.k.otomatik!.saltOkunurken(P2, () => new Promise<void>((r) => (bitir = r))) // Excel'den aktarımı yazılıyor
    expect(await A.cop(true, P1, P2, P3, 'yanlış')).toEqual({ yapilan: [P1, P3], yazilmayan: [{ kimlik: P2, hata: 'AKTARILIYOR' }, { kimlik: 'yanlış', hata: 'GECERSIZ_PROJE' }] })
    bitir()
    await is
    expect([await agda(P1), await agda(P2), await agda(P3)]).toEqual([true, false, true])
    expect((await A.liste()).map(([, t]) => t !== null)).toEqual([true, false, true])
  })

  it('Bitti: çöpteki projede yazılmamış değişiklik var: değişiklik yazılıyor, proje çöpte kalıyor', async () => {
    const B = await bilgisayar('B')
    await dozYaz(A, P1, '10 mg') // 2 sn sonra yazılacak
    await A.cop(true, P1)
    await dozYaz(B, P2, '20 mg') // B'de kart açıkken A taşıdı
    await A.cop(true, P2)
    for (const b of [A, B]) for (const p of [P1, P2]) await b.k.otomatik!.hemenKaydet(p, 'genel')
    expect([await doz(P1), await doz(P2)]).toEqual(['10 mg', '20 mg'])
    expect([await agda(P1), await agda(P2)]).toEqual([true, true])
    expect(await ozette(P1)).not.toBeNull()
  })

  it('Bitti: biri taşırken öteki geri yükledi (6; dosyalar geç görünüyor): soru yok, geri yükleme geçerli; sonra yeniden taşınabiliyor', async () => {
    await A.cop(true, P1)
    await A.cop(false, P1)
    const B = await bilgisayar('B')
    await B.cop(true, P1)
    await A.k.okuyucu!.yenile()
    // Şimdi çöpte. B geri yüklerken, A henüz görmediği bu taşımanın yerine kendi taşımasını yazıyor.
    webdav.kur(ag, { gecListe: true })
    await Promise.all([B.cop(false, P1), A.cop(true, P1)])
    webdav.kapat()
    expect(await cakismalariGetir(A.o, P1)).toEqual([])
    const s = await bolumuOku(klasor(P1), COP_BOLUMU)
    expect([cakismalariBul(s).dalUclari, await agda(P1)]).toEqual([[], false])
    await A.k.okuyucu!.projeyiDenetle(P1)
    expect(await ozette(P1)).toBeNull()
    expect((await A.cop(true, P1)).yapilan).toEqual([P1])
    expect(await agda(P1)).toBe(true)
  })

  it('Birleşmemiş dal varken yapılan işlem geçerli: önce dal birleşiyor', async () => {
    const yaz = (n: number, dayanak: string[], copte: boolean): Promise<string> => kayitYaz(klasor(P1), { sema: VERI_SEMA_SURUMU, bolum: COP_BOLUMU, n, dayanak, tarih: `2026-12-24T16:1${n}:00.000Z`, veri: { cop: { copte, tarih: `2026-12-24T16:1${n}:00.000Z` } }, degisenAlanlar: [] })
    const r1 = await yaz(1, [], true)
    await yaz(3, [await yaz(2, [r1], false)], true)
    await yaz(2, [r1], false)
    expect(await agda(P1)).toBe(false)
    await A.cop(true, P1)
    expect(cakismalariBul(await bolumuOku(klasor(P1), COP_BOLUMU)).dalUclari).toEqual([])
    expect(await agda(P1)).toBe(true)
  })

  it('(6) İki bilgisayar aynı anda taşıdı (dosyalar geç görünüyor): tek işlem, soru yok', async () => {
    const B = await bilgisayar('B')
    webdav.kur(ag, { gecListe: true, yazmaMs: 10 })
    await Promise.all([A.cop(true, P1), B.cop(true, P1)])
    webdav.kapat()
    expect(await cakismalariGetir(A.o, P1)).toEqual([])
    expect(await agda(P1)).toBe(true)
    expect(cakismalariBul(await bolumuOku(klasor(P1), COP_BOLUMU)).dalUclari).toEqual([])
    const satirlar = (await veriIsleyicileri(A.o).gecmis!(P1)) as { satirlar: { sekme: string }[] }
    expect(satirlar.satirlar.filter((x) => x.sekme === 'Proje')).toHaveLength(1)
  })

  it('(1) Ağa yazılan kaydın yanıtı gelmeden program kesildi: yeniden açılınca proje çöpte, kayıt bir kez', async () => {
    webdav.kur(ag, { sonHata: (i, yol) => (i === 'writeFile' && yol.includes(COP_BOLUMU) ? 'ETIMEDOUT' : null) })
    await A.cop(true, P1)
    webdav.kapat()
    A.k.otomatik!.dur()
    const A2 = await yenidenAc('A')
    await A2.k.okuyucu!.yenile()
    expect(await bekleyenler(A2)).toEqual([])
    expect(await agda(P1)).toBe(true)
    expect(await cakismalariGetir(A2.o, P1)).toEqual([])
    expect((await A2.liste())[0][1]).not.toBeNull()
  })

  it('(2) Toplu taşıma sürerken program kapatıldı: başlamış proje yazılıyor, sonraki başlamıyor; yarım kayıt kalmıyor', async () => {
    webdav.kur(ag, { yazmaMs: 80 })
    const is = A.cop(true, P1, P2, P3)
    await vi.waitFor(() => expect(A.k.otomatik!.tutulanVeri(P1, COP_BOLUMU)).toBeDefined(), { interval: 1 })
    await A.kapat()
    const s = await is
    expect(s.yapilan).toContain(P1)
    expect(s.yazilmayan.at(-1)).toEqual({ kimlik: P3, hata: 'KAPANIS' })
    webdav.kapat()
    const A2 = await yenidenAc('A')
    expect(await bekleyenler(A2)).toEqual([])
    expect([await agda(P1), await agda(P3)]).toEqual([true, false])
    expect(await agda(P2)).toBe(s.yapilan.includes(P2))
  })

  it('(2) Bekleme süresi dolarsa süren taşıma bekleyen klasörüne yazılıyor, açılınca bir kez gönderiliyor', async () => {
    webdav.kur(ag, { yazmaMs: 1500 })
    void A.cop(true, P1)
    await vi.waitFor(() => expect(A.k.otomatik!.tutulanVeri(P1, COP_BOLUMU)).toBeDefined(), { interval: 1 })
    await A.kapat(50)
    await bekle(1700)
    webdav.kapat()
    const A2 = await yenidenAc('A')
    expect(await bekleyenler(A2)).toEqual([])
    expect(await agda(P1)).toBe(true)
    expect(await cakismalariGetir(A2.o, P1)).toEqual([])
    expect(await gecmis(P1)).toEqual([true])
  })

  it('(3) Art arda taşıma ve geri yükleme (ekran yenilenmeden, dosyalar geç görünüyor): son işlem geçerli', async () => {
    webdav.kur(ag, { gecListe: true })
    await Promise.all([A.cop(true, P1), A.cop(false, P1), A.cop(true, P2), A.cop(false, P2), A.cop(true, P2)])
    expect((await A.liste()).map(([, t]) => t !== null)).toEqual([false, true, false])
    webdav.kapat()
    expect([await agda(P1), await agda(P2)]).toEqual([false, true])
    for (const p of [P1, P2]) expect(cakismalariBul(await bolumuOku(klasor(p), COP_BOLUMU)).dalUclari).toEqual([])
  })

  it('Ağ yok: öteki kayıtlar gibi bekliyor, liste hemen güncel; ağ gelince bir kez yazılıyor, geçmişi de', async () => {
    await projeKartiniGetir(A.o, P1, A.k.otomatik!) // yerel kopyası var
    webdav.kur(ag, { hata: () => 'ENETUNREACH' })
    expect(await A.cop(true, P1)).toEqual({ yapilan: [P1], yazilmayan: [] })
    expect(await bekleyenler(A)).toEqual([`projeler/${P1}|${COP_BOLUMU}`])
    expect((await A.liste())[0][1]).not.toBeNull()
    webdav.kapat()
    await A.k.izleyici.denetle()
    expect([await bekleyenler(A), await agda(P1), await gecmis(P1)]).toEqual([[], true, [true]])
    expect(await ozette(P1)).not.toBeNull()
  })

  it('(3) Ağ yokken taşıma, geri yükleme ve yeniden taşıma: son işlem geçerli, ağ gelince de', async () => {
    for (const p of [P1, P2]) await projeKartiniGetir(A.o, p, A.k.otomatik!)
    webdav.kur(ag, { hata: () => 'ENETUNREACH' })
    for (const [copte, p] of [[true, P1], [false, P1], [true, P1], [true, P2], [false, P2]] as const) expect((await A.cop(copte, p)).yapilan).toEqual([p])
    expect((await A.liste()).map(([, t]) => t !== null)).toEqual([true, false, false])
    webdav.kapat()
    await A.k.izleyici.denetle()
    expect([await bekleyenler(A), await agda(P1), await agda(P2)]).toEqual([[], true, false])
    expect([await gecmis(P1), await gecmis(P2)]).toEqual([[true, false, true], [true, false]])
  })

  it('(4) Ağ yok ve yerel diske yazılamıyor: işlem bellekte bekliyor, ağ gelince bir kez yazılıyor', async () => {
    await projeKartiniGetir(A.o, P1, A.k.otomatik!)
    rmSync(join(A.yerel, 'bekleyen'), { recursive: true, force: true })
    writeFileSync(join(A.yerel, 'bekleyen'), '') // klasörün yerinde dosya: hiçbir şey yazılamaz
    webdav.kur(ag, { hata: () => 'ENETUNREACH' })
    expect((await A.cop(true, P1)).yapilan).toEqual([P1])
    expect(A.k.izleyici.durum().yerelDiskHatasi).not.toBeNull()
    webdav.kapat()
    rmSync(join(A.yerel, 'bekleyen'))
    await A.k.izleyici.denetle()
    expect([await bekleyenler(A), await agda(P1), await gecmis(P1)]).toEqual([[], true, [true]])
  })

  it('(5) Bakım açık ya da işlem sürerken açıldı: proje yerinde kalıyor, programda beklemiyor; bakım bitince taşınabiliyor', async () => {
    await bakim(true)
    expect(await A.cop(true, P1, P2)).toEqual({ yapilan: [], yazilmayan: [{ kimlik: P1, hata: 'BAKIM' }, { kimlik: P2, hata: 'BAKIM' }] })
    expect((await A.liste()).map(([, t]) => t)).toEqual([null, null, null])
    expect([A.k.otomatik!.bekleyenDegisiklikVar(), await bekleyenler(A), await agda(P1)]).toEqual([false, [], false])
    await bakim(false)
    expect((await A.cop(true, P1)).yapilan).toEqual([P1])
    expect(await gecmis(P1)).toEqual([true])
  })
})
