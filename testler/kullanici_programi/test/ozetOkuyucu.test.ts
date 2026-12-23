import { mkdirSync, mkdtempSync, renameSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { bolumuOku, kayitYaz, klasorYapisiniKur, VERI_SEMA_SURUMU, type BilgiDosyasiVerisi, type EsitlemeSonucu } from '@arge/veri'
import { readFileSync } from 'node:fs'
import type { BaglantiDurumu } from '../../../kullanici_programi/src/main/baglantiAyari'
import { kopruyuKur } from '../../../kullanici_programi/src/main/kurulum'
import { OZET_YENILEME_ARALIGI_MS, OzetOkuyucu } from '../../../kullanici_programi/src/main/ozetOkuyucu'
import { kaydet, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'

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
    const kurulum = kopruyuKur({ handle: (k, f) => kanallar.set(k, f as never) }, baglanti, ortam.yerelKok, { ozetlerDegisti: () => {} })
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
    expect(ana.indexOf('pencereAc()\n  void kurulum')).toBeGreaterThan(ana.indexOf('kopruyuKur('))
  })
})
