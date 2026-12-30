import { execFileSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { bekleyenleriListele, bellektekiBekleyenler, bolumuOku, kayitYaz, kayitYazVeyaBeklet, klasorYapisiniKur, VERI_SEMA_SURUMU, type BekleyenAyarlari } from '@arge/veri'
import type { KaydetIstegi, ProgramDurumu } from '../../../kullanici_programi/src/kopru'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { izlenenKayit, veriIsleyicileri, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { kopruyuKur } from '../../../kullanici_programi/src/main/kurulum'
import { BAGLANTI_UYARILARI } from '../../../kullanici_programi/src/renderer/src/BaglantiUyarisi'
import { kayitDurumuMetni } from '../../../kullanici_programi/src/renderer/src/kayitDurumu'
import { Uyarilar } from '../../../kullanici_programi/src/renderer/src/Uyarilar'
import { duzenlemeAcik, UYARI_METINLERI, uyarilar } from '../../../kullanici_programi/src/renderer/src/uyariKurallari'

// F2-23: Uyarılar.

// Klasörü okunabilir ama yazılamaz yapar (ya da geri açar): Windows'ta herkese dosya ve alt klasör ekleme yasağı, öteki
// sistemlerde salt okunur izin. Linux'ta root kullanıcıya izin engel olmadığı için o durumda bu testler atlanır.
function yazilamaz(klasor: string, kapali: boolean): void {
  if (process.platform === 'win32') execFileSync('icacls', kapali ? [klasor, '/deny', '*S-1-1-0:(WD,AD)'] : [klasor, '/remove:d', '*S-1-1-0'])
  else chmodSync(klasor, kapali ? 0o555 : 0o755)
}
const izneEngelYok = process.platform !== 'win32' && process.getuid?.() === 0
const SORUNSUZ: ProgramDurumu = { baglanti: 'hazır', bakim: 'kapalı', yerelDiskHatasi: null, guncellemeGerekiyor: false, bozukDosyaOlanProjeler: [], bekleyenProjeler: [], kaydediliyor: false, sonYenileme: null }
const kimlikler = (d: ProgramDurumu) => uyarilar(d).map((u) => u.kimlik)

describe('uyarılar (F2-23)', () => {
  it('Bitti: her durum kendi uyarısını veriyor; sorun yoksa uyarı yok', () => {
    expect(uyarilar(SORUNSUZ)).toEqual([])
    expect(uyarilar({ ...SORUNSUZ, baglanti: 'ulaşılamıyor' })).toEqual([{ kimlik: 'baglanti', metin: BAGLANTI_UYARILARI['ulaşılamıyor'] }])
    expect(uyarilar({ ...SORUNSUZ, bakim: 'bilinmiyor' })).toEqual([{ kimlik: 'sistem-yazilamiyor', metin: UYARI_METINLERI['sistem-yazilamiyor'] }])
    expect(uyarilar({ ...SORUNSUZ, yerelDiskHatasi: 'ENOSPC' })).toEqual([{ kimlik: 'yerel-disk', metin: UYARI_METINLERI['yerel-disk'] }])
    expect(uyarilar({ ...SORUNSUZ, bakim: 'açık' })).toEqual([{ kimlik: 'bakim-modu', metin: UYARI_METINLERI['bakim-modu'] }])
    expect(uyarilar({ ...SORUNSUZ, guncellemeGerekiyor: true })).toEqual([{ kimlik: 'guncelleme-gerekiyor', metin: UYARI_METINLERI['guncelleme-gerekiyor'] }])
    expect(uyarilar({ ...SORUNSUZ, bozukDosyaOlanProjeler: ['P-0001', 'P-0004'] })).toEqual([{ kimlik: 'bozuk-dosya', metin: `${UYARI_METINLERI['bozuk-dosya']} (P-0001, P-0004)` }])
    // F5-31: günlük yedek; ağ yokken gösterilmez
    const yedek = { ...SORUNSUZ, yedekUyarisi: { gun: 5, son: '2026-12-23' } }
    expect(uyarilar(yedek)).toEqual([{ kimlik: 'yedek', metin: '5 gündür yedek alınamadı. Son yedek: 23.12.2026.' }])
    expect(uyarilar({ ...SORUNSUZ, yedekUyarisi: { gun: 3, son: null } })).toEqual([{ kimlik: 'yedek', metin: '3 gündür yedek alınamadı.' }])
    expect(uyarilar({ ...SORUNSUZ, yedekUyarisi: null })).toEqual([])
    expect(kimlikler({ ...yedek, baglanti: 'ulaşılamıyor' })).toEqual(['baglanti'])
    // F5-38: doküman yedeği; ikisi birden varsa tek şerit
    expect(uyarilar({ ...SORUNSUZ, dokumanYedegiUyarisi: 7 })).toEqual([{ kimlik: 'yedek', metin: '7 gündür doküman yedeği alınamadı.' }])
    expect(uyarilar({ ...yedek, dokumanYedegiUyarisi: 8 })).toEqual([{ kimlik: 'yedek', metin: '5 gündür yedek alınamadı. Son yedek: 23.12.2026. 8 gündür doküman yedeği alınamadı.' }])
    expect(uyarilar({ ...SORUNSUZ, dokumanYedegiUyarisi: null })).toEqual([])
    expect(kimlikler({ ...SORUNSUZ, dokumanYedegiUyarisi: 7, baglanti: 'ulaşılamıyor' })).toEqual(['baglanti'])
    // Ağa ulaşılamıyorsa sistem\ uyarısı ayrıca gösterilmiyor (aynı nedenden)
    expect(kimlikler({ ...SORUNSUZ, baglanti: 'ulaşılamıyor', bakim: 'bilinmiyor' })).toEqual(['baglanti'])
    // Birden çok durum birlikte
    expect(kimlikler({ baglanti: 'hazır', bakim: 'açık', yerelDiskHatasi: 'EIO', guncellemeGerekiyor: true, bozukDosyaOlanProjeler: ['P-0002'], bekleyenProjeler: [], kaydediliyor: false, sonYenileme: null })).toEqual(['yerel-disk', 'bakim-modu', 'guncelleme-gerekiyor', 'bozuk-dosya'])
    const bakim = renderToStaticMarkup(<Uyarilar liste={uyarilar({ ...SORUNSUZ, bakim: 'açık' })} />)
    expect(bakim).toMatch(/data-uyari="bakim-modu"><div role="alert"/)
    expect(bakim).toContain(UYARI_METINLERI['bakim-modu'])
    expect(renderToStaticMarkup(<Uyarilar liste={[]} />)).toBe('')
  })

  it('Bitti: bakım modunda düzenleme kapalı', () => {
    expect(duzenlemeAcik({ ...SORUNSUZ, bakim: 'açık' })).toBe(false)
    expect(duzenlemeAcik(SORUNSUZ)).toBe(true)
    expect(duzenlemeAcik({ ...SORUNSUZ, bakim: 'bilinmiyor' })).toBe(true) // kayıtlar bekler, düzenleme sürer
    // F4-16: ortak klasörün kimliği yazılamadı: salt okunur, nedeni yazıyor; bakım açıksa yalnızca bakım uyarısı
    expect(duzenlemeAcik({ ...SORUNSUZ, kimlikYok: true })).toBe(false)
    for (const bakim of ['kapalı', 'bilinmiyor'] as const) expect(uyarilar({ ...SORUNSUZ, bakim, kimlikYok: true }).map((u) => u.kimlik)).toEqual(['kimlik-yazilamiyor'])
    expect(uyarilar({ ...SORUNSUZ, bakim: 'açık', kimlikYok: true }).map((u) => u.kimlik)).toEqual(['bakim-modu'])
  })
})

describe('uyarıların kaynağı: program durumu (F2-23; geçici klasör)', () => {
  let tmp: string
  let ortam: VeriOrtami
  let izleyici: ProgramDurumuIzleyici
  let degisti: ReturnType<typeof vi.fn>
  let isleyiciler: ReturnType<typeof veriIsleyicileri>

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-uyari-'))
    const ag = join(tmp, 'ag')
    mkdirSync(ag)
    await klasorYapisiniKur(ag)
    ortam = { agYolu: ag, yerelKok: join(tmp, 'yerel') }
    await yeniProje(ortam)
    degisti = vi.fn()
    izleyici = new ProgramDurumuIzleyici(ortam, 'hazır', degisti)
    isleyiciler = veriIsleyicileri(ortam, undefined, izleyici)
  })

  afterEach(() => rmSync(tmp, { recursive: true, force: true }))

  const projeOku = () => isleyiciler.projeOku!('P-0001') as Promise<{ bolumler: Record<string, { esas: { ad: string } | null }> }>
  const kaydet = (istek: unknown) => izlenenKayit(ortam, izleyici).kaydet(istek as KaydetIstegi) as Promise<{ durum: string }> // otomatik kaydın kaydetme işlevi
  const durum = async () => (await isleyiciler.programDurumu!()) as ProgramDurumu

  it('Sorun yoksa uyarı yok', async () => {
    await izleyici.denetle()
    expect(uyarilar(await durum())).toEqual([])
  })

  it('Ağ klasörüne ulaşılamıyor; bağlantı gelince uyarı kalkıyor', async () => {
    renameSync(ortam.agYolu, `${ortam.agYolu}_x`)
    await izleyici.denetle()
    expect(kimlikler(await durum())).toEqual(['baglanti'])
    expect(degisti).toHaveBeenCalledTimes(1)
    renameSync(`${ortam.agYolu}_x`, ortam.agYolu)
    await izleyici.denetle()
    expect(kimlikler(await durum())).toEqual([])
  })

  it('sistem\\ klasörüne ulaşılamıyor: uyarı veriliyor; kayıt ağa yazılmıyor, bekliyor', async () => {
    const p = await projeOku()
    const sistem = join(ortam.agYolu, 'sistem')
    rmSync(sistem, { recursive: true, force: true })
    writeFileSync(sistem, 'klasör değil') // listelenemiyor (ENOTDIR)
    await izleyici.denetle()
    expect(kimlikler(await durum())).toEqual(['sistem-yazilamiyor'])
    const once = readdirSync(join(ortam.agYolu, 'projeler', 'P-0001')).sort()
    expect((await kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: p.bolumler.tedarik.esas!.ad, veri: { x: 1 } })).durum).toBe('bekliyor')
    expect(readdirSync(join(ortam.agYolu, 'projeler', 'P-0001')).sort()).toEqual(once)
  })

  it('Yerel disk: bekleyen kayıtlar yerel diske yazılamıyorsa uyarı (kayıt sırasında ve gönderimde)', async () => {
    const p = await projeOku()
    writeFileSync(join(ortam.yerelKok, 'bekleyen'), 'klasör değil') // bekleyen\ yazılamıyor
    renameSync(ortam.agYolu, `${ortam.agYolu}_x`) // ağ koptu: kayıt bekletilmek isteniyor
    const k = await kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: p.bolumler.tedarik.esas!.ad, veri: { x: 1 } })
    expect(k.durum).toBe('bellekte') // MIM-44: bekleyen\ okunamıyor ve yazılamıyor: kayıt bellekte
    expect(kimlikler(await durum())).toContain('yerel-disk')
    // Bağlantı gelince gönderim de yerel diski okuyamıyor: uyarı sürüyor
    renameSync(`${ortam.agYolu}_x`, ortam.agYolu)
    await izleyici.denetle()
    expect(kimlikler(await durum())).toEqual(['yerel-disk'])
    // Disk düzelince bellekteki kayıt klasöre yazılıp gönderiliyor, uyarı kalkıyor
    rmSync(join(ortam.yerelKok, 'bekleyen'))
    await izleyici.denetle()
    expect(kimlikler(await durum())).toEqual([])
    expect((await bolumuOku(join(ortam.agYolu, 'projeler', 'P-0001'), 'tedarik')).esas!.kayit.veri).toEqual({ x: 1 })
  })

  it('Bitti: bakım modu: uyarı veriliyor, düzenleme kapalı, kayıt yazılmıyor', async () => {
    const p = await projeOku()
    await kayitYaz(join(ortam.agYolu, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: 'bakim', n: 1, dayanak: [], tarih: '2026-12-22T08:00:00.000Z', veri: { acik: true }, degisenAlanlar: [] })
    await izleyici.denetle()
    const d = await durum()
    expect(kimlikler(d)).toEqual(['bakim-modu'])
    expect(duzenlemeAcik(d)).toBe(false)
    const once = readdirSync(join(ortam.agYolu, 'projeler', 'P-0001')).sort()
    expect(await kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: p.bolumler.tedarik.esas!.ad, veri: { x: 1 } })).toEqual({ durum: 'bakım modu' })
    expect(readdirSync(join(ortam.agYolu, 'projeler', 'P-0001')).sort()).toEqual(once)
  })

  it('Güncelleme gerekiyor: açılan projede daha yeni şemalı veri', async () => {
    const p = await projeOku()
    await kayitYaz(join(ortam.agYolu, 'projeler', 'P-0001'), { sema: VERI_SEMA_SURUMU + 1, bolum: 'tedarik', n: 2, dayanak: [p.bolumler.tedarik.esas!.ad], tarih: '2026-12-22T08:00:00.000Z', veri: {}, degisenAlanlar: [] })
    await projeOku()
    expect(kimlikler(await durum())).toEqual(['guncelleme-gerekiyor'])
  })

  it('Bozuk dosya var: proje açılıyor, uyarı gösteriliyor; dosya düzelince kalkıyor', async () => {
    const bozuk = join(ortam.agYolu, 'projeler', 'P-0001', 'patent_r2_deadbeef.dat')
    writeFileSync(bozuk, '{bozuk')
    const p = await projeOku()
    expect(p.bolumler.patent.esas).not.toBeNull() // proje açıldı, önceki geçerli kayıt
    expect(kimlikler(await durum())).toEqual(['bozuk-dosya'])
    expect(uyarilar(await durum())[0].metin).toContain('P-0001')
    rmSync(bozuk)
    await projeOku()
    expect(kimlikler(await durum())).toEqual([])
  })

  it('RET 1 / MIM-44: ağ yokken yapılan denetim yerel disk uyarısını kaldırmıyor; bellekteki kayıt bir yere yazılınca kalkıyor', async () => {
    const p = await projeOku()
    writeFileSync(join(ortam.yerelKok, 'bekleyen'), 'klasör değil')
    renameSync(ortam.agYolu, `${ortam.agYolu}_x`)
    expect((await kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: p.bolumler.tedarik.esas!.ad, veri: { x: 1 } })).durum).toBe('bellekte')
    await izleyici.denetle() // ağ yok; disk hâlâ yazılamıyor
    expect(kimlikler(await durum())).toEqual(['baglanti', 'yerel-disk'])
    await izleyici.denetle()
    expect(kimlikler(await durum())).toContain('yerel-disk')
    // Disk düzeldi; ağ hâlâ yok: yeni kayıt bekletilirken bellekteki de klasöre yazılıyor, uyarı kalkıyor
    rmSync(join(ortam.yerelKok, 'bekleyen'))
    expect((await kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: p.bolumler.tedarik.esas!.ad, veri: { x: 2 } })).durum).toBe('bekliyor')
    expect(kimlikler(await durum())).toEqual(['baglanti'])
    expect((await bekleyenleriListele(join(ortam.yerelKok, 'bekleyen'))).bekleyenler.filter((x) => x.kayit.bolum === 'tedarik')).toHaveLength(2) // F2-24: geçmiş kayıtları ayrıca bekliyor
  })

  it('MIM-44 · Bitti: ağ yok, disk düzelmiş: bir sonraki denetimde kayıt bekleyen\\ klasörüne yazılıyor; uyarı ancak o zaman kalkıyor', async () => {
    const p = await projeOku()
    const bekleyen = join(ortam.yerelKok, 'bekleyen')
    writeFileSync(bekleyen, 'klasör değil')
    renameSync(ortam.agYolu, `${ortam.agYolu}_x`)
    expect((await kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: p.bolumler.tedarik.esas!.ad, veri: { x: 1 } })).durum).toBe('bellekte')
    rmSync(bekleyen) // disk düzeldi; henüz denetim yok
    expect(kimlikler(await durum())).toEqual(['yerel-disk'])
    expect(bellektekiBekleyenler(bekleyen).filter((x) => x.kayit.bolum === 'tedarik')).toHaveLength(1) // F2-24: geçmiş kaydı da bellekte
    await izleyici.denetle() // ağ yok
    expect((await bekleyenleriListele(bekleyen)).bekleyenler.filter((x) => x.kayit.bolum === 'tedarik')).toHaveLength(1) // kayıt klasöre yazıldı
    expect(bellektekiBekleyenler(bekleyen)).toEqual([])
    expect(kimlikler(await durum())).toEqual(['baglanti']) // uyarı ancak şimdi kalktı
  })

  it('MIM-44 · Bitti: ağ var, diskte deneme dosyası (64 KB) kadar yer var ama kayıt sığmıyor: uyarı kalkmıyor', async () => {
    const p = await projeOku()
    const bekleyen = join(ortam.yerelKok, 'bekleyen')
    let bosYer = 64 * 1024 // diskte 64 KB yer var
    const sinirli: BekleyenAyarlari['yerelYazici'] = async (f, metin) => {
      if (Buffer.byteLength(metin) > bosYer) throw Object.assign(new Error('ENOSPC (test)'), { code: 'ENOSPC' })
      await f.writeFile(metin, 'utf8')
    }
    // Yaklaşık 200 KB'lık kayıt bekletilmek istendi (ağ o an yoktu); diske sığmadı, bellekte
    const r = await kayitYazVeyaBeklet(join(tmp, 'ag_yok'), 'projeler/P-0001', { sema: VERI_SEMA_SURUMU, bolum: 'tedarik', n: 2, dayanak: [p.bolumler.tedarik.esas!.ad], tarih: '2026-12-22T09:00:00.000Z', veri: { not: 'x'.repeat(200 * 1024) }, degisenAlanlar: [] }, bekleyen, { yerelYazici: sinirli })
    expect(r.durum).toBe('bellekte')
    const iz = new ProgramDurumuIzleyici(ortam, 'hazır', undefined, { yerelYazici: sinirli })
    await iz.denetle() // ağ var; kayıt yine sığmıyor
    await iz.denetle()
    expect(iz.durum().yerelDiskHatasi).toBe('ENOSPC')
    bosYer = 1024 * 1024 // yer açıldı
    await iz.denetle()
    expect(iz.durum().yerelDiskHatasi).toBeNull()
    expect(((await bolumuOku(join(ortam.agYolu, 'projeler', 'P-0001'), 'tedarik')).esas!.kayit.veri as { not: string }).not).toHaveLength(200 * 1024)
  })

  it('RET 1: arkada gönderilen bekleyen kayıtların projesinin özeti yeniden üretiliyor', async () => {
    const p = await projeOku()
    const v = structuredClone(p.bolumler.genel.esas!) as unknown as { ad: string; veri: { bilgiBolumleri: { genel: { alanlar: { urun_adi: { deger: unknown } } } } } }
    v.veri.bilgiBolumleri.genel.alanlar.urun_adi.deger = 'Ağ yokken girildi'
    renameSync(ortam.agYolu, `${ortam.agYolu}_x`)
    expect((await kaydet({ kimlik: 'P-0001', bolum: 'genel', dayanak: v.ad, veri: v.veri })).durum).toBe('bekliyor')
    renameSync(`${ortam.agYolu}_x`, ortam.agYolu)
    const ozet = async () => ((await bolumuOku(join(ortam.agYolu, 'ozetler'), 'P-0001')).esas!.kayit.veri as { ozet: { urun_adi: unknown } }).ozet.urun_adi
    expect(await ozet()).toBeNull()
    await izleyici.denetle() // bekleyen kayıt gönderildi
    expect((await bolumuOku(join(ortam.agYolu, 'projeler', 'P-0001'), 'genel')).esas!.kayit.n).toBe(2)
    expect(await ozet()).toBe('Ağ yokken girildi')
  })

  it('RET 1 (D10): kaydetme daha yeni şemalı bölüm yüzünden yapılmazsa "güncelleme gerekiyor" uyarısı çıkıyor', async () => {
    const p = await projeOku()
    await kayitYaz(join(ortam.agYolu, 'projeler', 'P-0001'), { sema: VERI_SEMA_SURUMU + 1, bolum: 'tedarik', n: 2, dayanak: [p.bolumler.tedarik.esas!.ad], tarih: '2026-12-22T08:00:00.000Z', veri: {}, degisenAlanlar: [] })
    expect(kimlikler(await durum())).toEqual([]) // proje yeni kayıttan önce okunmuştu
    expect((await kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: p.bolumler.tedarik.esas!.ad, veri: { x: 1 } })).durum).toBe('güncelleme gerekiyor')
    expect(kimlikler(await durum())).toEqual(['guncelleme-gerekiyor'])
  })

  describe('MIM-41: yerel klasör okunabiliyor ama yazılamıyor', () => {
    let bekleyen: string
    beforeEach(() => {
      bekleyen = join(ortam.yerelKok, 'bekleyen')
      mkdirSync(bekleyen, { recursive: true })
    })
    afterEach(() => yazilamaz(bekleyen, false))

    it.skipIf(izneEngelYok)('Bitti: ağ geri gelip gönderilecek kayıt yokken uyarı kalıyor; yazılabilir olunca bir sonraki denetimde kalkıyor', async () => {
      const p = await projeOku()
      yazilamaz(bekleyen, true)
      renameSync(ortam.agYolu, `${ortam.agYolu}_x`)
      expect((await kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: p.bolumler.tedarik.esas!.ad, veri: { x: 1 } })).durum).toBe('bellekte') // F2-23a: klasöre yazılamadı, bellekte bekliyor
      expect(readdirSync(bekleyen)).toEqual([]) // klasör okunabiliyor; kayıt yazılamadı
      renameSync(`${ortam.agYolu}_x`, ortam.agYolu) // ağ geldi; gönderilecek kayıt yok
      await izleyici.denetle()
      expect(kimlikler(await durum())).toEqual(['yerel-disk'])
      await izleyici.denetle()
      expect(kimlikler(await durum())).toEqual(['yerel-disk'])
      yazilamaz(bekleyen, false)
      await izleyici.denetle()
      expect(kimlikler(await durum())).toEqual([])
      expect(readdirSync(bekleyen).filter((a) => a.startsWith('yazma_denemesi_'))).toEqual([]) // deneme dosyası silindi
      // F2-23a: bellekte bekleyen kayıt da disk düzelince kayıpsız ağa geçti
      expect((await bolumuOku(join(ortam.agYolu, 'projeler', 'P-0001'), 'tedarik')).esas!.kayit.veri).toEqual({ x: 1 })
    })

    it.skipIf(izneEngelYok)('F2-23a: klasöre yazılamayan kayıt bellekte bekliyor, ona dayanan kayıt da; disk düzelince ikisi sırayla gönderiliyor, boş dosya kalmıyor', async () => {
      const p = await projeOku()
      yazilamaz(bekleyen, true)
      renameSync(ortam.agYolu, `${ortam.agYolu}_x`)
      const a = await kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: p.bolumler.tedarik.esas!.ad, veri: { adim: 1 } })
      expect(a.durum).toBe('bellekte')
      expect(kimlikler(await durum())).toContain('yerel-disk')
      const b = await kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: (a as unknown as { ad: string }).ad, veri: { adim: 2 } }) // arayüz bellekteki kaydın adını biliyor
      expect(b.durum).toBe('bellekte')
      expect(readdirSync(bekleyen)).toEqual([])
      yazilamaz(bekleyen, false)
      renameSync(`${ortam.agYolu}_x`, ortam.agYolu)
      await izleyici.denetle()
      const s = await bolumuOku(join(ortam.agYolu, 'projeler', 'P-0001'), 'tedarik')
      expect(s.esas!.kayit).toMatchObject({ n: 3, veri: { adim: 2 } })
      expect(s.kayitlar.get(s.esas!.kayit.dayanak[0])!.kayit.veri).toEqual({ adim: 1 })
      expect(kimlikler(await durum())).toEqual([])
      expect(readdirSync(bekleyen).filter((d) => d.startsWith('bekleyen_') || d.startsWith('yazma_denemesi_'))).toEqual([])
    })

    it.skipIf(izneEngelYok)('Bitti: kayıt beklerken bakım açılınca uyarı kalıyor; yazılabilir olunca bir sonraki denetimde kalkıyor', async () => {
      const p = await projeOku()
      renameSync(ortam.agYolu, `${ortam.agYolu}_x`)
      const b = await kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: p.bolumler.tedarik.esas!.ad, veri: { x: 1 } })
      expect(b.durum).toBe('bekliyor') // bir kayıt bekliyor
      yazilamaz(bekleyen, true)
      expect((await kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: (b as unknown as { ad: string }).ad, veri: { x: 2 } })).durum).toBe('bellekte') // F2-23a
      renameSync(`${ortam.agYolu}_x`, ortam.agYolu)
      await kayitYaz(join(ortam.agYolu, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: 'bakim', n: 1, dayanak: [], tarih: '2026-12-22T08:00:00.000Z', veri: { acik: true }, degisenAlanlar: [] })
      const agOnce = readdirSync(join(ortam.agYolu, 'projeler', 'P-0001')).sort()
      await izleyici.denetle() // bakım açık: gönderim hiçbir şey yazmadan bitiyor
      expect(kimlikler(await durum())).toEqual(['yerel-disk', 'bakim-modu'])
      yazilamaz(bekleyen, false)
      await izleyici.denetle()
      expect(kimlikler(await durum())).toEqual(['bakim-modu'])
      expect(readdirSync(join(ortam.agYolu, 'projeler', 'P-0001')).sort()).toEqual(agOnce) // ağa hiçbir şey yazılmadı
      expect(readdirSync(bekleyen).filter((a) => a.startsWith('yazma_denemesi_'))).toEqual([])
    })
  })

  describe('MIM-42 / MIM-43 (MIM-44 kuralıyla)', () => {
    const DOLU: BekleyenAyarlari['yerelYazici'] = async () => Promise.reject(Object.assign(new Error('ENOSPC (test)'), { code: 'ENOSPC' }))
    const bos = { gonderilenler: [], bekleyenler: [], guncellemeGerekiyor: [], bozuklar: [] }
    const belleğeAl = async (veri: unknown) => {
      const r = await kayitYazVeyaBeklet(join(tmp, 'ag_yok'), 'projeler/P-0001', { sema: VERI_SEMA_SURUMU, bolum: 'tedarik', n: 1, dayanak: [], tarih: '2026-12-22T09:00:00.000Z', veri, degisenAlanlar: [] }, join(ortam.yerelKok, 'bekleyen'), { yerelYazici: DOLU })
      expect(r.durum).toBe('bellekte')
    }

    it('Denetim sürerken yerel disk uyarısı çıkınca (kayıt belleğe girince) denetim bittiğinde uyarı duruyor (başka uyarılar da)', async () => {
      let iz: ProgramDurumuIzleyici
      iz = new ProgramDurumuIzleyici(ortam, 'hazır', undefined, {
        gonder: async () => {
          await belleğeAl({ ara: 1 }) // denetim sürerken bir kayıt diske yazılamadı
          iz.guncellemeGerekiyorGoruldu()
          return bos
        }
      })
      expect(iz.durum().yerelDiskHatasi).toBeNull() // denetim başlarken uyarı yok
      await iz.denetle()
      expect(kimlikler(iz.durum())).toEqual(['yerel-disk', 'guncelleme-gerekiyor'])
    })

    it('Uyarı açıkken, bellektekiler yazılırken yeni kayıt belleğe girerse denetim bitince uyarı duruyor; o da yazılınca kalkıyor', async () => {
      await belleğeAl({ ilk: 1 }) // uyarı zaten açık
      let araKayit = true
      const iz = new ProgramDurumuIzleyici(ortam, 'hazır', undefined, {
        gonder: async (kok, klasor, ayar) => {
          const { bekleyenleriGonder } = await import('@arge/veri')
          if (!araKayit) return bekleyenleriGonder(kok, klasor, ayar)
          await belleğeAl({ ara: 1 }) // bellektekiler yazıldıktan sonra yeni kayıt belleğe girdi; disk yine doldu
          return bekleyenleriGonder(kok, klasor, { ...ayar, yerelYazici: DOLU })
        }
      })
      iz.kayitBellekte('ENOSPC')
      expect(iz.durum().yerelDiskHatasi).toBe('ENOSPC')
      await iz.denetle()
      expect(iz.durum().yerelDiskHatasi).not.toBeNull()
      araKayit = false
      await iz.denetle() // bellekteki son kayıt da yazıldı
      expect(iz.durum().yerelDiskHatasi).toBeNull()
    })
  })

  it('F2-23a · Bitti: açılışta bekleyen\\ klasöründe önceden kalmış 0 baytlık dosyalar siliniyor; bozuk içerikli dosya silinmiyor', async () => {
    const bekleyen = join(ortam.yerelKok, 'bekleyen')
    mkdirSync(bekleyen, { recursive: true })
    const eski = new Date(Date.now() - 10 * 60_000)
    writeFileSync(join(bekleyen, 'bekleyen_000000000000001_0001_aaaaaaaa.dat'), '')
    writeFileSync(join(bekleyen, 'bekleyen_000000000000002_0002_bbbbbbbb.dat'), '{yarım')
    for (const d of readdirSync(bekleyen)) utimesSync(join(bekleyen, d), eski, eski)
    await kopruyuKur({ handle: () => undefined }, Promise.resolve({ durum: 'yol girilmedi' as const }), ortam.yerelKok, { ozetlerDegisti: () => {} })
    expect(readdirSync(bekleyen)).toEqual(['bekleyen_000000000000002_0002_bbbbbbbb.dat'])
  })
})

describe('kayıt satırı (F2-24, F2-26)', () => {
  const satirlar = [
    { kimlik: 'P-0001', ad: 'Rupatadin 10 mg Tablet' },
    { kimlik: 'P-0003', ad: 'Ürün Y' }
  ]
  it('bekleyen kaydı olan proje varsa ürün adıyla; özeti olmayan proje numarasıyla; yoksa satır yok', () => {
    expect(kayitDurumuMetni(null, satirlar)).toBeUndefined()
    expect(kayitDurumuMetni(SORUNSUZ, satirlar)).toBeUndefined()
    expect(kayitDurumuMetni({ ...SORUNSUZ, bekleyenProjeler: ['P-0001'] }, satirlar)).toBe('Kaydedilmeyi bekliyor · Rupatadin 10 mg Tablet')
    expect(kayitDurumuMetni({ ...SORUNSUZ, bekleyenProjeler: ['P-0002', 'P-0003'] }, satirlar)).toBe('Kaydedilmeyi bekliyor · P-0002, Ürün Y')
  })

  it('MIM-53: program kapanırken "Kaydediliyor…" ve düzenleme kapalı', () => {
    expect(kayitDurumuMetni({ ...SORUNSUZ, bekleyenProjeler: ['P-0001'], kaydediliyor: true }, satirlar)).toBe('Kaydediliyor…')
    expect(duzenlemeAcik(SORUNSUZ)).toBe(true)
    expect(duzenlemeAcik({ ...SORUNSUZ, kaydediliyor: true })).toBe(false)
  })
})
