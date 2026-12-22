import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// F1-21: Ağ yazmasını bilerek başarısız yapmak için node:fs/promises sarılır: "kopuk" iken ağ kökünün altındaki her
// writeFile çağrısı EIO hatasıyla reddedilir (okumalar çalışır). Yerel bekleyen\ klasörüne yazma etkilenmez.
type Kanca = null | (() => Promise<void>)
const ag = vi.hoisted(() => ({
  kok: '',
  kopuk: false,
  yazmaDenemeleri: 0,
  basaridanSonraKop: false,
  bekleyenKlasoru: '',
  // Tek seferlik kancalar (MIM-24 testi): ilgili dosya işleminden hemen sonra, sonucu çağırana dönmeden çalışır
  bekleyenListelenince: null as Kanca, // bekleyen\ klasörünün listesi alındıktan sonra
  agaYazilinca: null as Kanca, // ağa bir dosya yazıldıktan sonra
  eslesmeYazilinca: null as Kanca // bekleyen\ içine eşleşme dosyası yazıldıktan sonra
}))
const kancayiCalistir = async (ad: 'bekleyenListelenince' | 'agaYazilinca' | 'eslesmeYazilinca'): Promise<void> => {
  const k = ag[ad]
  ag[ad] = null
  if (k) await k()
}
vi.mock('node:fs/promises', async (gercek) => {
  const m = await gercek<typeof import('node:fs/promises')>()
  return {
    ...m,
    writeFile: (async (yol: unknown, ...geri: unknown[]) => {
      if (ag.kok !== '' && typeof yol === 'string' && yol.startsWith(ag.kok)) {
        ag.yazmaDenemeleri++
        if (ag.kopuk) throw Object.assign(new Error('ağ yok (test)'), { code: 'EIO' })
        await (m.writeFile as (...a: unknown[]) => Promise<void>)(yol, ...geri)
        if (ag.basaridanSonraKop) ag.kopuk = true // bir ağ yazması başarılı olduktan sonra bağlantı kopar
        await kancayiCalistir('agaYazilinca')
        return
      }
      await (m.writeFile as (...a: unknown[]) => Promise<void>)(yol, ...geri)
      if (ag.bekleyenKlasoru !== '' && typeof yol === 'string' && yol.startsWith(ag.bekleyenKlasoru) && /eslesme_[^\\/]*$/.test(yol)) await kancayiCalistir('eslesmeYazilinca')
    }) as typeof m.writeFile,
    // F2-23a: bekleyen\ dosyaları açılıp (wx) yazılır; eşleşme dosyasının kancası dosya kapanınca çalışır
    open: (async (yol: unknown, ...geri: unknown[]) => {
      const fh = (await (m.open as (...a: unknown[]) => Promise<import('node:fs/promises').FileHandle>)(yol, ...geri))
      if (ag.bekleyenKlasoru !== '' && typeof yol === 'string' && yol.startsWith(ag.bekleyenKlasoru) && /eslesme_[^\\/]*$/.test(yol)) {
        const kapat = fh.close.bind(fh)
        fh.close = async () => {
          await kapat()
          await kancayiCalistir('eslesmeYazilinca')
        }
      }
      return fh
    }) as typeof m.open,
    readdir: (async (yol: unknown, ...geri: unknown[]) => {
      const sonuc = await (m.readdir as (...a: unknown[]) => Promise<unknown>)(yol, ...geri)
      if (ag.bekleyenKlasoru !== '' && yol === ag.bekleyenKlasoru) await kancayiCalistir('bekleyenListelenince')
      return sonuc
    }) as typeof m.readdir
  }
})

const v = await import('../../../ortak/veri/src/index')
const { bekleyenleriGonder, bekleyenleriListele, bolumuOku, cakismalariBul, guncelOzetiOku, kayitYaz, kayitYazVeyaBeklet, klasorYapisiniKur, ozetiGuncelle, ozetiOku, VERI_SEMA_SURUMU } = v
import { projeOlustur } from './yardimci/proje'

// F1-22'den beri sonuç "bakım modu" da olabilir; bu testlerde bakım kapalı.
const adi = (s: { durum: string }): string => (s as unknown as { ad: string }).ad

const kayit = (bolum: string, n: number, dayanak: string[], veri: unknown) => ({
  sema: VERI_SEMA_SURUMU,
  bolum,
  n,
  dayanak,
  tarih: '2026-12-21T09:00:00.000Z',
  veri,
  degisenAlanlar: [] as string[]
})

describe('bekleyen kayıtlar (F1-21; yerel geçici klasörler)', () => {
  let tmp: string
  let kok: string
  let bekleyen: string
  let proje: string
  let genelR1: string
  const hedef = 'projeler/P-0001'

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-bekleyen-'))
    kok = resolve(tmp, 'ag')
    bekleyen = resolve(tmp, 'yerel', 'bekleyen')
    mkdirSync(kok)
    await klasorYapisiniKur(kok)
    const p = await projeOlustur(kok, { veriler: { genel: { ad: 'X' } } })
    proje = p.klasor
    genelR1 = p.kayitlar.genel
    ag.kok = kok
    ag.kopuk = false
    ag.yazmaDenemeleri = 0
    ag.basaridanSonraKop = false
    ag.bekleyenKlasoru = bekleyen
    ag.bekleyenListelenince = null
    ag.agaYazilinca = null
    ag.eslesmeYazilinca = null
  })

  afterEach(() => {
    ag.bekleyenKlasoru = ''
    ag.bekleyenListelenince = null
    ag.agaYazilinca = null
    ag.eslesmeYazilinca = null
    ag.kok = ''
    ag.kopuk = false
    rmSync(tmp, { recursive: true, force: true })
  })

  const agDosyalari = (): string[] => readdirSync(proje).filter((a) => a.startsWith('genel_')).sort()
  const bekleyenDosyalari = (): string[] => readdirSync(bekleyen).filter((a) => a.startsWith('bekleyen_')).sort()

  it('Bitti: ağ yazması başarısızken kayıt bekliyor, bağlantı gelince kayıpsız ağa geçiyor', async () => {
    const once = agDosyalari()
    ag.kopuk = true
    const a = await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 2, [genelR1], { ad: 'Y' }), bekleyen)
    expect(a).toMatchObject({ durum: 'bekliyor', hata: 'EIO' })
    if (a.durum !== 'bekliyor') throw new Error('beklenmedik')
    // İkinci değişiklik çevrimdışıyken birincinin (bekleyen) adına dayanıyor
    const b = await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 3, [adi(a)], { ad: 'Z' }), bekleyen)
    expect(b.durum).toBe('bekliyor')
    expect(agDosyalari()).toEqual(once) // ağda değişiklik yok
    expect((await bekleyenleriListele(bekleyen)).bekleyenler.map((x) => x.kayit.veri)).toEqual([{ ad: 'Y' }, { ad: 'Z' }])

    // Bağlantı hâlâ yokken gönderim bir şey yazmıyor, kayıtlar bekliyor
    const yine = await bekleyenleriGonder(kok, bekleyen)
    expect(yine.gonderilenler).toEqual([])
    expect(yine.bekleyenler.map((x) => x.neden)).toEqual(['EIO', 'EIO'])
    expect((await bekleyenleriListele(bekleyen)).bekleyenler.length).toBe(2)

    // Bağlantı geldi
    ag.kopuk = false
    const g = await bekleyenleriGonder(kok, bekleyen)
    expect(g.bekleyenler).toEqual([])
    expect(g.gonderilenler.length).toBe(2)
    const [g1, g2] = g.gonderilenler
    expect(g1.agAdi).toBe(a.ad) // F2-24 (MIM-52): ağa önce bekleyen adıyla yazılır
    expect(g.gonderilenler.every((x) => x.cakismaVar === false && x.zatenVardi === false && x.yereldenSilindi)).toBe(true)
    expect(bekleyenDosyalari()).toEqual([]) // yerelden silindi

    const s = await bolumuOku(proje, 'genel')
    expect(s.esas?.ad).toBe(g2.agAdi)
    expect(s.esas?.kayit.veri).toEqual({ ad: 'Z' })
    expect(s.esas?.kayit.dayanak).toEqual([g1.agAdi]) // dayanak, birinci kaydın ağdaki yeni adı
    expect(s.kayitlar.get(g1.agAdi)?.kayit).toEqual(kayit('genel', 2, [genelR1], { ad: 'Y' })) // içerik kayıpsız
    expect(cakismalariBul(s).dalUclari).toEqual([])
  })

  it('Ağ yazması çalışıyorsa kayıt doğrudan ağa yazılıyor, bekletilmiyor', async () => {
    const s = await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 2, [genelR1], { ad: 'Y' }), bekleyen)
    expect(s.durum).toBe('yazıldı')
    expect((await bekleyenleriListele(bekleyen)).bekleyenler).toEqual([])
  })

  it('Çakışma kontrolü: çevrimdışıyken başkası aynı kayda dayanarak yazdıysa gönderim çakışmayı bildiriyor, kayıt kaybolmuyor', async () => {
    ag.kopuk = true
    await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 2, [genelR1], { ad: 'Benim' }), bekleyen)
    ag.kopuk = false
    const baskasi = await kayitYaz(proje, kayit('genel', 2, [genelR1], { ad: 'Başkası' }))
    const g = await bekleyenleriGonder(kok, bekleyen)
    expect(g.gonderilenler).toMatchObject([{ cakismaVar: true }])
    const s = await bolumuOku(proje, 'genel')
    expect(s.kayitlar.has(baskasi)).toBe(true)
    expect(s.kayitlar.get(g.gonderilenler[0].agAdi)?.kayit.veri).toEqual({ ad: 'Benim' })
  })

  it('Ağa yazıldıktan sonra yerel dosya silinmeden kalırsa aynı kayıt ikinci kez yazılmıyor', async () => {
    ag.kopuk = true
    await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 2, [genelR1], { ad: 'Y' }), bekleyen)
    ag.kopuk = false
    const yedek = bekleyenDosyalari().map((d) => [d, readFileSync(join(bekleyen, d), 'utf8')] as const)
    const ilk = await bekleyenleriGonder(kok, bekleyen)
    for (const [d, icerik] of yedek) writeFileSync(join(bekleyen, d), icerik) // silinememiş gibi geri koy
    const ikinci = await bekleyenleriGonder(kok, bekleyen)
    expect(ikinci.gonderilenler).toMatchObject([{ agAdi: ilk.gonderilenler[0].agAdi, zatenVardi: true }])
    expect(agDosyalari().length).toBe(2) // r1 ve tek bir r2
    expect(bekleyenDosyalari()).toEqual([])
  })

  it('Bölüm programdan yeni şemalıysa bekleyen yazılmıyor, bekliyor', async () => {
    ag.kopuk = true
    await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 2, [genelR1], { ad: 'Y' }), bekleyen)
    ag.kopuk = false
    await kayitYaz(proje, { ...kayit('genel', 2, [genelR1], { ad: 'yeni program' }), sema: VERI_SEMA_SURUMU + 1 })
    const once = agDosyalari()
    const g = await bekleyenleriGonder(kok, bekleyen)
    expect(g.gonderilenler).toEqual([])
    expect(g.guncellemeGerekiyor).toMatchObject([{ durum: 'güncelleme gerekiyor', bolum: 'genel' }])
    expect(g.bekleyenler).toMatchObject([{ neden: 'güncelleme gerekiyor' }])
    expect(agDosyalari()).toEqual(once)
    expect((await bekleyenleriListele(bekleyen)).bekleyenler.length).toBe(1)
  })

  it('Bozuk bekleyen dosyası gönderilmiyor ve silinmiyor; biçimi geçersiz kayıt bekletilmiyor', async () => {
    ag.kopuk = true
    await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 2, [genelR1], { ad: 'Y' }), bekleyen)
    writeFileSync(join(bekleyen, 'bekleyen_000000000000001_0000_00000000.dat'), '{yarım')
    await expect(kayitYazVeyaBeklet(kok, hedef, { ...kayit('genel', 0, [], {}) }, bekleyen)).rejects.toThrow()
    ag.kopuk = false
    const g = await bekleyenleriGonder(kok, bekleyen)
    expect(g.bozuklar).toEqual(['bekleyen_000000000000001_0000_00000000.dat'])
    expect(g.gonderilenler.length).toBe(1)
    expect(bekleyenDosyalari()).toEqual(['bekleyen_000000000000001_0000_00000000.dat'])
  })

  it('Bekleyen dosyalarının uzantısı .dat (1. ret, D1)', async () => {
    ag.kopuk = true
    await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 2, [genelR1], { ad: 'Y' }), bekleyen)
    ag.kopuk = false
    await bekleyenleriGonder(kok, bekleyen)
    const dosyalar = readdirSync(bekleyen)
    expect(dosyalar.length).toBeGreaterThan(0) // eşleşme dosyası
    expect(dosyalar.every((a) => a.endsWith('.dat'))).toBe(true)
  })

  it('1. ret (D4): gönderim sırasında bağlantı yeniden koparsa, sonraki gönderimde (program yeniden açılsa da) zincir tam kalıyor', async () => {
    ag.kopuk = true
    const a = await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 2, [genelR1], { ad: 'Y' }), bekleyen)
    await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 3, [adi(a)], { ad: 'Z' }), bekleyen)
    ag.kopuk = false
    ag.basaridanSonraKop = true // r2 ağa geçer, sonra bağlantı kopar
    const ilk = await bekleyenleriGonder(kok, bekleyen)
    expect(ilk.gonderilenler.length).toBe(1)
    expect(ilk.bekleyenler).toMatchObject([{ bekleyenAd: expect.any(String), neden: 'EIO' }])
    ag.basaridanSonraKop = false
    ag.kopuk = false
    // Program yeniden açılmış gibi: modüller yeniden yüklenir, bellekte eşleşme kalmaz
    vi.resetModules()
    const yeni = await import('../../../ortak/veri/src/index')
    const ikinci = await yeni.bekleyenleriGonder(kok, bekleyen)
    expect(ikinci.bekleyenler).toEqual([])
    const s = await bolumuOku(proje, 'genel')
    expect(s.esas?.kayit.veri).toEqual({ ad: 'Z' })
    expect(s.esas?.kayit.dayanak).toEqual([ilk.gonderilenler[0].agAdi]) // r2'nin ağdaki adı
    expect(s.eksikDayanaklar).toEqual([])
    expect(cakismalariBul(s).dalUclari).toEqual([])
    expect(ikinci.gonderilenler).toMatchObject([{ cakismaVar: false }])
  })

  it('1. ret (D4): birinci kayıt beklerken bağlantı gelir ve ikinci kayıt kaydedilirse ikincisi de bekliyor; gönderimde zincir tam kalıyor', async () => {
    ag.kopuk = true
    const a = await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 2, [genelR1], { ad: 'Y' }), bekleyen)
    ag.kopuk = false // bağlantı geldi, gönderim henüz yapılmadı
    const once = agDosyalari()
    const b = await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 3, [adi(a)], { ad: 'Z' }), bekleyen)
    expect(b).toMatchObject({ durum: 'bekliyor', hata: 'DAYANAK_BEKLIYOR' })
    expect(agDosyalari()).toEqual(once) // bekleyen bir ada dayanan kayıt ağa yazılmadı
    const g = await bekleyenleriGonder(kok, bekleyen)
    expect(g.bekleyenler).toEqual([])
    const s = await bolumuOku(proje, 'genel')
    expect(s.esas?.kayit.veri).toEqual({ ad: 'Z' })
    expect(s.esas?.kayit.dayanak).toEqual([g.gonderilenler[0].agAdi])
    expect(s.eksikDayanaklar).toEqual([])
    expect(cakismalariBul(s).dalUclari).toEqual([])
    // Ağa geçmiş bir bekleyen adına dayanan yeni kayıt doğrudan, ağdaki adla yazılıyor
    const c = await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 4, [adi(b)], { ad: 'W' }), bekleyen)
    expect(c.durum).toBe('yazıldı')
    const s2 = await bolumuOku(proje, 'genel')
    expect(s2.esas?.kayit.dayanak).toEqual([g.gonderilenler[1].agAdi])
    expect(cakismalariBul(s2).dalUclari).toEqual([])
  })

  it('1. ret (D11): bir projenin hatası öteki projelerin bekleyenlerini durdurmuyor; hatalı kayıt nedeniyle bekliyor', async () => {
    ag.kopuk = false
    const p2 = await projeOlustur(kok, { veriler: { genel: { ad: 'İki' } } })
    ag.kopuk = true
    await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 2, [genelR1], { ad: 'Y' }), bekleyen)
    await kayitYazVeyaBeklet(kok, hedef, kayit('tedarik', 1, [], { t: 1 }), bekleyen)
    await kayitYazVeyaBeklet(kok, 'projeler/P-0002', kayit('genel', 2, [p2.kayitlar.genel], { ad: 'İki-b' }), bekleyen)
    ag.kopuk = false
    rmSync(proje, { recursive: true }) // çevrimdışıyken P-0001 başka yere taşındı
    for (let deneme = 0; deneme < 2; deneme++) {
      const g = await bekleyenleriGonder(kok, bekleyen)
      expect(g.bekleyenler.map((x) => [x.hedef, x.neden])).toEqual([
        [hedef, 'ENOENT'],
        [hedef, 'ENOENT']
      ])
      if (deneme === 0) expect(g.gonderilenler).toMatchObject([{ hedef: 'projeler/P-0002', cakismaVar: false }])
      else expect(g.gonderilenler).toEqual([])
    }
    expect((await bolumuOku(p2.klasor, 'genel')).esas?.kayit.veri).toEqual({ ad: 'İki-b' })
    expect((await bekleyenleriListele(bekleyen)).bekleyenler.map((x) => x.hedef)).toEqual([hedef, hedef])
  })

  describe('gönderim sürerken aynı bölüme kayıt (MIM-24; KARARLAR 21.12.2026 10:38)', () => {
    // Kopukken r2 bekliyor. Bağlantı gelince gönderim başlıyor; kullanıcı gönderimin belirli bir anında r2'ye dayanan
    // r3'ü kaydediyor (dayanak olarak r2'nin bekleyen adını veriyor). Her durumda sonunda: zincir tam (r3'ün dayanağı
    // r2'nin ağdaki adı, eksik dayanak yok), çakışma yok, iki kayıt da ağda.
    let r2Bekleyen: string
    let r3: { durum: string } | null
    const r3Kaydet = async (): Promise<void> => {
      r3 = await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 3, [r2Bekleyen], { ad: 'Z' }), bekleyen)
    }

    beforeEach(async () => {
      r3 = null
      ag.kopuk = true
      r2Bekleyen = adi(await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 2, [genelR1], { ad: 'Y' }), bekleyen))
      ag.kopuk = false
    })

    async function zincirTam(): Promise<void> {
      await bekleyenleriGonder(kok, bekleyen) // kayıt bekletildiyse sonraki gönderimde geçer
      expect((await bekleyenleriListele(bekleyen)).bekleyenler).toEqual([])
      const s = await bolumuOku(proje, 'genel')
      expect([...s.kayitlar.values()].map((o) => o.kayit.veri)).toEqual(expect.arrayContaining([{ ad: 'X' }, { ad: 'Y' }, { ad: 'Z' }]))
      expect(s.kayitlar.size).toBe(3) // r1, r2, r3; hiçbir kayıt iki kez yazılmadı
      const r2Ag = [...s.kayitlar.values()].find((o) => isDeepStrictEqual(o.kayit.veri, { ad: 'Y' }))!.ad
      expect(s.esas?.kayit.veri).toEqual({ ad: 'Z' })
      expect(s.esas?.kayit.dayanak).toEqual([r2Ag])
      expect(s.eksikDayanaklar).toEqual([])
      expect(cakismalariBul(s).dalUclari).toEqual([])
      expect(cakismalariBul(s).cakisanlar).toEqual([])
    }

    it('Kayıt, kaydetme işlevinin bekleyen listesini okumasından hemen sonra gönderim tamamlanınca (iki okumanın arası)', async () => {
      ag.bekleyenListelenince = async () => {
        await bekleyenleriGonder(kok, bekleyen) // kaydetme işlevinin iki okuması arasında r2 ağa geçer, bekleyeni silinir
      }
      await r3Kaydet()
      expect(r3).toMatchObject({ durum: 'yazıldı' }) // eşleşme görüldü: doğrudan, ağdaki adla
      await zincirTam()
    })

    it('Kayıt, gönderim r2yi ağa yazdıktan sonra ve eşleşmeyi yazmadan önce', async () => {
      ag.agaYazilinca = r3Kaydet
      await bekleyenleriGonder(kok, bekleyen)
      expect(r3).toMatchObject({ durum: 'bekliyor', hata: 'DAYANAK_BEKLIYOR' })
      await zincirTam()
    })

    it('Kayıt, gönderim eşleşmeyi yazdıktan sonra ve bekleyen dosyasını silmeden önce', async () => {
      ag.eslesmeYazilinca = r3Kaydet
      await bekleyenleriGonder(kok, bekleyen)
      expect(r3).toMatchObject({ durum: 'yazıldı' })
      await zincirTam()
    })

    it('Kayıt, gönderimle aynı anda (zamanlama denk getirilmeden, 20 deneme)', async () => {
      for (let i = 0; i < 20; i++) {
        rmSync(join(proje), { recursive: true })
        rmSync(bekleyen, { recursive: true, force: true })
        mkdirSync(proje)
        genelR1 = await kayitYaz(proje, kayit('genel', 1, [], { ad: 'X' }))
        ag.kopuk = true
        r2Bekleyen = adi(await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 2, [genelR1], { ad: 'Y' }), bekleyen))
        ag.kopuk = false
        await Promise.all([bekleyenleriGonder(kok, bekleyen), (async () => {
          await new Promise((r) => setTimeout(r, i % 4))
          await r3Kaydet()
        })()])
        await zincirTam()
      }
    })
  })

  it('Aynı anda iki gönderim aynı kaydı iki kez yazmıyor (gönderimler sırayla)', async () => {
    ag.kopuk = true
    await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 2, [genelR1], { ad: 'Y' }), bekleyen)
    ag.kopuk = false
    const [a, b] = await Promise.all([bekleyenleriGonder(kok, bekleyen), bekleyenleriGonder(kok, bekleyen)])
    expect(a.gonderilenler.length + b.gonderilenler.length).toBe(1)
    expect(agDosyalari().length).toBe(2)
  })

  it('Geçersiz hedef reddediliyor', async () => {
    await expect(kayitYazVeyaBeklet(kok, '../disari', kayit('genel', 2, [genelR1], {}), bekleyen)).rejects.toThrow('Geçersiz hedef')
  })

  describe('özetin güncel okunması (F1-19a + F1-21)', () => {
    const uretici: import('../../../ortak/veri/src/index').OzetUretici = (p) => ({ ad: (p.bolumler.get('genel')?.esas?.kayit.veri as { ad?: string }).ad })

    it('Bitti: ağ yazması başarısızken özet okuması "güncel değil" işaretli özeti döndürüyor, hata vermiyor', async () => {
      const ozetler = join(kok, 'ozetler')
      await ozetiGuncelle(ozetler, proje, 'P-0001', uretici) // özet: X
      await kayitYaz(proje, kayit('genel', 2, [genelR1], { ad: 'Y' })) // proje değişti, özet eskidi
      ag.kopuk = true
      const s = await guncelOzetiOku(ozetler, proje, 'P-0001', uretici)
      expect(s).toMatchObject({ ozet: { ad: 'X' }, guncel: false, yenidenUretildi: false, hata: 'EIO' })
      ag.kopuk = false
      expect(await guncelOzetiOku(ozetler, proje, 'P-0001', uretici)).toMatchObject({ ozet: { ad: 'Y' }, guncel: true, yenidenUretildi: true })
    })

    it('Özet güncelse "güncel" işaretli dönüyor; özet hiç yokken ağ yazması başarısızsa boş ve "güncel değil" dönüyor', async () => {
      const ozetler = join(kok, 'ozetler')
      await ozetiGuncelle(ozetler, proje, 'P-0001', uretici)
      ag.kopuk = true
      expect(await guncelOzetiOku(ozetler, proje, 'P-0001', uretici)).toMatchObject({ ozet: { ad: 'X' }, guncel: true, yenidenUretildi: false })
      const p2 = await (async () => {
        ag.kopuk = false
        const p = await projeOlustur(kok)
        ag.kopuk = true
        return p
      })()
      expect(await guncelOzetiOku(ozetler, p2.klasor, 'P-0002', () => ({}))).toMatchObject({ ozet: null, guncel: false, hata: 'EIO' })
      expect((await ozetiOku(ozetler, 'P-0002')).ozet).toBeNull()
    })
  })
})
