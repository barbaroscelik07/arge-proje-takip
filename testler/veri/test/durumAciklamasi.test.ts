import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { bolumuOku, cakismalariBul, durumAciklamasiniDegistir, durumAciklamasiOku, kayitYazVeyaBeklet, klasorYapisiniKur, VERI_SEMA_SURUMU } from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'

describe('durum açıklaması geçmişi (F1-23)', () => {
  let tmp: string
  let kok: string

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-durum-'))
    kok = join(tmp, 'ag')
    mkdirSync(kok)
    await klasorYapisiniKur(kok)
  })

  afterEach(() => {
    rmSync(tmp, { recursive: true, force: true })
  })

  it('Bitti: üç değişiklikten sonra iki eski hal tarihleriyle duruyor; güncel açıklama ayrı okunuyor (genel bölümünde, kayıtlarla)', async () => {
    const p = await projeOlustur(kok, { veriler: { genel: { ad: 'Ürün X', oncelik: 'Yüksek' } } })
    const tarihler = ['2026-12-01T09:00:00.000Z', '2026-12-08T10:30:00.000Z', '2026-12-15T14:00:00.000Z']
    const metinler = ['Referans ürün bekleniyor', 'Deneme üretimleri sürüyor', 'Stabilite başladı']
    let son = p.kayitlar.genel
    for (let i = 0; i < 3; i++) {
      const s = await bolumuOku(p.klasor, 'genel')
      const veri = durumAciklamasiniDegistir(s.esas!.kayit.veri, metinler[i], new Date(tarihler[i]))
      const r = await kayitYazVeyaBeklet(kok, 'projeler/P-0001', { sema: VERI_SEMA_SURUMU, bolum: 'genel', n: i + 2, dayanak: [son], tarih: tarihler[i], veri, degisenAlanlar: ['durumAciklamasi', 'durumAciklamasiGecmisi'] }, join(tmp, 'bekleyen'))
      expect(r.durum).toBe('yazıldı')
      son = (r as { ad: string }).ad
    }
    const s = await bolumuOku(p.klasor, 'genel')
    expect(cakismalariBul(s).dalUclari).toEqual([])
    const okunan = durumAciklamasiOku(s.esas!.kayit.veri)
    expect(okunan.guncel).toEqual({ metin: 'Stabilite başladı', tarih: tarihler[2] })
    expect(okunan.gecmis).toEqual([
      { metin: 'Referans ürün bekleniyor', tarih: tarihler[0] },
      { metin: 'Deneme üretimleri sürüyor', tarih: tarihler[1] }
    ])
    expect(s.esas!.kayit.veri).toMatchObject({ ad: 'Ürün X', oncelik: 'Yüksek' }) // öteki alanlar duruyor
  })

  it('Aynı açıklama yeniden girilince geçmişe eklenmiyor; girdi değiştirilmiyor', () => {
    const a = durumAciklamasiniDegistir({ ad: 'X' }, 'Bir', new Date('2026-12-01T00:00:00Z'))
    const kopya = structuredClone(a)
    const b = durumAciklamasiniDegistir(a, 'Bir', new Date('2026-12-02T00:00:00Z'))
    expect(b).toEqual(a)
    const c = durumAciklamasiniDegistir(a, 'İki', new Date('2026-12-03T00:00:00Z'))
    expect(a).toEqual(kopya) // girdi değişmedi
    expect(durumAciklamasiOku(c)).toEqual({ guncel: { metin: 'İki', tarih: '2026-12-03T00:00:00.000Z' }, gecmis: [{ metin: 'Bir', tarih: '2026-12-01T00:00:00.000Z' }] })
  })

  it('Açıklaması olmayan ya da biçimi bozuk veri', () => {
    expect(durumAciklamasiOku({})).toEqual({ guncel: null, gecmis: [] })
    expect(durumAciklamasiOku(null)).toEqual({ guncel: null, gecmis: [] })
    expect(durumAciklamasiOku({ durumAciklamasi: 'düz metin', durumAciklamasiGecmisi: [{ metin: 'a' }, { metin: 'b', tarih: 't' }] })).toEqual({ guncel: null, gecmis: [{ metin: 'b', tarih: 't' }] })
    expect(durumAciklamasiOku(durumAciklamasiniDegistir(undefined, 'İlk', new Date('2026-12-01T00:00:00Z')))).toEqual({ guncel: { metin: 'İlk', tarih: '2026-12-01T00:00:00.000Z' }, gecmis: [] })
  })
})
