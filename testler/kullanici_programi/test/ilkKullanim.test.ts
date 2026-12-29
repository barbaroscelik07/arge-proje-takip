import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import type { ProjeOzeti } from '@arge/veri'
import { KOPRU_KANALLARI, type AktarimKutusu, type ArayuzYeniProjeSonucu, type ArgeKopru, type KartIslemi, type ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { webdav } from '../../veri/test/yardimci/webdav'
import { durumDosyasi, timelineDosyasi } from './yardimci/excel'

// DENETIM.md I5 (MIM-82): Boş ortak klasör ve boş yerel klasörle ilk kullanım. Klasörleri test kurmaz; program kendi
// başlangıç dosyasından (src/main/index.ts) açılır. Yalnızca Electron'un kendisi ve yerel klasörün sabit yolu taklittir.
const e = vi.hoisted(() => ({
  yerel: '',
  program: '',
  secilen: '',
  soru: 0,
  cikis: 0,
  yenidenAcilis: 0, // F4-40
  ikinciBaslatma: false,
  ilk: true, // program bu bilgisayarda ilk kez mi başlatıldı (F2-63)
  acilan: 0, // açılan pencereler
  one: 0, // pencerenin öne getirilmesi
  uygulama: new Map<string, (olay?: unknown) => void>(),
  menu: [] as string[],
  sayfa: (): unknown => null, // preload'un sorduğu sayfa numarası (F4-16)
  kanallar: new Map<string, (olay: unknown, ...a: unknown[]) => unknown>(),
  pencere: new Map<string, (olay?: unknown) => void>()
}))
vi.mock('electron', () => {
  class BrowserWindow {
    static getAllWindows = (): unknown[] => (e.ikinciBaslatma ? [new BrowserWindow(false)] : [])
    constructor(yeni: unknown = true) {
      if (yeni !== false) e.acilan++
    }
    isDestroyed = (): boolean => false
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
    app: { isPackaged: false, getAppPath: () => e.program, on: (ad: string, f: () => void) => void e.uygulama.set(ad, f), requestSingleInstanceLock: () => e.ilk, whenReady: async () => void e.menu.push('hazır'), quit: () => (e.uygulama.get('before-quit')?.({ preventDefault: () => void e.cikis-- }), void e.cikis++), relaunch: () => void e.yenidenAcilis++, getPath: () => e.program },
    BrowserWindow,
    dialog: { showOpenDialog: async () => (e.soru++, { canceled: false, filePaths: [e.secilen] }) },
    ipcMain: { handle: (kanal: string, f: () => unknown) => e.kanallar.set(kanal, f), on: (_kanal: string, f: (olay: { returnValue: unknown }) => void) => void (e.sayfa = () => { const o = { returnValue: null as unknown }; f(o); return o.returnValue }) },
    Menu: { setApplicationMenu: (m: unknown) => void e.menu.push(m === null ? 'menü yok' : 'menü') },
    shell: {}
  }
})
vi.mock('../../../kullanici_programi/src/main/baglantiAyari', async (asil) => ({
  ...(await asil<object>()),
  get YEREL_KOK() {
    return e.yerel // her testte ayrı klasör (taklit bir kez kurulur)
  }
}))

describe('boş ortak klasör ve boş yerel klasörle ilk kullanım (DENETIM.md I5)', () => {
  let tmp: string
  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-ilk-'))
    Object.assign(e, { yerel: join(tmp, 'yerel'), program: join(tmp, 'program'), secilen: join(tmp, 'Ortak Klasör Ü'), soru: 0, cikis: 0, yenidenAcilis: 0, ilk: true, ikinciBaslatma: false, acilan: 0, one: 0, menu: [] })
    for (const k of [e.yerel, e.program, e.secilen]) mkdirSync(k)
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] }) // düzenli yenilemeler test bitince sürmesin
  })
  afterEach(() => {
    webdav.kapat()
    vi.useRealTimers()
    rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  })

  // Program her açılışta sıfırdan yüklenir (bellekte önceki açılıştan bir şey kalmaz).
  // Boş ortak klasör sorulursa kullanılır (yanitla: false: test kendisi yanıtlar).
  const bosKlasoruKullan = async (arge: ArgeKopru): Promise<void> => {
    await vi.waitFor(async () => expect((await arge.klasorSorusu())?.tur).toBe('bos'))
    expect([readdirSync(e.secilen), readdirSync(e.program)]).toEqual([[], []]) // karar verilene kadar hiçbir şey yazılmadı
    await arge.klasorYanitla((await arge.klasorSorusu())!.no, { tur: 'bos' })
  }
  const ac = async (yanitla = true): Promise<ArgeKopru> => {
    e.kanallar.clear()
    e.pencere.clear()
    vi.resetModules()
    await import('../../../kullanici_programi/src/main/index')
    await vi.waitFor(() => expect(e.kanallar.size).toBe(Object.keys(KOPRU_KANALLARI).length))
    // Köprüden geçen değerler kopyalanır
    const arge = Object.fromEntries(Object.entries(KOPRU_KANALLARI).map(([ad, kanal]) => [ad, async (...a: unknown[]) => structuredClone(await e.kanallar.get(kanal)!({}, e.sayfa(), ...structuredClone(a)))])) as unknown as ArgeKopru
    if (yanitla && readdirSync(e.secilen).length === 0) await bosKlasoruKullan(arge)
    return arge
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

  it('F4-39: klasör sorusu açıkken program kapatılıyor: beklemeden kapanıyor, hiçbir şey yazılmıyor; sonraki açılışta yeniden soruluyor', async () => {
    for (let i = 0; i < 2; i++) {
      const arge = await ac(false)
      await vi.waitFor(async () => expect((await arge.klasorSorusu())?.tur).toBe('bos'))
      expect(await arge.ozetler()).toEqual([])
      const basi = performance.now()
      await kapat()
      expect(performance.now() - basi).toBeLessThan(1000)
      expect([readdirSync(e.secilen), readdirSync(e.program), readdirSync(e.yerel)]).toEqual([[], [], []])
    }
    expect(e.soru).toBe(2)
  })

  it('bağlantı kur > ilk projeyi oluştur > alan, görev ve sipariş satırı değiştir > kapat > aç > değişiklikler yerinde', async () => {
    // 1. Bağlantı: yol bir kez soruluyor; klasör boş olduğu için kullanılıp kullanılmayacağı da (F4-39)
    let arge = await ac(false)
    await bosKlasoruKullan(arge)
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

  it('F4-40: klasör değiştiriliyor: program kapanıp yeniden açılıyor, yeni klasöre bağlanıyor; eski klasöre dokunulmuyor', async () => {
    let arge = await ac()
    await arge.yeniProje('Eski Ürün')
    const [eski, yeni] = [e.secilen, join(tmp, 'Yeni Klasör')]
    mkdirSync(yeni)
    e.secilen = yeni
    const degisim = arge.klasorDegistir()
    await vi.waitFor(async () => expect((await arge.klasorSorusu())?.tur).toBe('bos'))
    await arge.klasorYanitla((await arge.klasorSorusu())!.no, { tur: 'bos' })
    await vi.waitFor(async () => expect(await arge.klasorSorusu()).toMatchObject({ tur: 'degistir', yol: yeni, projeSayisi: 0, bekleyen: 0 }), { timeout: 5000 })
    expect([readdirSync(yeni), await arge.ortakKlasor(), e.cikis]).toEqual([[], eski, 0])
    await arge.klasorYanitla((await arge.klasorSorusu())!.no, { tur: 'degistir' })
    expect(await degisim).toBe('değişti')
    await vi.waitFor(() => expect([e.cikis, e.yenidenAcilis]).toEqual([1, 1]), { timeout: 20_000 })
    for (const k of [e.program, e.yerel]) expect(JSON.parse(readFileSync(join(k, 'baglanti.json'), 'utf8'))).toEqual({ agYolu: yeni })
    arge = await ac(false)
    expect([await arge.baglantiDurumu(), await arge.ortakKlasor(), await arge.ozetler()]).toEqual(['hazır', yeni, []])
    expect(readdirSync(join(eski, 'projeler'))).toEqual(['P-0001'])
    await kapat()
    expect(e.yenidenAcilis).toBe(1) // olağan kapanışta yeniden açılmıyor
  }, 60_000)

  // F3-22: Excel'den aktarım, programın kendi başlangıç yolundan, boş ortak klasörde ve yavaş ağda. Excel dosyaları uydurmadır
  // ve yeri olmayan bilgiler de taşır; hücrelerin hepsinin okunduğu testler/raporlar/test/kayipsiz.test.ts'te denenir.
  describe('Excel\'den aktarım (F3-22)', { timeout: 120_000 }, () => {
    // Yavaş ağ: yeni dosya klasör listesinde 1,5 sn sonra görünür. Program yeniden açılana kadar listeler güncellenir
    // (gorunsun): bu testte düzenli yenileme (15 sn) çalışmadığı için açılıştaki ilk liste eksik kalırdı.
    const yavasAg = (): void => webdav.kur(e.secilen, { yazmaMs: 150, okumaMs: 20, gecListe: 1500 })
    const excel = (...p: string[]): string => join(tmp, 'excel', ...p)
    const timeline = (ad: string): Promise<string> => timelineDosyasi(excel(`Takip ${ad}.xlsx`), ad, { fazlalik: true })
    const durum = (ad: string): Promise<string> => durumDosyasi(excel(`${ad} durum.xlsx`), [ad], { fazlalik: true })
    // Dosyaları ekler, önizler ve hepsini önerilen seçeneklerle aktarmaya başlar.
    const basla = async (arge: ArgeKopru, dosyalar: [AktarimKutusu, string[]][], islem?: 'ekle'): Promise<void> => {
      let d = await arge.aktarimAc()
      for (const [kutu, yollar] of dosyalar) d = await arge.aktarimDosyaEkle(kutu, yollar)
      if (islem !== undefined) for (const s of d.satirlar) d = await arge.aktarimDegistir({ tur: 'islem', satir: s.kimlik, islem })
      expect(d.taninmayan).toEqual([])
      const o = await arge.aktarimOnizle()
      if (!('projeler' in o)) throw new Error(JSON.stringify(o))
      expect(await arge.aktarimBaslat(o.projeler.map((p) => p.kimlik))).toBe(true)
      await arge.aktarimKapat()
    }
    const sonuc = async (arge: ArgeKopru): Promise<string[][]> => {
      await vi.waitFor(async () => expect((await arge.programDurumu()).aktarim!.suruyor).toBe(false), { timeout: 60_000, interval: 50 })
      return (await arge.programDurumu()).aktarim!.satirlar.map((s) => [s.ad, s.durum, s.ayrinti])
    }
    const adlar = async (arge: ArgeKopru): Promise<unknown[]> => (await arge.ozetler()).map((s) => (s.ozet as ProjeOzeti).urun_adi).sort()
    const gorunen = async (arge: ArgeKopru): Promise<Record<string, unknown>> => {
      const l: Record<string, unknown> = {}
      for (const { kimlik } of await arge.ozetler()) {
        const { dosyalar, okunamayanVar, cakismaVar } = await kart(arge, kimlik)
        expect([kimlik, okunamayanVar, cakismaVar, await arge.cakismalar(kimlik)]).toEqual([kimlik, false, false, []])
        l[kimlik] = Object.fromEntries(Object.entries(dosyalar).map(([b, x]) => [b, x.veri]))
      }
      return l
    }
    // Program kapatılıp açılır: ekrandaki her bilgi aynı; aynı dosyalar yeniden eklenince yazılacak bir şey kalmamış.
    const kapatAcDenetle = async (arge: ArgeKopru, dosyalar: [AktarimKutusu, string[]][], projeler: string[]): Promise<void> => {
      const once = await gorunen(arge)
      await arge.aktarimBitir()
      await kapat()
      webdav.gorunsun()
      rmSync(e.yerel, { recursive: true, force: true }) // başka bir bilgisayar gibi: yalnızca ortak klasördekiler
      mkdirSync(e.yerel)
      const yeni = await ac()
      await vi.waitFor(async () => expect(await adlar(yeni)).toEqual(projeler), { timeout: 20_000, interval: 100 })
      expect(await gorunen(yeni)).toEqual(once)
      await basla(yeni, dosyalar, 'ekle')
      expect((await sonuc(yeni)).map((s) => s.slice(1))).toEqual(projeler.map(() => ['aktarildi', 'Yeni bilgi yoktu.']))
      expect(readdirSync(join(e.secilen, 'projeler'))).toHaveLength(projeler.length)
      await kapat()
    }

    it('Bitti: tek dosya; kapatıp açınca eksiksiz', async () => {
      yavasAg()
      const arge = await ac()
      expect(readdirSync(e.secilen)).toEqual([]) // ortak klasör tamamen boş
      const dosyalar: [AktarimKutusu, string[]][] = [['timeline', [await timeline('Alfa 10 mg')]]]
      await basla(arge, dosyalar)
      expect(await sonuc(arge)).toEqual([['Alfa 10 mg', 'aktarildi', expect.stringMatching(/^\d+ görev, \d+ tedarik satırı$/)]])
      expect(webdav.islemler.some((x) => x.islem === 'writeFile')).toBe(true) // yavaş ağ taklidi gerçekten kullanıldı
      const metin = JSON.stringify(await gorunen(arge))
      for (const x of ['P-UYDURMA-01', 'film kaplı tablet', '2026-01-05', '2027-06-30', 'Patent A', 'Bitmiş patent B', 'DMF-UYDURMA-001', 'DMF-UYDURMA-002', 'Üretici D', 'Referans Ürün A', 'Uydurma Impurity A', 'WS standart B', 'Yeni not', 'LOT-UYDURMA-1', 'LOT-UYDURMA-9', 'Sadece bir analiz kaldı', 'Şablonda olmayan iş', 'Raf Ömrü', 'Ek sayfadaki bilgi', 'Gantt notu', 'Tablonun altındaki not']) expect(metin).toContain(x)
      await kapatAcDenetle(arge, dosyalar, ['Alfa 10 mg'])
    })

    it('Bitti: aynı ürünün iki dosyası tek projeye aktarılıyor; kapatıp açınca eksiksiz', async () => {
      yavasAg()
      const arge = await ac()
      const dosyalar: [AktarimKutusu, string[]][] = [['timeline', [await timeline('Beta')]], ['durum', [await durum('Beta')]]]
      await basla(arge, dosyalar)
      expect((await sonuc(arge)).map((s) => s.slice(0, 2))).toEqual([['Beta', 'aktarildi']])
      const metin = JSON.stringify(await gorunen(arge))
      for (const x of ['P-UYDURMA-01', 'Yöntem metni', 'Tuz formu', 'Blister', 'Sınıf II', 'Deneme üretimi yapıldı', 'Stokta 3 kutu', '%99,8', 'Sayfanın altındaki not', 'Patent notu']) expect(metin).toContain(x)
      await kapatAcDenetle(arge, dosyalar, ['Beta'])
    })

    it('Bitti: klasörden toplu aktarım; kapatıp açınca hepsi eksiksiz', async () => {
      yavasAg()
      const arge = await ac()
      for (const ad of ['Alfa', 'Beta', 'Gama', 'Delta']) await timeline(ad)
      for (const ad of ['Beta', 'Delta', 'Epsilon']) await durum(ad)
      const dosyalar: [AktarimKutusu, string[]][] = [['timeline', [excel()]]]
      await basla(arge, dosyalar)
      const s = await sonuc(arge)
      expect(s.map((x) => x[1])).toEqual(s.map(() => 'aktarildi'))
      await kapatAcDenetle(arge, dosyalar, ['Alfa', 'Beta', 'Delta', 'Epsilon', 'Gama'])
    })

    it('Aktarım sürerken çarpı: önce soruluyor; "Kapat" yazılmakta olanı bitiriyor; kalanlar yeniden açılınca aynı dosyalarla aktarılıyor', async () => {
      yavasAg()
      let arge = await ac()
      const dosyalar: [AktarimKutusu, string[]][] = [['timeline', [await timeline('Alfa'), await timeline('Beta'), await timeline('Gama')]]]
      await basla(arge, dosyalar)
      await vi.waitFor(async () => expect((await arge.programDurumu()).aktarim!.satirlar[0].durum).toBe('aktariliyor'), { interval: 5 })
      e.pencere.get('close')!({ preventDefault: () => undefined })
      expect(await arge.programDurumu()).toMatchObject({ kapanisSoruluyor: true, kaydediliyor: false })
      await arge.kapanisYanitla(true)
      await vi.waitFor(() => expect(e.cikis).toBe(1), { timeout: 20_000 })
      webdav.gorunsun()
      arge = await ac()
      await vi.waitFor(async () => expect(await adlar(arge)).toEqual(['Alfa']), { timeout: 20_000, interval: 100 })
      await basla(arge, dosyalar) // aktarılmış olan "Atla" gelir
      expect((await sonuc(arge)).map((x) => x.slice(0, 2))).toEqual([['Beta', 'aktarildi'], ['Gama', 'aktarildi']])
      await kapatAcDenetle(arge, dosyalar, ['Alfa', 'Beta', 'Gama'])
    })
  })
})
