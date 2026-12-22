import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BAKIM_BOLUMU, bolumuOku, kayitYaz, klasorYapisiniKur, sonSablonuOku, VARSAYILAN_SABLON_V1, varsayilanSablonuKur, VERI_SEMA_SURUMU, yeniProjeOlustur, type ProjeGorevleriVerisi } from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'

// TASARIM.md "32 varsayılan görev (şablon v1)" ve "9 görev grubu" tabloları (testte ayrıca yazıldı; kodla karşılaştırılır).
const GOREVLER: Record<number, string> = {
  1: 'Etkin madde patent incelemesi',
  2: 'DMF incelemesi ve Etkin madde siparişi',
  3: 'Kolon-reaktif-standart-impürite siparişi',
  4: 'Referans ürün siparişi',
  5: 'Hammadde analizleri',
  6: 'Deneme üretimleri ve analizleri',
  7: 'Analitik metot geliştirme çalışmaları',
  8: 'Scale-up üretimi',
  9: 'Scale-up üretimi analizleri',
  10: 'Analitik metot validasyon çalışmaları',
  11: 'Stabilite takibi (3-12 ay)',
  12: 'Patent değerlendirmesi',
  13: 'Pilot BE numunesi üretimi',
  14: 'Pilot BE numunesi analizleri & MB analizi',
  15: 'Pilot BE çalışması',
  16: 'Stabilite takibi başlatılması',
  17: 'Pivotal BE çalışması',
  18: 'Optimizasyon deneme üretimleri',
  19: 'Optimizasyon deneme analizleri',
  20: 'Stabilite 6. ay analizleri',
  21: 'İlgili dokümanlarının hazırlanması ve Ruhsat departmanına iletilmesi',
  22: "Analitik metot transfer çalışmaları (KKL'ye)",
  23: "İlgili dosyaların üretim, KG ve KKL'ye iletilmesi",
  24: 'Bakanlık başvurusu',
  25: 'Zımba/Blister/Dolum kalıp mevcut durumu ve sipariş durumunun takibi',
  26: 'Hammadde mevcut stok durumu ve sipariş durumunun takibi',
  27: 'Ambalaj malzemesi mevcut durumu ve sipariş durumunun takibi',
  28: 'Lansman üretimlerine eşlik edilmesi',
  29: 'Yönetim onayı / Go-No Go değerlendirmesi',
  30: 'Proje kapanışı ve son değerlendirme raporu',
  31: 'PV üretimleri ve analizleri',
  32: 'Test/referans ürün in vitro çalışmaları'
}
const GRUPLAR: [no: number, ad: string, gorevler: number[]][] = [
  [1, 'Patent ve kaynak araştırmaları', [1, 12]],
  [2, 'Hammadde ve malzeme tedariki', [2, 3, 4]],
  [3, 'Formülasyon geliştirme', [6, 18, 19]],
  [4, 'Analitik geliştirme', [5, 7, 10, 22]],
  [5, 'Scale-up ve validasyon', [8, 9, 31]],
  [6, 'Stabilite çalışmaları', [16, 20, 11]],
  [7, 'BE/BY ve klinik çalışmalar', [13, 14, 15, 17, 32]],
  [8, 'Ruhsatlandırma', [21, 24]],
  [9, 'Lansman hazırlıkları ve proje kapanışı', [23, 25, 26, 27, 28, 29, 30]]
]
// Projedeki görevler sırasıyla (F2-16a: kimlik → görev ve gorevSirasi).
const projeGorevListesi = (g: ProjeGorevleriVerisi): { no: number; ad: string; grup: number }[] => g.gorevSirasi.map((k) => g.gorevler[k])
const BEKLENEN_GOREVLER = GRUPLAR.flatMap(([grup, , gorevler]) => gorevler.map((no) => ({ no, ad: GOREVLER[no], grup })))

describe('varsayılan şablon v1 (F1-25)', () => {
  let tmp: string
  let kok: string
  const sablonlar = (): string => join(kok, 'sistem', 'sablonlar')

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-sablon-'))
    kok = join(tmp, 'ag')
    mkdirSync(kok)
    await klasorYapisiniKur(kok)
  })

  afterEach(() => {
    rmSync(tmp, { recursive: true, force: true })
  })

  it('Bitti: 9 grup, 32 görev ve görev adları TASARIM.md tablolarıyla aynı; yeni projede 32 görev var', async () => {
    expect(await varsayilanSablonuKur(kok)).toMatchObject({ durum: 'yazıldı' }) // sistem\sablonlar\ de oluşuyor
    expect(readdirSync(sablonlar()).filter((a) => a.startsWith('sablon_v1_'))).toHaveLength(1)
    const s = (await sonSablonuOku(kok))!
    expect(s.surum).toBe(1)
    expect(s.gruplar).toEqual(GRUPLAR.map(([no, ad, gorevler]) => ({ no, ad, gorevler })))
    expect(s.gorevler).toEqual(BEKLENEN_GOREVLER)
    expect(s.gorevler).toHaveLength(32)
    expect(new Set(s.gorevler.map((g) => g.no)).size).toBe(32)
    expect(s.gorevler.map((g) => g.no).sort((a, b) => a - b)).toEqual(Array.from({ length: 32 }, (_, i) => i + 1))

    const p = await projeOlustur(kok)
    const gorevler = (await bolumuOku(p.klasor, 'gorevler')).esas!.kayit.veri as ProjeGorevleriVerisi
    expect(gorevler.sablonSurumu).toBe(1)
    expect(projeGorevListesi(gorevler)).toHaveLength(32)
    expect(projeGorevListesi(gorevler)).toEqual(BEKLENEN_GOREVLER)
    expect(gorevler.grupSirasi.map((k) => gorevler.gruplar[k])).toEqual(GRUPLAR.map(([no, ad]) => ({ no, ad })))
    // F2-16a: kalıcı kimlik görev numarası; gruptaki sıra gorevSirasi'ndan
    expect(Object.keys(gorevler.gorevler).sort()).toEqual(Array.from({ length: 32 }, (_, i) => String(i + 1)).sort())
    expect(gorevler.gorevSirasi.filter((k) => gorevler.gorevler[k].grup === 6)).toEqual(['16', '20', '11'])
  })

  it('Şablon zaten varsa yazılmıyor', async () => {
    await varsayilanSablonuKur(kok)
    expect(await varsayilanSablonuKur(kok)).toEqual({ durum: 'zaten var' })
    expect(readdirSync(sablonlar())).toHaveLength(1)
  })

  it('Şablon kurulmamışsa yeni projeye varsayılan şablon v1 kopyalanıyor', async () => {
    expect(await sonSablonuOku(kok)).toBeNull()
    const p = await projeOlustur(kok)
    expect(projeGorevListesi((await bolumuOku(p.klasor, 'gorevler')).esas!.kayit.veri as ProjeGorevleriVerisi)).toEqual(BEKLENEN_GOREVLER)
  })

  it('Yeni proje en son şablon sürümünü kullanıyor', async () => {
    await varsayilanSablonuKur(kok)
    const v2 = { ...structuredClone(VARSAYILAN_SABLON_V1), surum: 2, gorevler: [...VARSAYILAN_SABLON_V1.gorevler, { no: 33, ad: 'Ek görev', grup: 9 }] }
    await kayitYaz(sablonlar(), { sema: VERI_SEMA_SURUMU, bolum: 'sablon_v2', n: 1, dayanak: [], tarih: '2026-12-21T09:00:00.000Z', veri: v2, degisenAlanlar: [] })
    const p = await projeOlustur(kok)
    const g = (await bolumuOku(p.klasor, 'gorevler')).esas!.kayit.veri as ProjeGorevleriVerisi
    expect(g.sablonSurumu).toBe(2)
    expect(projeGorevListesi(g)).toHaveLength(33)
  })

  it('En son şablon sürümü okunamıyorsa proje oluşturulmuyor (eski sürüme sessizce dönülmüyor)', async () => {
    await varsayilanSablonuKur(kok)
    writeFileSync(join(sablonlar(), 'sablon_v2_r1_deadbeef.dat'), '{bozuk')
    expect(await yeniProjeOlustur(kok)).toEqual({ durum: 'okunamadı', kaynaklar: [{ kaynak: 'sablon', hata: 'SABLON_OKUNAMADI' }] })
    expect(readdirSync(join(kok, 'projeler'))).toEqual([])
  })

  it('Proje verisiyle görevler verilirse şablon kullanılmıyor', async () => {
    const p = await projeOlustur(kok, { veriler: { gorevler: { ozel: true } } })
    expect((await bolumuOku(p.klasor, 'gorevler')).esas!.kayit.veri).toEqual({ ozel: true })
  })

  it('Bakım açıksa şablon yazılmıyor ve klasör oluşturulmuyor (D8)', async () => {
    await kayitYaz(join(kok, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n: 1, dayanak: [], tarih: '2026-12-21T09:00:00.000Z', veri: { acik: true }, degisenAlanlar: [] })
    expect(await varsayilanSablonuKur(kok, { bakimKoku: kok })).toEqual({ durum: 'bakım modu' })
    expect(readdirSync(join(kok, 'sistem'))).not.toContain('sablonlar')
  })
})
