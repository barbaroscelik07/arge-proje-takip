import { describe, expect, it } from 'vitest'
import { bilgiAlaniDegeri, bilgiDegeriGecerli, bilgiIslemiUygula, farkliAlanlar, VARSAYILAN_BILGI_BOLUMLERI, yeniProjeBilgiVerileri, type BilgiDosyasiVerisi } from '../../../ortak/veri/src/index'

// F2-34: Bilgiler sekmesindeki bir işlemin veriye uygulanması.
describe('Bilgiler sekmesinde değer değiştirme (F2-34)', () => {
  const dosyalar = (): Record<string, BilgiDosyasiVerisi> => yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI)

  it('Yalnızca o alanın değeri değişiyor; girdi değişmiyor; değişen dosya bildiriliyor', () => {
    const d = dosyalar()
    const once = structuredClone(d)
    const s = bilgiIslemiUygula(d, { tur: 'deger', bolum: 'genel', alan: 'doz', deger: ' 10 mg ' })
    if ('hata' in s) throw new Error(s.hata)
    expect(s.dosya).toBe('genel')
    expect(farkliAlanlar(d.genel, s.veri)).toEqual(['bilgiBolumleri.genel.alanlar.doz.deger'])
    expect(bilgiAlaniDegeri(s.veri, 'genel', 'doz')).toBe('10 mg')
    expect(d).toEqual(once)
    expect(bilgiIslemiUygula(d, { tur: 'deger', bolum: 'formulasyon', alan: 'uretim_yontemi', deger: 'Yaş granülasyon' })).toMatchObject({ dosya: 'formulasyon' })
    expect(bilgiIslemiUygula(d, { tur: 'deger', bolum: 'sorumlular', alan: 'analist', deger: 'Kişi A' })).toMatchObject({ dosya: 'genel' })
  })

  it('Bitti: ürün adı boş bırakılamıyor; öteki alanlar boşaltılabiliyor; listede olmayan durum, öncelik ve biçimsiz tarih kabul edilmiyor', () => {
    const d = dosyalar()
    const dene = (alan: string, deger: string | number | null): unknown => bilgiIslemiUygula(d, { tur: 'deger', bolum: 'genel', alan, deger })
    for (const bos of [null, '', '  ']) expect(dene('urun_adi', bos)).toEqual({ hata: 'GECERSIZ_DEGER' })
    for (const alan of ['doz', 'baslangic_tarihi', 'durum', 'oncelik']) expect(dene(alan, null)).toMatchObject({ dosya: 'genel' })
    for (const [alan, deger] of [['durum', 'Bitti'], ['oncelik', 6], ['oncelik', '1'], ['hedef_bitis_tarihi', '15.03.2027'], ['ana_proje', 'P-0001']] as const) expect(dene(alan, deger)).toEqual({ hata: 'GECERSIZ_DEGER' })
    expect(bilgiDegeriGecerli({ tur: 'aciklama' }, 'metin')).toBe(false)
    expect(dene('olmayan', 'x')).toEqual({ hata: 'ALAN_YOK' })
    expect(bilgiIslemiUygula(d, { tur: 'deger', bolum: 'olmayan', alan: 'doz', deger: 'x' })).toEqual({ hata: 'BOLUM_YOK' })
  })

  it('"Proje türü" alanı olmayan eski projede ilk değerle oluşturuluyor', () => {
    const d = dosyalar()
    delete d.genel.bilgiBolumleri.genel.alanlar.proje_turu
    d.genel.bilgiBolumleri.genel.alanSirasi = d.genel.bilgiBolumleri.genel.alanSirasi.filter((k) => k !== 'proje_turu')
    const s = bilgiIslemiUygula(d, { tur: 'deger', bolum: 'genel', alan: 'proje_turu', deger: 'Lansman' })
    if ('hata' in s) throw new Error(s.hata)
    expect(bilgiAlaniDegeri(s.veri, 'genel', 'proje_turu')).toBe('Lansman')
    expect(s.veri.bilgiBolumleri.genel.alanSirasi).toContain('proje_turu')
  })
})
