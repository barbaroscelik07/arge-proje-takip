import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { bekleyenleriListele, kayitYaz, VERI_SEMA_SURUMU } from '@arge/veri'
import { webdav } from '../../veri/test/yardimci/webdav'
import { KOPRU_KANALLARI, type KopruIslevi } from '../../../kullanici_programi/src/kopru'
import type { BaglantiDurumu } from '../../../kullanici_programi/src/main/baglantiAyari'
import { kapanistaKaydet, kopruyuKur, type Kurulum } from '../../../kullanici_programi/src/main/kurulum'
import { projeOku, sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'

// F2-63: Kapanış, kaydedilecek bir şey yoksa arkadaki ağ okumalarını beklemez; varsa eskisi gibi bekler ve kaydeder.
describe('kapanışın beklemesi (F2-63)', { timeout: 30_000 }, () => {
  let tmp: string
  let o: VeriOrtami
  let kurulum: Kurulum
  const isleyiciler = new Map<string, (...a: unknown[]) => Promise<unknown>>()
  const cagir = (ad: KopruIslevi, ...a: unknown[]): Promise<unknown> => isleyiciler.get(KOPRU_KANALLARI[ad])!(null, ...a)
  const kur = (baglanti: Promise<BaglantiDurumu>): Promise<Kurulum> => kopruyuKur({ handle: (kanal, f) => void isleyiciler.set(kanal, f as never) }, baglanti, o.yerelKok, { ozetlerDegisti: () => undefined })
  const suresi = async (is: Promise<unknown>): Promise<number> => {
    const basi = performance.now()
    await is
    return performance.now() - basi
  }

  beforeEach(async () => {
    sonKayitlariUnut()
    tmp = mkdtempSync(join(tmpdir(), 'arge-kapanis-'))
    o = { agYolu: join(tmp, 'ag'), yerelKok: join(tmp, 'yerel') }
    mkdirSync(o.agYolu)
    await yeniProje(o, 'Deneme')
    kurulum = await kur(Promise.resolve({ durum: 'hazır', agYolu: o.agYolu, soruldu: false }))
  })
  afterEach(async () => {
    webdav.kapat()
    await new Promise((r) => setTimeout(r, 1200)) // süren okumalar bitsin
    rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  })

  it('Bitti: düzenli denetim, özet denetimi ve kart okuması sürerken kapanış beklemiyor', async () => {
    webdav.kur(o.agYolu, { okumaMs: 1000 })
    void kurulum.izleyici.denetle()
    void kurulum.okuyucu!.projeyiDenetle('P-0001')
    void cagir('cakismalar', 'P-0001')
    void cagir('projeKarti', 'P-0001')
    await new Promise((r) => setTimeout(r, 50))
    expect(await suresi(kapanistaKaydet(Promise.resolve(kurulum), o.yerelKok))).toBeLessThan(300)
  })

  it('Yazılmakta olan özet bekleniyor: yarım dosya kalmıyor', async () => {
    const o2 = { ...o, yerelKok: join(tmp, 'baska') }
    const { ad, veri } = (await projeOku(o2, 'P-0001')).bolumler.genel.esas!
    await kayitYaz(join(o.agYolu, 'projeler', 'P-0001'), { sema: VERI_SEMA_SURUMU, bolum: 'genel', n: 2, dayanak: [ad], tarih: '2026-12-24T10:00:00.000Z', veri, degisenAlanlar: [] }) // özeti eskidi
    const ozetler = (): string[] => readdirSync(join(o.agYolu, 'ozetler'))
    webdav.kur(o.agYolu, { yazmaMs: 400 })
    void kurulum.okuyucu!.projeyiDenetle('P-0001')
    await vi.waitFor(() => expect(webdav.islemler.some((x) => x.islem === 'writeFile')).toBe(true))
    expect(ozetler()).toHaveLength(1)
    await kapanistaKaydet(Promise.resolve(kurulum), o.yerelKok)
    expect(ozetler()).toHaveLength(2)
  })

  it('Bitti: bağlantı hazırlanırken (ör. ağa ulaşılamıyor) kapanış beklemiyor; o sırada proje oluşturulmuşsa bekliyor', async () => {
    const bagli = (): Promise<BaglantiDurumu> => new Promise((r) => setTimeout(() => r({ durum: 'hazır', agYolu: o.agYolu, soruldu: false }), 1000))
    const k = kur(bagli())
    void cagir('programDurumu')
    expect(await suresi(kapanistaKaydet(k, o.yerelKok))).toBeLessThan(300)
    sonKayitlariUnut()
    const k2 = kur(bagli())
    const olusan = cagir('yeniProje', 'İkinci')
    await kapanistaKaydet(k2, o.yerelKok)
    // Bağlantı gelince istek ya tamamlanır ya da kapanış yüzünden reddedilir; yarım proje kalmaz
    expect(['oluşturuldu', 'geçersiz istek']).toContain(((await olusan) as { durum: string }).durum)
  })

  it('Kaydedilecek değişiklik varsa ağa yazılması bekleniyor; bekleyen kayıt gönderiliyorsa gönderim bitiyor', async () => {
    const yaz = async (doz: string): Promise<void> => {
      const kart = (await cagir('projeKarti', 'P-0001')) as { dosyalar: unknown }
      expect(await cagir('bilgiDegistir', { kimlik: 'P-0001', dosyalar: kart.dosyalar, islem: { tur: 'deger', bolum: 'genel', alan: 'doz', deger: doz } })).toMatchObject({ durum: 'alındı' })
    }
    webdav.kur(o.agYolu, { hata: (i) => (i === 'writeFile' ? 'EIO' : null) })
    await yaz('10 mg')
    await kurulum.otomatik!.hemenKaydet('P-0001', 'genel')
    const bekleyenler = async (): Promise<number> => (await bekleyenleriListele(join(o.yerelKok, 'bekleyen'))).bekleyenler.length
    expect(await bekleyenler()).toBe(1)
    webdav.kur(o.agYolu, { yazmaMs: 300 })
    void kurulum.izleyici.denetle() // gönderim
    await vi.waitFor(() => expect(webdav.islemler.some((x) => x.islem === 'writeFile')).toBe(true))
    await kapanistaKaydet(Promise.resolve(kurulum), o.yerelKok)
    expect(await bekleyenler()).toBe(0)
    webdav.kur(o.agYolu)
    const genel = (await projeOku({ ...o, yerelKok: join(tmp, 'baska') }, 'P-0001')).bolumler.genel.esas!.veri as { bilgiBolumleri: { genel: { alanlar: { doz: { deger: string } } } } }
    expect(genel.bilgiBolumleri.genel.alanlar.doz.deger).toBe('10 mg')
  })
})
