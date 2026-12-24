import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ProjeOzeti } from '@arge/veri'
import { KOPRU_KANALLARI, type ArayuzYeniProjeSonucu, type ArgeKopru, type KartIslemi, type ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'

// DENETIM.md I5 (MIM-82): Boş ortak klasör ve boş yerel klasörle ilk kullanım. Klasörleri test kurmaz; program kendi
// başlangıç dosyasından (src/main/index.ts) açılır. Yalnızca Electron'un kendisi ve yerel klasörün sabit yolu taklittir.
const e = vi.hoisted(() => ({
  yerel: '',
  program: '',
  secilen: '',
  soru: 0,
  cikis: 0,
  ikinciBaslatma: false,
  ilk: true, // program bu bilgisayarda ilk kez mi başlatıldı (F2-63)
  acilan: 0, // açılan pencereler
  one: 0, // pencerenin öne getirilmesi
  uygulama: new Map<string, (olay?: unknown) => void>(),
  menu: [] as string[],
  kanallar: new Map<string, (olay: unknown, ...a: unknown[]) => unknown>(),
  pencere: new Map<string, (olay?: unknown) => void>()
}))
vi.mock('electron', () => {
  class BrowserWindow {
    static getAllWindows = (): unknown[] => (e.ikinciBaslatma ? [new BrowserWindow(false)] : [])
    constructor(yeni: unknown = true) {
      if (yeni !== false) e.acilan++
    }
    isMinimized = (): boolean => true
    restore = (): void => void e.one++
    focus = (): void => void e.one++
    isVisible = (): boolean => true
    on = (ad: string, f: () => void): void => void e.pencere.set(ad, f)
    once = this.on
    show = (): void => undefined
    loadFile = async (): Promise<void> => undefined
  }
  return {
    app: { isPackaged: false, getAppPath: () => e.program, on: (ad: string, f: () => void) => void e.uygulama.set(ad, f), requestSingleInstanceLock: () => e.ilk, whenReady: async () => void e.menu.push('hazır'), quit: () => void e.cikis++ },
    BrowserWindow,
    dialog: { showOpenDialog: async () => (e.soru++, { canceled: false, filePaths: [e.secilen] }) },
    ipcMain: { handle: (kanal: string, f: () => unknown) => e.kanallar.set(kanal, f) },
    Menu: { setApplicationMenu: (m: unknown) => void e.menu.push(m === null ? 'menü yok' : 'menü') },
    shell: {}
  }
})
vi.mock('../../../kullanici_programi/src/main/baglantiAyari', async (asil) => ({ ...(await asil<object>()), YEREL_KOK: e.yerel }))

describe('boş ortak klasör ve boş yerel klasörle ilk kullanım (DENETIM.md I5)', () => {
  let tmp: string
  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-ilk-'))
    Object.assign(e, { yerel: join(tmp, 'yerel'), program: join(tmp, 'program'), secilen: join(tmp, 'Ortak Klasör Ü'), soru: 0, cikis: 0, ilk: true, ikinciBaslatma: false, acilan: 0, one: 0, menu: [] })
    for (const k of [e.yerel, e.program, e.secilen]) mkdirSync(k)
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] }) // düzenli yenilemeler test bitince sürmesin
  })
  afterEach(() => {
    vi.useRealTimers()
    rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  })

  // Program her açılışta sıfırdan yüklenir (bellekte önceki açılıştan bir şey kalmaz).
  const ac = async (): Promise<ArgeKopru> => {
    e.kanallar.clear()
    e.pencere.clear()
    vi.resetModules()
    await import('../../../kullanici_programi/src/main/index')
    await vi.waitFor(() => expect(e.kanallar.size).toBe(Object.keys(KOPRU_KANALLARI).length))
    // Köprüden geçen değerler kopyalanır
    return Object.fromEntries(Object.entries(KOPRU_KANALLARI).map(([ad, kanal]) => [ad, async (...a: unknown[]) => structuredClone(await e.kanallar.get(kanal)!({}, ...structuredClone(a)))])) as unknown as ArgeKopru
  }
  const kapat = async (): Promise<void> => {
    const once = e.cikis
    e.pencere.get('close')!({ preventDefault: () => undefined })
    await vi.waitFor(() => expect(e.cikis).toBe(once + 1), { timeout: 20_000 })
  }
  const kart = async (arge: ArgeKopru, kimlik: string): Promise<ProjeKartiVerisi> => {
    const k = await arge.projeKarti(kimlik)
    if ('hata' in k) throw new Error(k.hata)
    return k
  }
  const doz = (k: ProjeKartiVerisi): unknown => k.bolumler.find((b) => b.kimlik === 'genel')!.alanlar.find((a) => a.kimlik === 'doz')!.deger

  it('Bitti (F2-63): kapanışta yeni pencere açılmıyor; kaydedilecek bir şey yokken hemen kapanıyor', async () => {
    await ac()
    const basi = performance.now()
    await kapat()
    expect(performance.now() - basi).toBeLessThan(1000)
    expect(e.acilan).toBe(1)
  })

  it('Bitti (F2-63): program açıkken yeniden başlatılınca ikinci pencere açılmıyor, açık pencere öne geliyor', async () => {
    e.ilk = false
    vi.resetModules()
    await import('../../../kullanici_programi/src/main/index')
    await new Promise((r) => setTimeout(r, 50))
    expect([e.acilan, e.cikis]).toEqual([0, 1])
    e.ilk = true
    await ac()
    e.ikinciBaslatma = true
    e.uygulama.get('second-instance')!()
    expect([e.acilan, e.one]).toEqual([1, 2])
    e.ikinciBaslatma = false
    await kapat()
  })

  it('bağlantı kur > ilk projeyi oluştur > alan, görev ve sipariş satırı değiştir > kapat > aç > değişiklikler yerinde', async () => {
    // 1. Bağlantı: yol bir kez soruluyor
    let arge = await ac()
    expect(e.menu).toEqual(['menü yok', 'hazır']) // F2-54: hazır menü, uygulama hazır olmadan kaldırıldı
    expect(await arge.baglantiDurumu()).toBe('hazır')
    expect(await arge.ozetler()).toEqual([])
    expect(readdirSync(e.secilen)).toEqual([]) // program açılırken ortak klasöre yazmıyor
    // 2. İlk proje
    const y = (await arge.yeniProje('Deneme Ürün')) as Extract<ArayuzYeniProjeSonucu, { durum: 'oluşturuldu' }>
    expect(y).toMatchObject({ durum: 'oluşturuldu', kimlik: 'P-0001' })
    expect((await arge.ozetler()).map((s) => [s.kimlik, (s.ozet as ProjeOzeti).urun_adi])).toEqual([['P-0001', 'Deneme Ürün']])
    // 3. Değişiklikler
    let { dosyalar } = await kart(arge, 'P-0001')
    const yap = async (islem: KartIslemi): Promise<void> => {
      const s = await arge.bilgiDegistir({ kimlik: 'P-0001', dosyalar, islem })
      if (s.durum !== 'alındı') throw new Error(s.hata)
      dosyalar = s.dosyalar
    }
    const yer = { tur: 'tedarik' } as const
    await yap({ tur: 'deger', bolum: 'genel', alan: 'doz', deger: '10 mg' })
    await yap({ tur: 'gorevAlani', gorev: '1', alan: 'gerceklesen_bitis', deger: '2026-12-01' })
    await yap({ tur: 'satirEkle', yer, satir: 'e0000001', sutun: 'malzeme', deger: 'Malzeme A' })
    await vi.waitFor(() => expect(readdirSync(join(e.secilen, 'projeler', 'P-0001')).filter((ad) => ad.startsWith('tedarik_r2_'))).toHaveLength(1), { timeout: 10_000, interval: 100 })
    await yap({ tur: 'satirDeger', yer, satir: 'e0000001', sutun: 'malzeme', deger: 'Malzeme B' }) // hemen ardından kapanıyor: ağa henüz yazılmadı
    // 4. Kapat, aç: yol yeniden sorulmuyor
    await kapat()
    arge = await ac()
    expect(await arge.baglantiDurumu()).toBe('hazır')
    expect(e.soru).toBe(1)
    // 5. Değişiklikler yerinde
    await vi.waitFor(async () => {
      const k = await kart(arge, 'P-0001')
      expect(doz(k)).toBe('10 mg')
      expect(k.gorevler.gruplar[0].gorevler[0]).toMatchObject({ durum: 'Tamamlandı', gerceklesenBitis: '2026-12-01' })
      expect(k.tedarik.satirlar).toEqual([expect.objectContaining({ malzeme: 'Malzeme B' })])
      expect(k.okunamayanVar).toBe(false)
      expect(k.milestone).not.toBeNull()
    }, { timeout: 10_000, interval: 200 })
    expect(await arge.cakismalar('P-0001')).toEqual([])
    const g = await arge.gecmis('P-0001')
    const metin = JSON.stringify(g)
    for (const x of ['10 mg', 'Malzeme A', 'Malzeme B']) expect(metin).toContain(x)
    expect((await arge.ozetler()).map((s) => s.kimlik)).toEqual(['P-0001'])
    expect(JSON.parse(readFileSync(join(e.program, 'baglanti.json'), 'utf8'))).toEqual({ agYolu: e.secilen })
    await kapat()
  }, 60_000)
})
