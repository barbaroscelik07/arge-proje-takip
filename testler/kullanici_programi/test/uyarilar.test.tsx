import { execFileSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { bolumuOku, kayitYaz, klasorYapisiniKur, VERI_SEMA_SURUMU } from '@arge/veri'
import type { ProgramDurumu } from '../../../kullanici_programi/src/kopru'
import { ProgramDurumuIzleyici, YAZMA_DENEMESI_BOYUTU, yerelYazmaDenemesi } from '../../../kullanici_programi/src/main/programDurumu'
import { veriIsleyicileri, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { kopruyuKur } from '../../../kullanici_programi/src/main/kurulum'
import { BAGLANTI_UYARILARI } from '../../../kullanici_programi/src/renderer/src/BaglantiUyarisi'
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
const SORUNSUZ: ProgramDurumu = { baglanti: 'hazır', bakim: 'kapalı', yerelDiskHatasi: null, guncellemeGerekiyor: false, bozukDosyaOlanProjeler: [] }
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
    // Ağa ulaşılamıyorsa sistem\ uyarısı ayrıca gösterilmiyor (aynı nedenden)
    expect(kimlikler({ ...SORUNSUZ, baglanti: 'ulaşılamıyor', bakim: 'bilinmiyor' })).toEqual(['baglanti'])
    // Birden çok durum birlikte
    expect(kimlikler({ baglanti: 'hazır', bakim: 'açık', yerelDiskHatasi: 'EIO', guncellemeGerekiyor: true, bozukDosyaOlanProjeler: ['P-0002'] })).toEqual(['yerel-disk', 'bakim-modu', 'guncelleme-gerekiyor', 'bozuk-dosya'])
    expect(renderToStaticMarkup(<Uyarilar liste={uyarilar({ ...SORUNSUZ, bakim: 'açık' })} />)).toBe(`<div><div role="alert" data-uyari="bakim-modu">${UYARI_METINLERI['bakim-modu']}</div></div>`)
    expect(renderToStaticMarkup(<Uyarilar liste={[]} />)).toBe('')
  })

  it('Bitti: bakım modunda düzenleme kapalı', () => {
    expect(duzenlemeAcik({ ...SORUNSUZ, bakim: 'açık' })).toBe(false)
    expect(duzenlemeAcik(SORUNSUZ)).toBe(true)
    expect(duzenlemeAcik({ ...SORUNSUZ, bakim: 'bilinmiyor' })).toBe(true) // kayıtlar bekler, düzenleme sürer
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
  const kaydet = (istek: unknown) => isleyiciler.kaydet!(istek) as Promise<{ durum: string }>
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
    expect(k.durum).toBe('kaydedilemedi')
    expect(kimlikler(await durum())).toContain('yerel-disk')
    // Bağlantı gelince gönderim de yerel diski okuyamıyor: uyarı sürüyor
    renameSync(`${ortam.agYolu}_x`, ortam.agYolu)
    await izleyici.denetle()
    expect(kimlikler(await durum())).toEqual(['yerel-disk'])
    // Disk düzelince uyarı kalkıyor
    rmSync(join(ortam.yerelKok, 'bekleyen'))
    await izleyici.denetle()
    expect(kimlikler(await durum())).toEqual([])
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

  it('RET 1: ağ yokken yapılan denetim yerel disk uyarısını kaldırmıyor; deneme yazması başarılı olunca kalkıyor', async () => {
    const p = await projeOku()
    writeFileSync(join(ortam.yerelKok, 'bekleyen'), 'klasör değil')
    renameSync(ortam.agYolu, `${ortam.agYolu}_x`)
    expect((await kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: p.bolumler.tedarik.esas!.ad, veri: { x: 1 } })).durum).toBe('kaydedilemedi')
    await izleyici.denetle() // ağ yok: disk denenmedi
    expect(kimlikler(await durum())).toEqual(['baglanti', 'yerel-disk'])
    await izleyici.denetle()
    expect(kimlikler(await durum())).toContain('yerel-disk')
    // Disk düzeldi; ağ hâlâ yok: kayıt bekletilebildi ama uyarıyı yalnızca deneme yazması kaldırıyor (MIM-42)
    rmSync(join(ortam.yerelKok, 'bekleyen'))
    expect((await kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: p.bolumler.tedarik.esas!.ad, veri: { x: 2 } })).durum).toBe('bekliyor')
    expect(kimlikler(await durum())).toEqual(['baglanti', 'yerel-disk'])
    await izleyici.denetle() // ağ yok; deneme yazması başarılı
    expect(kimlikler(await durum())).toEqual(['baglanti'])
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
      expect(await yerelYazmaDenemesi(bekleyen)).not.toBeNull()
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

  describe('MIM-42', () => {
    const DISK_DOLU = Object.assign(new Error('ENOSPC: no space left on device'), { code: 'ENOSPC' })

    it('Bitti: dosya oluşup içi yazılamıyorken birkaç denetim sonunda klasörde deneme dosyası kalmıyor', async () => {
      const bekleyen = join(ortam.yerelKok, 'bekleyen')
      const dolu = new ProgramDurumuIzleyici(ortam, 'hazır', undefined, {
        yazmaDenemesi: (k) => yerelYazmaDenemesi(k, { icerikYaz: async () => Promise.reject(DISK_DOLU) }) // dosya oluştu, içi yazılamadı
      })
      dolu.yerelDiskYazilamadi('ENOSPC')
      for (let i = 0; i < 4; i++) await dolu.denetle()
      expect(dolu.durum().yerelDiskHatasi).toBe('ENOSPC') // uyarı kalıyor
      expect(readdirSync(bekleyen).filter((a) => a.startsWith('yazma_denemesi_'))).toEqual([])
      // Yazma denemesi işlevi tek başına da: hata kodu döner, dosya kalmaz
      expect(await yerelYazmaDenemesi(bekleyen, { icerikYaz: async () => Promise.reject(DISK_DOLU) })).toBe('ENOSPC')
      expect(readdirSync(bekleyen)).toEqual([])
    })

    it('Bitti: denetim sürerken yerel disk uyarısı çıkınca denetim bittiğinde uyarı duruyor (başka uyarılar da)', async () => {
      const bos = { gonderilenler: [], bekleyenler: [], guncellemeGerekiyor: [], bozuklar: [] }
      let iz: ProgramDurumuIzleyici
      iz = new ProgramDurumuIzleyici(ortam, 'hazır', undefined, {
        gonder: async () => {
          // denetim sürerken: kaydetme yerel diske yazamadı, açılan projede yeni şemalı bölüm görüldü
          iz.yerelDiskYazilamadi('ENOSPC')
          iz.guncellemeGerekiyorGoruldu()
          return bos
        }
      })
      expect(iz.durum().yerelDiskHatasi).toBeNull() // denetim başlarken uyarı yok
      await iz.denetle()
      expect(kimlikler(iz.durum())).toEqual(['yerel-disk', 'guncelleme-gerekiyor'])
    })

    it('Bitti: deneme dosyasının boyutu en az 64 KB', async () => {
      const bekleyen = join(ortam.yerelKok, 'bekleyen')
      const boyutlar: number[] = []
      const sonuc = await yerelYazmaDenemesi(bekleyen, {
        icerikYaz: async (f, veri) => {
          await f.writeFile(veri)
          boyutlar.push((await f.stat()).size) // diske yazılan gerçek boyut
        }
      })
      expect(sonuc).toBeNull()
      expect(YAZMA_DENEMESI_BOYUTU).toBeGreaterThanOrEqual(64 * 1024)
      expect(boyutlar).toHaveLength(1)
      expect(boyutlar[0]).toBeGreaterThanOrEqual(64 * 1024)
      expect(readdirSync(bekleyen)).toEqual([]) // başarılı yazmadan sonra da silindi
    })
  })

  it('MIM-43 · Bitti: uyarı açıkken deneme sürerken yeni bir yerel yazma hatası gelirse denetim bitince uyarı duruyor; sonraki başarılı denemede kalkıyor', async () => {
    let iz: ProgramDurumuIzleyici
    let araHata = true
    iz = new ProgramDurumuIzleyici(ortam, 'hazır', undefined, {
      yazmaDenemesi: async (k) => {
        const sonuc = await yerelYazmaDenemesi(k) // deneme başarılı
        if (araHata) iz.yerelDiskYazilamadi('ENOSPC') // deneme sürerken bir kayıt yerel diske yazılamadı
        return sonuc
      }
    })
    iz.yerelDiskYazilamadi('ENOSPC') // uyarı zaten açık
    await iz.denetle()
    expect(iz.durum().yerelDiskHatasi).toBe('ENOSPC')
    araHata = false
    await iz.denetle() // araya yeni hata girmeyen başarılı deneme
    expect(iz.durum().yerelDiskHatasi).toBeNull()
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
