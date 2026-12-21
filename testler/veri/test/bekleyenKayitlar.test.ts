import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// F1-21: Ağ yazmasını bilerek başarısız yapmak için node:fs/promises sarılır: "kopuk" iken ağ kökünün altındaki her
// writeFile çağrısı EIO hatasıyla reddedilir (okumalar çalışır). Yerel bekleyen\ klasörüne yazma etkilenmez.
const ag = vi.hoisted(() => ({ kok: '', kopuk: false, yazmaDenemeleri: 0 }))
vi.mock('node:fs/promises', async (gercek) => {
  const m = await gercek<typeof import('node:fs/promises')>()
  return {
    ...m,
    writeFile: (async (yol: unknown, ...geri: unknown[]) => {
      if (ag.kok !== '' && typeof yol === 'string' && yol.startsWith(ag.kok)) {
        ag.yazmaDenemeleri++
        if (ag.kopuk) throw Object.assign(new Error('ağ yok (test)'), { code: 'EIO' })
      }
      return (m.writeFile as (...a: unknown[]) => Promise<void>)(yol, ...geri)
    }) as typeof m.writeFile
  }
})

const v = await import('../../../ortak/veri/src/index')
const { bekleyenleriGonder, bekleyenleriListele, bolumuOku, cakismalariBul, guncelOzetiOku, kayitYaz, kayitYazVeyaBeklet, klasorYapisiniKur, ozetiGuncelle, ozetiOku, VERI_SEMA_SURUMU } = v
import { projeOlustur } from './yardimci/proje'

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
  })

  afterEach(() => {
    ag.kok = ''
    ag.kopuk = false
    rmSync(tmp, { recursive: true, force: true })
  })

  const agDosyalari = (): string[] => readdirSync(proje).filter((a) => a.startsWith('genel_')).sort()

  it('Bitti: ağ yazması başarısızken kayıt bekliyor, bağlantı gelince kayıpsız ağa geçiyor', async () => {
    const once = agDosyalari()
    ag.kopuk = true
    const a = await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 2, [genelR1], { ad: 'Y' }), bekleyen)
    expect(a).toMatchObject({ durum: 'bekliyor', hata: 'EIO' })
    if (a.durum !== 'bekliyor') throw new Error('beklenmedik')
    // İkinci değişiklik çevrimdışıyken birincinin (bekleyen) adına dayanıyor
    const b = await kayitYazVeyaBeklet(kok, hedef, kayit('genel', 3, [a.ad], { ad: 'Z' }), bekleyen)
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
    expect(g1.agAdi).not.toBe(a.ad) // yeni ad
    expect(g.gonderilenler.every((x) => x.cakismaVar === false && x.zatenVardi === false && x.yereldenSilindi)).toBe(true)
    expect(readdirSync(bekleyen)).toEqual([]) // yerelden silindi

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
    const yedek = readdirSync(bekleyen).map((d) => [d, readFileSync(join(bekleyen, d), 'utf8')] as const)
    const ilk = await bekleyenleriGonder(kok, bekleyen)
    for (const [d, icerik] of yedek) writeFileSync(join(bekleyen, d), icerik) // silinememiş gibi geri koy
    const ikinci = await bekleyenleriGonder(kok, bekleyen)
    expect(ikinci.gonderilenler).toMatchObject([{ agAdi: ilk.gonderilenler[0].agAdi, zatenVardi: true }])
    expect(agDosyalari().length).toBe(2) // r1 ve tek bir r2
    expect(readdirSync(bekleyen)).toEqual([])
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
    writeFileSync(join(bekleyen, 'bekleyen_000000000000001_0000_00000000.json'), '{yarım')
    await expect(kayitYazVeyaBeklet(kok, hedef, { ...kayit('genel', 0, [], {}) }, bekleyen)).rejects.toThrow()
    ag.kopuk = false
    const g = await bekleyenleriGonder(kok, bekleyen)
    expect(g.bozuklar).toEqual(['bekleyen_000000000000001_0000_00000000.json'])
    expect(g.gonderilenler.length).toBe(1)
    expect(readdirSync(bekleyen)).toEqual(['bekleyen_000000000000001_0000_00000000.json'])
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
