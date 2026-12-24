import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('./yardimci/webdav')).webdavTaklidi(await asil()))
import { BAKIM_BOLUMU, kayitYaz, klasorYapisiniKur, milestoneTanimiKur, milestoneTanimKaydiniOku, VARSAYILAN_MILESTONE_ADI, VARSAYILAN_MILESTONE_TANIMI, VERI_SEMA_SURUMU } from '../../../ortak/veri/src/index'
import { webdav } from './yardimci/webdav'

// TASARIM.md "16 Milestone ve bağlı görevler" tablosu (testte ayrıca yazıldı; kodla karşılaştırılır).
const TABLO: [faz: number, no: number, ad: string, gorevler: number[]][] = [
  [1, 1, 'Patent incelemesi / literatür taraması', [1]],
  [1, 2, 'DMF incelemesi ve etkin madde siparişi', [2]],
  [1, 3, 'Kolon-reaktif-standart-impürite siparişi', [3]],
  [1, 4, 'Referans ürün siparişi', [4]],
  [2, 5, 'Hammadde analizleri', [5]],
  [2, 6, 'Deneme üretimleri ve analizleri', [6]],
  [2, 7, 'Analitik metot geliştirme', [7]],
  [3, 8, 'Analitik metot validasyonu', [10]],
  [3, 9, 'Scale-up üretimi ve analizleri', [8, 9]],
  [3, 10, 'PV üretimleri ve analizleri', [31]],
  [3, 11, 'Stabilite takibi', [16, 20]],
  [4, 12, 'BE numunesi üretimi ve analizleri', [13, 14]],
  [4, 13, 'Test/referans ürün in vitro çalışmaları', [32]],
  [4, 14, 'BE/BY klinik çalışma süreci', [15, 17]],
  [5, 15, 'CTD hazırlanması ve ruhsata iletilmesi', [21]],
  [5, 16, 'Bakanlık başvurusu', [24]]
]
const FAZLAR = ['Hazırlık / Tedarik', 'Geliştirme', 'Scale-up ve validasyonlar', 'Klinik çalışmalar', 'Ruhsat']
const BAGLANMAYANLAR = [11, 12, 18, 19, 22, 23, 25, 26, 27, 28, 29, 30]

describe('Milestone tanımı (F1-24)', () => {
  let tmp: string
  let kok: string

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-milestone-'))
    kok = join(tmp, 'ag')
    mkdirSync(kok)
    await klasorYapisiniKur(kok)
  })

  afterEach(() => {
    webdav.kapat()
    rmSync(tmp, { recursive: true, force: true })
  })

  it('Bitti: 16 adım, 5 faz ve 20 bağlı görev tablodakiyle aynı (Milestone 11 → görev 16 ve 20)', async () => {
    expect(await milestoneTanimiKur(kok)).toMatchObject({ durum: 'yazıldı' })
    expect(readdirSync(join(kok, 'sistem')).filter((a) => a.startsWith('milestone_'))).toHaveLength(1)
    const t = (await milestoneTanimKaydiniOku(kok))!.tanim
    expect(t.fazlar).toEqual(FAZLAR.map((ad, i) => ({ no: i + 1, ad })))
    expect(t.adimlar).toEqual(TABLO.map(([faz, no, ad, gorevler]) => ({ no, ad, faz, gorevler })))
    expect(t.adimlar).toHaveLength(16)
    const bagli = t.adimlar.flatMap((a) => a.gorevler)
    expect(bagli).toHaveLength(20)
    expect(new Set(bagli).size).toBe(20) // bir görev tek adıma bağlı
    expect(t.adimlar.find((a) => a.no === 11)?.gorevler).toEqual([16, 20])
    const tum = Array.from({ length: 32 }, (_, i) => i + 1)
    expect(tum.filter((g) => !bagli.includes(g))).toEqual(BAGLANMAYANLAR)
  })

  it('Bölüm zaten varsa yazılmıyor (değiştirilmiş bağlantılar korunur)', async () => {
    await milestoneTanimiKur(kok)
    expect(await milestoneTanimiKur(kok)).toEqual({ durum: 'zaten var' })
    expect(readdirSync(join(kok, 'sistem')).filter((a) => a.startsWith('milestone_'))).toHaveLength(1)
  })

  const varsayilan = { ad: VARSAYILAN_MILESTONE_ADI, tanim: VARSAYILAN_MILESTONE_TANIMI }

  it('BT-042: tanım kaydı yoksa program içindeki varsayılan tanım; ağa yazılmıyor (sistem klasörü de olmayabilir)', async () => {
    webdav.kur(kok)
    expect(await milestoneTanimKaydiniOku(kok)).toEqual(varsayilan)
    rmSync(join(kok, 'sistem'), { recursive: true })
    for (const yokKodu of ['ENOENT', 'EIO']) {
      webdav.kur(kok, { yokKodu })
      expect(await milestoneTanimKaydiniOku(kok)).toEqual(varsayilan)
      expect(new Set(webdav.islemler.map((x) => x.islem))).toEqual(new Set(['readdir']))
    }
  })

  it('BT-042: sistem klasörü tam o sırada açıldıysa (ilk proje oluşurken) varsayılan tanım yine bulunuyor', async () => {
    rmSync(join(kok, 'sistem'), { recursive: true })
    webdav.kur(kok, {
      hata: (i, yol) => {
        if (i === 'readdir' && yol === '') mkdirSync(join(kok, 'sistem'))
        return null
      }
    })
    expect(await milestoneTanimKaydiniOku(kok)).toEqual(varsayilan)
    expect(webdav.islemler.map((x) => x.yol)).toEqual(['sistem', '', 'sistem'])
  })

  it.each(['ENOENT', 'EIO'])('BT-042: liste alınamıyorsa (%s) ya da kayıt var ama okunamıyorsa varsayılan kullanılmıyor', async (kod) => {
    webdav.kur(kok, { hata: (i, yol) => (i === 'readdir' && yol === 'sistem' ? kod : null) }) // klasör üst listede var
    expect(await milestoneTanimKaydiniOku(kok)).toBeNull()
    webdav.kur(kok, { hata: () => kod }) // ağ yok
    expect(await milestoneTanimKaydiniOku(kok)).toBeNull()
    webdav.kapat()
    await milestoneTanimiKur(kok)
    webdav.kur(kok, { hata: (i) => (i === 'readFile' ? kod : null) })
    expect(await milestoneTanimKaydiniOku(kok)).toBeNull()
  })

  it('Bakım açıksa yazılmıyor (D8)', async () => {
    await kayitYaz(join(kok, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n: 1, dayanak: [], tarih: '2026-12-21T09:00:00.000Z', veri: { acik: true }, degisenAlanlar: [] })
    expect(await milestoneTanimiKur(kok, { bakimKoku: kok })).toEqual({ durum: 'bakım modu' })
    expect(readdirSync(join(kok, 'sistem')).filter((a) => a.startsWith('milestone_'))).toEqual([])
  })
})
