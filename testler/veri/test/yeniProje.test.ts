import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { bolumuOku, klasorYapisiniKur, PROJE_BOLUMLERI, projeKimligi, projeleriOku, yeniProjeOlustur, type BilgiDosyasiVerisi } from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'

describe('yeni proje (F1-18; yerel geçici klasör)', () => {
  let kok: string
  let projeler: string

  beforeEach(async () => {
    kok = mkdtempSync(join(tmpdir(), 'arge-proje-'))
    await klasorYapisiniKur(kok)
    projeler = join(kok, 'projeler')
  })

  afterEach(() => {
    rmSync(kok, { recursive: true, force: true })
  })

  async function projeyiDenetle(kimlik: string): Promise<void> {
    const klasor = join(projeler, kimlik)
    expect(statSync(join(klasor, 'dokumanlar')).isDirectory()).toBe(true)
    expect(readdirSync(join(klasor, 'dokumanlar'))).toEqual([])
    const dosyalar = readdirSync(klasor).filter((a) => a.endsWith('.dat'))
    expect(dosyalar.length).toBe(PROJE_BOLUMLERI.length)
    for (const bolum of PROJE_BOLUMLERI) {
      const b = await bolumuOku(klasor, bolum)
      expect(b.kayitlar.size).toBe(1)
      expect(b.esas?.kayit.n).toBe(1)
      expect(b.esas?.kayit.dayanak).toEqual([])
      expect(b.bozukDosyaVar).toBe(false)
    }
  }

  it('Boş projeler klasöründe P-0001 oluşuyor: dokumanlar\\ ve on bölümün ilk kaydı', async () => {
    const s = await projeOlustur(kok, { veriler: { genel: { ad: 'Deneme' } }, tarih: new Date('2026-12-21T09:00:00Z') })
    expect(s.kimlik).toBe('P-0001')
    expect(Object.keys(s.kayitlar).sort()).toEqual([...PROJE_BOLUMLERI].sort())
    await projeyiDenetle('P-0001')
    const genel = await bolumuOku(join(projeler, 'P-0001'), 'genel')
    expect(genel.esas?.kayit.veri).toEqual({ ad: 'Deneme' })
    expect(genel.esas?.kayit.tarih).toBe('2026-12-21T09:00:00.000Z')
    expect((await bolumuOku(join(projeler, 'P-0001'), 'tedarik')).esas?.kayit.veri).toEqual({})
  })

  it('Bitti: iki yazar aynı anda proje oluşturunca iki ayrı proje oluşuyor', async () => {
    const [a, b] = await Promise.all([projeOlustur(kok), projeOlustur(kok)])
    expect(a.kimlik).not.toBe(b.kimlik)
    expect([a.kimlik, b.kimlik].sort()).toEqual(['P-0001', 'P-0002'])
    expect(readdirSync(projeler).sort()).toEqual(['P-0001', 'P-0002'])
    await projeyiDenetle('P-0001')
    await projeyiDenetle('P-0002')
    const okunan = await projeleriOku(projeler)
    expect(okunan.map((p) => p.bolumler.size)).toEqual([10, 10])
  })

  it('Beş yazar aynı anda: beş ayrı proje, her biri eksiksiz', async () => {
    const sonuclar = await Promise.all(Array.from({ length: 5 }, () => projeOlustur(kok)))
    const kimlikler = sonuclar.map((s) => s.kimlik).sort()
    expect(new Set(kimlikler).size).toBe(5)
    expect(kimlikler).toEqual(['P-0001', 'P-0002', 'P-0003', 'P-0004', 'P-0005'])
    for (const k of kimlikler) await projeyiDenetle(k)
  })

  it('Numara, en büyük numaranın bir fazlası; biçime uymayan girdiler sayılmıyor', async () => {
    mkdirSync(join(projeler, 'P-0001'))
    mkdirSync(join(projeler, 'P-0005'))
    mkdirSync(join(projeler, 'P-x12'))
    writeFileSync(join(projeler, 'P-0099'), 'dosya') // dosya da olsa numara alınmış sayılır
    mkdirSync(join(projeler, 'baska'))
    const s = await projeOlustur(kok)
    expect(s.kimlik).toBe('P-0100')
  })

  it('Var olan proje klasörüne dokunulmuyor', async () => {
    mkdirSync(join(projeler, 'P-0001'))
    writeFileSync(join(projeler, 'P-0001', 'genel_r1_aaaaaaaa.dat'), 'eski')
    const s = await projeOlustur(kok)
    expect(s.kimlik).toBe('P-0002')
    expect(readdirSync(join(projeler, 'P-0001'))).toEqual(['genel_r1_aaaaaaaa.dat'])
  })

  it('F2-28: verilen ürün adı ilk kayda yazılıyor; öteki alanlar şablondaki gibi boş', async () => {
    const s = await projeOlustur(kok, { urunAdi: 'Ürün X' })
    const bos = await projeOlustur(kok)
    const genel = async (p: typeof s) => (await bolumuOku(p.klasor, 'genel')).esas!.kayit
    const beklenen = structuredClone((await genel(bos)).veri) as BilgiDosyasiVerisi
    beklenen.bilgiBolumleri.genel.alanlar.urun_adi.deger = 'Ürün X'
    expect(await genel(s)).toMatchObject({ n: 1, dayanak: [], veri: beklenen })
    expect(readdirSync(s.klasor).filter((d) => d.startsWith('genel_'))).toHaveLength(1)
  })

  it('Proje kimliği biçimi', () => {
    expect(projeKimligi(1)).toBe('P-0001')
    expect(projeKimligi(9999)).toBe('P-9999')
    expect(projeKimligi(10000)).toBe('P-10000')
  })

  it('projeler\\ klasörü yoksa hata fırlatılıyor, hiçbir şey oluşturulmuyor', async () => {
    await expect(yeniProjeOlustur(join(kok, 'yok'))).rejects.toMatchObject({ code: 'ENOENT' }) // kök yok: kaynaklar 0, mkdir ENOENT
    expect(readdirSync(kok).sort()).toEqual(['cop_kutusu', 'hata_kayitlari', 'ozetler', 'projeler', 'sistem', 'yedekler'])
  })
})
