import { existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BAKIM_BOLUMU, bolumuOku, kayitYaz, klasorYapisiniKur, MILESTONE_BOLUMU, milestoneTanimiKur, VARSAYILAN_MILESTONE_TANIMI, VERI_SEMA_SURUMU, type BilgiDosyasiVerisi, type EsitlemeSonucu, type ProjeGorevleriVerisi } from '@arge/veri'
import { readFileSync } from 'node:fs'
import type { BaglantiDurumu } from '../../../kullanici_programi/src/main/baglantiAyari'
import { kapanistaKaydet, kopruyuKur } from '../../../kullanici_programi/src/main/kurulum'
import { OZET_URETME_ARALIGI_MS, OZET_YENILEME_ARALIGI_MS, OzetOkuyucu } from '../../../kullanici_programi/src/main/ozetOkuyucu'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { projeAyrintisiniGetir } from '../../../kullanici_programi/src/main/projelerEkraniVerisi'
import { kaydet, sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'

// F2-22: Özetlerin okunması.
const BOS_ESITLEME: EsitlemeSonucu = { agdanOkunanlar: [], yereldeBozuklar: [], silinenler: [], agdanOkunamayanlar: [] }

describe('özetlerin okunması (F2-22)', () => {
  let tmp: string
  let ortam: VeriOrtami

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-ozetokuma-'))
    const ag = join(tmp, 'ag')
    mkdirSync(ag)
    await klasorYapisiniKur(ag)
    ortam = { agYolu: ag, yerelKok: join(tmp, 'yerel') }
    for (let i = 0; i < 3; i++) await yeniProje(ortam) // P-0001 … P-0003, her biri özetiyle
  })

  afterEach(() => {
    vi.useRealTimers()
    rmSync(tmp, { recursive: true, force: true })
  })

  // Projenin ürün adını değiştirir (özeti de yeniden üretilir).
  async function urunAdi(kimlik: string, ad: string): Promise<void> {
    const s = await bolumuOku(join(ortam.agYolu, 'projeler', kimlik), 'genel')
    const v = structuredClone(s.esas!.kayit.veri) as BilgiDosyasiVerisi
    v.bilgiBolumleri.genel.alanlar.urun_adi.deger = ad
    expect((await kaydet(ortam, { kimlik, bolum: 'genel', dayanak: s.esas!.ad, veri: v })).durum).toBe('yazıldı')
  }
  const ozetDosyalari = (): string[] => readdirSync(join(ortam.agYolu, 'ozetler')).sort()
  const urunAdlari = (liste: { kimlik: string; ozet: unknown }[]) => liste.map((s) => [s.kimlik, (s.ozet as { urun_adi: unknown }).urun_adi])

  it('Bitti: açılışta liste ağ beklenmeden geliyor (yerel kopyadan)', async () => {
    await urunAdi('P-0002', 'Ürün B')
    await new OzetOkuyucu(ortam).yenile() // önceki oturum: yerel kopya oluştu
    // Ağa ulaşılamıyor ve eşitleme hiç bitmiyor: liste yine hemen geliyor
    renameSync(ortam.agYolu, `${ortam.agYolu}_kopuk`)
    const okuyucu = new OzetOkuyucu(ortam, { esitle: () => new Promise<EsitlemeSonucu>(() => {}) })
    expect(urunAdlari(await okuyucu.yereldenListe())).toEqual([
      ['P-0001', null],
      ['P-0002', 'Ürün B'],
      ['P-0003', null]
    ])
    // Yerel kopya hiç yoksa boş liste (hata yok)
    expect(await new OzetOkuyucu({ ...ortam, yerelKok: join(tmp, 'yok') }).yereldenListe()).toEqual([])
  })

  it('Bitti: yenilemede proje başına klasör listesi alınmıyor; yalnızca ozetler\\ listesi ve yeni adlı özetler', async () => {
    const guncelOku = vi.fn(async () => ({ yenidenUretildi: false }))
    const degisti = vi.fn()
    const okuyucu = new OzetOkuyucu(ortam, { guncelOku, degisti })
    await okuyucu.yenile()
    expect(degisti).toHaveBeenCalledTimes(1) // ilk eşitlemede üç özet okundu
    await urunAdi('P-0003', 'Ürün C') // başka bir program kaydetti, özeti yazdı
    // Proje klasörleri artık okunamıyor: yenileme bunlara bakmadığı için yine çalışıyor
    renameSync(join(ortam.agYolu, 'projeler'), join(ortam.agYolu, 'projeler_gizli'))
    const esitlemeler: EsitlemeSonucu[] = []
    const izleyen = new OzetOkuyucu(ortam, {
      guncelOku,
      degisti,
      esitle: async (ag, yerel) => {
        const { yerelKopyayiEsitle } = await import('@arge/veri')
        const e = await yerelKopyayiEsitle(ag, yerel)
        esitlemeler.push(e)
        return e
      }
    })
    expect(urunAdlari(await izleyen.yenile())).toEqual([
      ['P-0001', null],
      ['P-0002', null],
      ['P-0003', 'Ürün C']
    ])
    expect(esitlemeler[0].agdanOkunanlar).toHaveLength(1) // yalnızca yeni adlı özet dosyası okundu
    expect(esitlemeler[0].agdanOkunanlar[0]).toMatch(/^P-0003_r/)
    expect(guncelOku).not.toHaveBeenCalled() // F1-19a denetimi (proje klasörü listesi) yenilemede yok
    expect(degisti).toHaveBeenCalledTimes(2)
    // Değişiklik yoksa bildirim yok
    await izleyen.yenile()
    expect(degisti).toHaveBeenCalledTimes(2)
  })

  it('Bitti: açılış denetimi projeleri sırayla yapıyor; açılan proje hemen denetleniyor', async () => {
    const olaylar: string[] = []
    let calisan = 0
    let enFazla = 0
    const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms))
    const guncelOku = vi.fn(async (kimlik: string) => {
      calisan++
      enFazla = Math.max(enFazla, calisan)
      olaylar.push(`başla ${kimlik}`)
      await bekle(20)
      olaylar.push(`bitir ${kimlik}`)
      calisan--
      return { yenidenUretildi: false }
    })
    const okuyucu = new OzetOkuyucu(ortam, { guncelOku, esitle: async () => BOS_ESITLEME })
    await okuyucu.acilisDenetimi()
    expect(enFazla).toBe(1)
    expect(olaylar).toEqual(['başla P-0001', 'bitir P-0001', 'başla P-0002', 'bitir P-0002', 'başla P-0003', 'bitir P-0003'])
    // Açılan proje, sıradaki denetimleri beklemeden hemen denetleniyor
    olaylar.length = 0
    const acilis = okuyucu.acilisDenetimi()
    await bekle(5)
    await okuyucu.projeyiDenetle('P-0003')
    expect(olaylar.slice(0, 3)).toEqual(['başla P-0001', 'başla P-0003', 'bitir P-0001'])
    await acilis
  })

  it('Açılış denetimi gerçek veride eski özeti düzeltiyor ve listeyi yeniliyor; başlatma ekranı beklemiyor', async () => {
    // P-0001'e özeti güncellenmeden bir kayıt yazıldı (ör. kayıttan sonra program kapandı)
    const s = await bolumuOku(join(ortam.agYolu, 'projeler', 'P-0001'), 'genel')
    const v = structuredClone(s.esas!.kayit.veri) as BilgiDosyasiVerisi
    v.bilgiBolumleri.genel.alanlar.urun_adi.deger = 'Özeti eski kalan'
    await kayitYaz(join(ortam.agYolu, 'projeler', 'P-0001'), { sema: VERI_SEMA_SURUMU, bolum: 'genel', n: 2, dayanak: [s.esas!.ad], tarih: '2026-12-22T09:00:00.000Z', veri: v, degisenAlanlar: [] })
    const degisti = vi.fn()
    const okuyucu = new OzetOkuyucu(ortam, { degisti })
    await okuyucu.yenile()
    expect(urunAdlari(await okuyucu.yereldenListe())[0]).toEqual(['P-0001', null])
    await okuyucu.acilisDenetimi()
    expect(urunAdlari(await okuyucu.yereldenListe())[0]).toEqual(['P-0001', 'Özeti eski kalan'])
    expect(degisti).toHaveBeenCalledTimes(2)
  })

  it('F2-53: yeni kurulumda ozetler\\ klasörü henüz yokken de yenileme bildiriliyor (ağ durumu satırı boş kalmıyor)', async () => {
    const yenilendi = vi.fn()
    const bos = join(tmp, 'bos')
    mkdirSync(bos)
    expect(await new OzetOkuyucu({ ...ortam, agYolu: bos, yerelKok: join(tmp, 'y2') }, { yenilendi }).yenile()).toEqual([])
    expect(yenilendi).toHaveBeenCalledTimes(1)
    expect(readdirSync(bos)).toEqual([])
    await new OzetOkuyucu({ ...ortam, agYolu: join(tmp, 'olmayan'), yerelKok: join(tmp, 'y2') }, { yenilendi }).yenile()
    expect(yenilendi).toHaveBeenCalledTimes(1)
  })

  // F3-45 (RAP-29). Her satırda bilgisayar yenidir: listede daha önce hiçbir şey yoktu.
  it.each([
    ['klasör yok', () => rmSync(join(ortam.agYolu, 'ozetler'), { recursive: true })],
    ['klasör boş', () => ozetDosyalari().forEach((ad) => rmSync(join(ortam.agYolu, 'ozetler', ad)))],
    ['bir projenin özeti eksik', () => ozetDosyalari().filter((ad) => ad.startsWith('P-0002')).forEach((ad) => rmSync(join(ortam.agYolu, 'ozetler', ad)))]
  ])('Bitti (F3-45): özetler eksik (%s): açılışta proje kayıtlarından üretiliyor, bütün projeler listede; ikinci açılışta yeniden yazılmıyor', async (_ad, sil) => {
    await urunAdi('P-0002', 'Ürün B')
    sil()
    const yeni = { ...ortam, yerelKok: join(tmp, 'yeni') }
    const okuyucu = new OzetOkuyucu(yeni)
    await okuyucu.yenile()
    await okuyucu.acilisDenetimi()
    const beklenen = [['P-0001', null], ['P-0002', 'Ürün B'], ['P-0003', null]]
    expect(urunAdlari(await okuyucu.yereldenListe())).toEqual(beklenen)
    const once = ozetDosyalari()
    const baska = new OzetOkuyucu({ ...ortam, yerelKok: join(tmp, 'baska') })
    expect(urunAdlari(await baska.yenile())).toEqual(beklenen)
    await baska.acilisDenetimi()
    expect(ozetDosyalari()).toEqual(once)
  })

  it.each([['klasör silindi', true], ['klasörün içi boşaldı', false]])('F3-45: program açıkken %s: özetler yeniden üretiliyor; kısa sürede yinelenmiyor', async (_ad, klasorle) => {
    const okuyucu = new OzetOkuyucu(ortam)
    await okuyucu.yenile()
    await okuyucu.acilisDenetimi()
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() })
    const bosalt = (): void => (klasorle ? rmSync(join(ortam.agYolu, 'ozetler'), { recursive: true }) : ozetDosyalari().forEach((ad) => rmSync(join(ortam.agYolu, 'ozetler', ad))))
    const kimlikler = (): string[] => (existsSync(join(ortam.agYolu, 'ozetler')) ? [...new Set(ozetDosyalari().map((ad) => ad.slice(0, 6)))] : [])
    bosalt()
    await okuyucu.yenile()
    await new Promise((r) => setTimeout(r, 200))
    expect(kimlikler()).toEqual([])
    vi.setSystemTime(Date.now() + OZET_URETME_ARALIGI_MS)
    await okuyucu.yenile()
    await vi.waitFor(() => expect(kimlikler()).toEqual(['P-0001', 'P-0002', 'P-0003']), 5000)
    await vi.waitFor(async () => expect(await okuyucu.yenile()).toHaveLength(3), 5000)
  })

  it('F3-45: bakım açıkken klasör açılmıyor; projesiz ortak klasörde de açılmıyor', async () => {
    rmSync(join(ortam.agYolu, 'ozetler'), { recursive: true })
    await kayitYaz(join(ortam.agYolu, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n: 1, dayanak: [], tarih: '2026-12-28T09:00:00.000Z', veri: { acik: true }, degisenAlanlar: [] })
    await new OzetOkuyucu(ortam).acilisDenetimi()
    expect(existsSync(join(ortam.agYolu, 'ozetler'))).toBe(false)
    const bos = join(tmp, 'projesiz')
    mkdirSync(join(bos, 'projeler'), { recursive: true })
    await new OzetOkuyucu({ agYolu: bos, yerelKok: join(tmp, 'y3') }).acilisDenetimi()
    expect(readdirSync(bos)).toEqual(['projeler'])
  })

  it('F3-45: ortak klasör yerinde ama özetler okunamıyorsa bildiriliyor; klasör yokken bildirilmiyor', async () => {
    const [yenilendi, okunamadi] = [vi.fn(), vi.fn()]
    const okuyucu = new OzetOkuyucu(ortam, { yenilendi, okunamadi })
    renameSync(join(ortam.agYolu, 'ozetler'), join(ortam.agYolu, 'x'))
    writeFileSync(join(ortam.agYolu, 'ozetler'), '') // listelenemez
    await okuyucu.yenile()
    expect([yenilendi.mock.calls.length, okunamadi.mock.calls.length]).toEqual([0, 1])
    rmSync(join(ortam.agYolu, 'ozetler'))
    await okuyucu.yenile()
    expect([yenilendi.mock.calls.length, okunamadi.mock.calls.length]).toEqual([1, 1])
  })

  it('F2-26: başarılı yenileme bildiriliyor (menüdeki "N sn önce yenilendi"); ağa ulaşılamazsa bildirilmiyor', async () => {
    const yenilendi = vi.fn()
    const okuyucu = new OzetOkuyucu(ortam, { yenilendi })
    await okuyucu.yenile()
    expect(yenilendi).toHaveBeenCalledTimes(1)
    renameSync(ortam.agYolu, `${ortam.agYolu}_x`)
    await okuyucu.yenile()
    expect(yenilendi).toHaveBeenCalledTimes(1)
  })

  it('Düzenli yenileme varsayılan 15 saniyede bir; durdurulunca duruyor', async () => {
    vi.useFakeTimers()
    const esitle = vi.fn(async () => BOS_ESITLEME)
    const okuyucu = new OzetOkuyucu(ortam, { esitle, guncelOku: async () => ({ yenidenUretildi: false }) })
    expect(OZET_YENILEME_ARALIGI_MS).toBe(15_000)
    // Sahte saat gerçek disk okumasını beklemez: yerel liste diskten okunursa yavaş bilgisayarda ilk yenileme bitmeden
    // ikincisi başlar ve onunla birleşir. Bu testte yalnızca zamanlama denendiği için liste diskten okunmaz.
    vi.spyOn(okuyucu, 'yereldenListe').mockResolvedValue([])
    okuyucu.baslat()
    await vi.advanceTimersByTimeAsync(0)
    expect(esitle).toHaveBeenCalledTimes(1) // açılıştaki yenileme
    await vi.advanceTimersByTimeAsync(15_000)
    expect(esitle).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(15_000)
    expect(esitle).toHaveBeenCalledTimes(3)
    okuyucu.durdur()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(esitle).toHaveBeenCalledTimes(3)
  })

  it('RET 1 (A2): köprü bağlantı ayarının ağ denetimini beklemeden kuruluyor; ağ denetimi hiç bitmezken yerel liste geliyor', async () => {
    await urunAdi('P-0001', 'Ürün A')
    await new OzetOkuyucu(ortam).yenile() // önceki oturumun yerel kopyası
    const kanallar = new Map<string, (olay: unknown, ...a: unknown[]) => Promise<unknown>>()
    let bitir: (b: BaglantiDurumu) => void = () => {}
    const baglanti = new Promise<BaglantiDurumu>((r) => (bitir = r)) // ağ denetimi bitmiyor
    writeFileSync(join(ortam.yerelKok, 'klasor_kimligi.json'), JSON.stringify({ kimlikler: ['klasor_kimligi_r1_00000001.dat'], yollar: [ortam.agYolu.toLowerCase()] })) // F4-16: önceki oturum bu yola bağlanmıştı
    const kurulum = kopruyuKur({ handle: (k, f) => kanallar.set(k, f as never) }, baglanti, ortam.yerelKok, { ozetlerDegisti: () => {} }, undefined, Promise.resolve(ortam.agYolu)) // yol ayar dosyasından, ağ beklenmeden
    const liste = (await kanallar.get('arge:ozetler')!({})) as { kimlik: string; ozet: unknown }[]
    expect(urunAdlari(liste)).toEqual([
      ['P-0001', 'Ürün A'],
      ['P-0002', null],
      ['P-0003', null]
    ])
    // Ağ yoluna gereken işlevler bağlantıyı bekliyor
    let okundu = false
    const okuma = kanallar.get('arge:proje-oku')!({}, 'P-0001').then(() => (okundu = true))
    await new Promise((r) => setTimeout(r, 30))
    expect(okundu).toBe(false)
    bitir({ durum: 'hazır', agYolu: ortam.agYolu, soruldu: false })
    expect(((await okuma) as unknown) === true).toBe(true)
    expect((await kurulum).okuyucu).toBeInstanceOf(OzetOkuyucu)
    expect(await kanallar.get('arge:baglanti-durumu')!({})).toBe('hazır')
    // Ana süreç pencereyi kurulumu beklemeden açıyor (bağlantı ayarı beklenmiyor)
    const ana = readFileSync(join(__dirname, '../../../kullanici_programi/src/main/index.ts'), 'utf8').replace(/\r\n/g, '\n') // Windows'ta CRLF
    expect(ana).not.toMatch(/await baglanti|await kurulum/)
    expect(ana.indexOf('const pencere = pencereAc()')).toBeGreaterThan(0)
    expect(ana.indexOf('const pencere = pencereAc()')).toBeLessThan(ana.indexOf('baglantiAyariniHazirla(programKlasoru'))
  })
})

// F2-16f: özetin Milestone tanımı programda (gerçek dosyalarla). Yazan yollar: kayıttan sonraki özet (ozetiYenile) ve
// güncellik denetimi (OzetOkuyucu).
describe('özetin Milestone tanımı programda (F2-16f)', () => {
  let tmp: string
  let ortam: VeriOrtami
  let sistem: string
  let r1: string

  beforeEach(async () => {
    sonKayitlariUnut()
    tmp = mkdtempSync(join(tmpdir(), 'arge-ozet-ms-'))
    const ag = join(tmp, 'ag')
    mkdirSync(ag)
    await klasorYapisiniKur(ag)
    ortam = { agYolu: ag, yerelKok: join(tmp, 'yerel') }
    sistem = join(ag, 'sistem')
    r1 = ((await milestoneTanimiKur(ag)) as { ad: string }).ad
    for (let i = 0; i < 2; i++) await yeniProje(ortam)
    await gorevBitir('P-0001')
  })
  afterEach(() => rmSync(tmp, { recursive: true, force: true }))

  // Görev 11 biter (varsayılan tanımda hiçbir adıma bağlı değil)
  async function gorevBitir(kimlik: string): Promise<void> {
    const s = await bolumuOku(join(ortam.agYolu, 'projeler', kimlik), 'gorevler')
    const v = structuredClone(s.esas!.kayit.veri) as ProjeGorevleriVerisi
    v.gorevler['11'] = { ...v.gorevler['11'], durum: v.gorevler['11'].durum === 'Tamamlandı' ? 'Devam ediyor' : 'Tamamlandı' }
    expect((await kaydet(ortam, { kimlik, bolum: 'gorevler', dayanak: s.esas!.ad, veri: v })).durum).toBe('yazıldı')
  }
  const yaz = (bolum: string, n: number, dayanak: string[], veri: unknown): Promise<string> => kayitYaz(sistem, { sema: VERI_SEMA_SURUMU, bolum, n, dayanak, tarih: '2026-12-23T10:00:00.000Z', veri, degisenAlanlar: [] })
  // Yönetici 5. adımı görev 11'e bağlıyor
  const tanimDegisti = (): Promise<string> => yaz(MILESTONE_BOLUMU, 2, [r1], { ...VARSAYILAN_MILESTONE_TANIMI, adimlar: VARSAYILAN_MILESTONE_TANIMI.adimlar.map((a) => (a.no === 5 ? { ...a, gorevler: [11] } : a)) })
  const pm = async (kimlik = 'P-0001'): Promise<number | null> => {
    const v = (await bolumuOku(join(ortam.agYolu, 'ozetler'), kimlik)).esas!.kayit.veri as { ozet: { pm_ilerlemesi: { tamamlanan: number } | null } }
    return v.ozet.pm_ilerlemesi?.tamamlanan ?? null
  }
  const ozetDosyalari = (): string[] => readdirSync(join(ortam.agYolu, 'ozetler')).sort()

  it('Bitti: tanım değişince açılan projenin özeti hemen, ötekiler açılış denetiminde yenileniyor; proje kartının fazlarıyla aynı', async () => {
    const degisti = vi.fn()
    const okuyucu = new OzetOkuyucu(ortam, { degisti })
    await okuyucu.yenile()
    expect(await pm()).toBe(0)
    const r2 = await tanimDegisti()
    await okuyucu.projeyiDenetle('P-0001')
    expect(await pm()).toBe(1)
    const kart = (await projeAyrintisiniGetir(ortam, 'P-0001')) as { fazlar: { tamamlanan: number }[] }
    expect(kart.fazlar.reduce((t, f) => t + f.tamamlanan, 0)).toBe(1)
    expect(degisti).toHaveBeenCalledTimes(2)
    await okuyucu.acilisDenetimi()
    expect((await bolumuOku(join(ortam.agYolu, 'ozetler'), 'P-0002')).esas!.kayit.veri).toMatchObject({ milestone: r2 })
    const once = ozetDosyalari()
    await okuyucu.acilisDenetimi() // değişiklik yok: yazılmıyor
    expect(ozetDosyalari()).toEqual(once)
  })

  it('Kayıttan sonra yazılan özet: tanım okunamıyorsa PM boş ve işaretli; tanım gelince açılış denetiminde düzeliyor', async () => {
    const icerik = readFileSync(join(sistem, r1), 'utf8')
    writeFileSync(join(sistem, r1), '{') // kayıt var ama okunamıyor
    await gorevBitir('P-0001')
    expect((await bolumuOku(join(ortam.agYolu, 'ozetler'), 'P-0001')).esas!.kayit.veri).toMatchObject({ milestone: null, guncelDegil: true, ozet: { pm_ilerlemesi: null } })
    writeFileSync(join(sistem, r1), icerik)
    await new OzetOkuyucu(ortam).acilisDenetimi()
    expect((await bolumuOku(join(ortam.agYolu, 'ozetler'), 'P-0001')).esas!.kayit.veri).toMatchObject({ milestone: r1 })
    expect(await pm()).toBe(0)
  })

  it('(5) Program açıkken bakım: tanım bakımda değişiyor, ağa özet yazılmıyor; program bakımın bittiğini görünce özet kendiliğinden yenileniyor', async () => {
    const durumDegisti = vi.fn()
    const k = await kopruyuKur({ handle: () => undefined }, Promise.resolve({ durum: 'hazır', agYolu: ortam.agYolu } as BaglantiDurumu), ortam.yerelKok, { ozetlerDegisti: () => undefined, durumDegisti })
    await k.izleyici.denetle()
    const b = await yaz(BAKIM_BOLUMU, 1, [], { acik: true })
    await k.izleyici.denetle()
    expect(k.izleyici.durum().bakim).toBe('açık')
    await tanimDegisti()
    const once = ozetDosyalari()
    await k.okuyucu!.projeyiDenetle('P-0001')
    expect(ozetDosyalari()).toEqual(once)
    await yaz(BAKIM_BOLUMU, 2, [b], { acik: false })
    await k.izleyici.denetle()
    await vi.waitFor(async () => expect(await pm()).toBe(1), { timeout: 5000 })
    expect(durumDegisti).toHaveBeenCalled()
  })

  it('(1)(2) Kapanış: okuması süren denetim beklenmiyor ve özet yazmıyor (F2-63; yazılmakta olan özet: kapanisBeklemesi.test.ts); yeniden açılışta tamamlanıyor', async () => {
    await tanimDegisti()
    const once = ozetDosyalari()
    const okuyucu = new OzetOkuyucu(ortam)
    const suren = okuyucu.projeyiDenetle('P-0001')
    await kapanistaKaydet(Promise.resolve({ okuyucu, izleyici: new ProgramDurumuIzleyici(ortam, 'hazır'), otomatik: null, ortam }), ortam.yerelKok)
    await suren
    await okuyucu.acilisDenetimi()
    expect(ozetDosyalari()).toEqual(once)
    sonKayitlariUnut() // program yeniden açıldı
    await new OzetOkuyucu(ortam).acilisDenetimi()
    expect(await pm()).toBe(1)
    expect(ozetDosyalari().length).toBe(once.length + 2) // P-0001 ve P-0002
  })

  it('(4) Özet ağa yazılamıyor: hata yok, eski özet duruyor; düzelince sonraki denetimde yenileniyor', async () => {
    await tanimDegisti()
    const ozetler = join(ortam.agYolu, 'ozetler')
    const okuyucu = new OzetOkuyucu(ortam)
    renameSync(ozetler, `${ozetler}_x`)
    writeFileSync(ozetler, 'klasör değil')
    await okuyucu.projeyiDenetle('P-0001')
    rmSync(ozetler)
    renameSync(`${ozetler}_x`, ozetler)
    expect(await pm()).toBe(0)
    await okuyucu.projeyiDenetle('P-0001')
    expect(await pm()).toBe(1)
  })
})
