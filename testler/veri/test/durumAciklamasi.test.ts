import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { bolumuOku, cakismalariBul, durumAciklamasiniDegistir, durumAciklamasiOku, kayitYazVeyaBeklet, klasorYapisiniKur, VERI_SEMA_SURUMU, yeniProjeBilgiVerileri, VARSAYILAN_BILGI_BOLUMLERI } from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'

// Şablondan gelen boş genel verisi (Proje Durumu bölümü iki kutuyla).
const bosGenel = (): Record<string, unknown> => yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI).genel as unknown as Record<string, unknown>

describe('durum açıklaması: iki kutu (F1-23, F2-13)', () => {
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

  it('Bitti (F2-13): iki kutudan birinin değişmesi yalnızca onun geçmişine yazılıyor (genel bölümünde, kayıtlarla)', async () => {
    const p = await projeOlustur(kok)
    const tarihler = ['2026-12-01T09:00:00.000Z', '2026-12-08T10:30:00.000Z', '2026-12-15T14:00:00.000Z', '2026-12-18T08:00:00.000Z']
    const degisiklikler: [kutu: 'formulasyon' | 'analitik', metin: string][] = [
      ['formulasyon', 'Deneme üretimleri sürüyor'],
      ['analitik', 'Metot geliştirme başladı'],
      ['formulasyon', 'Pivotal BE numunesi üretildi'],
      ['formulasyon', 'BE çalışması devam ediyor']
    ]
    let son = p.kayitlar.genel
    for (let i = 0; i < degisiklikler.length; i++) {
      const s = await bolumuOku(p.klasor, 'genel')
      const veri = durumAciklamasiniDegistir(s.esas!.kayit.veri, degisiklikler[i][0], degisiklikler[i][1], new Date(tarihler[i]))
      const r = await kayitYazVeyaBeklet(kok, 'projeler/P-0001', { sema: VERI_SEMA_SURUMU, bolum: 'genel', n: i + 2, dayanak: [son], tarih: tarihler[i], veri, degisenAlanlar: [] }, join(tmp, 'bekleyen'))
      expect(r.durum).toBe('yazıldı')
      son = (r as unknown as { ad: string }).ad
    }
    const s = await bolumuOku(p.klasor, 'genel')
    expect(cakismalariBul(s).dalUclari).toEqual([])
    const veri = s.esas!.kayit.veri
    expect(durumAciklamasiOku(veri, 'formulasyon')).toEqual({
      guncel: { metin: 'BE çalışması devam ediyor', tarih: tarihler[3] },
      gecmis: [
        { metin: 'Deneme üretimleri sürüyor', tarih: tarihler[0] },
        { metin: 'Pivotal BE numunesi üretildi', tarih: tarihler[2] }
      ]
    })
    // Analitik kutusu yalnızca kendi tek değişikliğini taşıyor; Formülasyon değişiklikleri onun geçmişine yazılmadı
    expect(durumAciklamasiOku(veri, 'analitik')).toEqual({ guncel: { metin: 'Metot geliştirme başladı', tarih: tarihler[1] }, gecmis: [] })
  })

  it('Bir kutunun değişmesi öteki kutuya ve genel bölümünün öteki alanlarına dokunmuyor; girdi değişmiyor', () => {
    const a = durumAciklamasiniDegistir(bosGenel(), 'analitik', 'Validasyon tamamlandı', new Date('2026-12-11T00:00:00Z'))
    const kopya = structuredClone(a)
    const b = durumAciklamasiniDegistir(a, 'formulasyon', 'BE sürüyor', new Date('2026-12-18T00:00:00Z'))
    expect(a).toEqual(kopya)
    const fark = structuredClone(b) as { bilgiBolumleri: { durum: { alanlar: Record<string, unknown> } } }
    const onceki = structuredClone(a) as typeof fark
    delete fark.bilgiBolumleri.durum.alanlar.formulasyon_aciklamasi
    delete onceki.bilgiBolumleri.durum.alanlar.formulasyon_aciklamasi
    expect(fark).toEqual(onceki) // formülasyon kutusu dışında hiçbir şey değişmedi
    expect(durumAciklamasiOku(b, 'analitik')).toEqual({ guncel: { metin: 'Validasyon tamamlandı', tarih: '2026-12-11T00:00:00.000Z' }, gecmis: [] })
  })

  it('F1-23 kuralı her kutuda: üç değişiklikten sonra iki eski hal tarihleriyle duruyor; aynı açıklama geçmişe eklenmiyor', () => {
    let v: Record<string, unknown> = bosGenel()
    v = durumAciklamasiniDegistir(v, 'formulasyon', 'Bir', new Date('2026-12-01T00:00:00Z'))
    v = durumAciklamasiniDegistir(v, 'formulasyon', 'Bir', new Date('2026-12-02T00:00:00Z'))
    v = durumAciklamasiniDegistir(v, 'formulasyon', 'İki', new Date('2026-12-03T00:00:00Z'))
    v = durumAciklamasiniDegistir(v, 'formulasyon', 'Üç', new Date('2026-12-04T00:00:00Z'))
    expect(durumAciklamasiOku(v, 'formulasyon')).toEqual({
      guncel: { metin: 'Üç', tarih: '2026-12-04T00:00:00.000Z' },
      gecmis: [
        { metin: 'Bir', tarih: '2026-12-01T00:00:00.000Z' },
        { metin: 'İki', tarih: '2026-12-03T00:00:00.000Z' }
      ]
    })
  })

  it('Kutu yoksa okuma boş, değiştirme hata veriyor', () => {
    expect(durumAciklamasiOku({}, 'formulasyon')).toEqual({ guncel: null, gecmis: [] })
    expect(durumAciklamasiOku(null, 'analitik')).toEqual({ guncel: null, gecmis: [] })
    expect(() => durumAciklamasiniDegistir({ ad: 'X' }, 'formulasyon', 'a')).toThrow('Durum açıklaması kutusu bulunamadı')
  })
})
