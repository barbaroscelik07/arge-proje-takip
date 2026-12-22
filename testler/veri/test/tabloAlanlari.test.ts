import { describe, expect, it } from 'vitest'
import { ayniTabloDegeri, TABLO_ALANLARI, tabloAlaniDegeri, tabloAlaniMi, tabloAlaniniDegistir, tabloDegeriGecerli, VARSAYILAN_SABLON_V1, yeniProjeBilgiVerileri, type BilgiDosyasiVerisi, type TabloAlani } from '../../../ortak/veri/src/index'

// F2-29: Projeler tablosunda düzenlenen altı alan.
const ALANLAR = Object.keys(TABLO_ALANLARI) as TabloAlani[]
const genelDosyasi = (): BilgiDosyasiVerisi => yeniProjeBilgiVerileri(VARSAYILAN_SABLON_V1.bilgiler).genel

describe('tablo alanları (F2-29)', () => {
  it('Yeni projede altı alanın hepsi var; her biri değişiyor, girdi değişmiyor, yalnızca o alan değişiyor', () => {
    const genel = genelDosyasi()
    for (const alan of ALANLAR) {
      const once = structuredClone(genel)
      const yeni = tabloAlaniniDegistir(genel, alan, alan === 'oncelik' ? 3 : 'x')!
      expect(genel).toEqual(once)
      expect(tabloAlaniDegeri(yeni, alan)).toBe(alan === 'oncelik' ? 3 : 'x')
      for (const oteki of ALANLAR.filter((a) => a !== alan)) expect(tabloAlaniDegeri(yeni, oteki)).toEqual(tabloAlaniDegeri(genel, oteki))
    }
  })

  it('Projede olmayan alan değiştirilemiyor; Proje türü eski projede yoksa oluşturuluyor', () => {
    const genel = genelDosyasi()
    delete genel.bilgiBolumleri!.genel!.alanlar.oncelik
    delete genel.bilgiBolumleri!.genel!.alanlar.proje_turu
    expect(tabloAlaniniDegistir(genel, 'oncelik', 1)).toBeNull()
    expect(tabloAlaniDegeri(tabloAlaniniDegistir(genel, 'proje_turu', 'Lansman'), 'proje_turu')).toBe('Lansman')
  })

  it('Yazılabilir değerler', () => {
    for (const alan of ALANLAR) expect(tabloDegeriGecerli(alan, null)).toBe(true)
    expect([1, 5, 0, 6, 2.5, '3'].map((d) => tabloDegeriGecerli('oncelik', d))).toEqual([true, true, false, false, false, false])
    expect(['Beklemede', 'beklemede', 'Bitti'].map((d) => tabloDegeriGecerli('durum', d))).toEqual([true, false, false])
    expect(['2027-03-15', '15.03.2027', '2027-3-1'].map((d) => tabloDegeriGecerli('hedef_bitis_tarihi', d))).toEqual([true, false, false])
    expect(['Lansman', 'Elle yazılan', ' ', 4].map((d) => tabloDegeriGecerli('proje_turu', d))).toEqual([true, true, false, false])
    expect(['durum', 'urun_adi', 'toString', null].map(tabloAlaniMi)).toEqual([true, false, false, false])
  })

  it('Boş metin, null ve olmayan alan aynı; öncelikte "1" ile 1 aynı', () => {
    expect(ayniTabloDegeri('durum', '', undefined)).toBe(true)
    expect(ayniTabloDegeri('oncelik', '1', 1)).toBe(true)
    expect(ayniTabloDegeri('oncelik', null, 0)).toBe(false)
    expect(ayniTabloDegeri('proje_turu', '1', 1)).toBe(false)
  })
})
