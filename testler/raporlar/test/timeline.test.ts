import { describe, it, expect } from 'vitest'
import { join } from 'node:path'
import { xlsxOku, okuTimeline, formBasligindanAd } from '../../../ortak/raporlar/src/index.js'
import { timelineYaz, geciciKlasor, SUREC_ADLARI } from './yardimci/uydur.js'

describe('F3-03 Timeline okuma', () => {
  it('iki sayfa okunur: bütün bölümler ve 30 görev satırı ham değerleriyle', async () => {
    const k = await geciciKlasor()
    try {
      const yol = join(k.yol, 'timeline.xlsx')
      await timelineYaz(yol)
      const t = okuTimeline(await xlsxOku(yol))

      const basliklar = t.bolumler.map((b) => b.baslik)
      expect(basliklar).toEqual([
        'GENEL PROJE BİLGİLERİ',
        'HAMMADDE PATENT BİLGİLERİ',
        'BİTMİŞ ÜRÜN PATENT BİLGİLERİ',
        'HAMMADDE KAYNAK ARAŞTIRMASI',
        'DMF BİLGİLERİ',
        'REFERANS ÜRÜN BİLGİLERİ',
        'API HAMMADDE / REFERANS STANDART / KOLON / REAKTİF / İMPÜRİTE SİPARİŞLERİ',
        'ÜRÜN / REFERANS STANDART / KOLON / REAKTİF / İMPÜRİTE SİPARİŞLERİ'
      ])

      const genel = t.bolumler[0]!.satirlar
      expect(genel[0]).toEqual([ 'Ürün Adı' ]) // boş Ürün Adı yalnızca etiket olarak gelir
      expect(genel.find((s) => s[0] === 'Proje Kodu')?.[1]).toBe('P-UYDURMA-01')

      expect(t.gorevler).toHaveLength(30)
      expect(t.gorevler[0]!.ad).toBe(SUREC_ADLARI[0])
      expect(t.gorevler[29]!.ad).toBe(SUREC_ADLARI[29])
    } finally {
      await k.temizle()
    }
  })

  it('görev satırlarında kırık süre ve gerçekleşen tarihler ham değer olarak gelir', async () => {
    const k = await geciciKlasor()
    try {
      const yol = join(k.yol, 'timeline.xlsx')
      await timelineYaz(yol, { kirikSure: true })
      const t = okuTimeline(await xlsxOku(yol))
      const adim5 = t.gorevler[4]!
      expect(adim5.yuzde).toBe(0.9)
      expect(adim5.gerceklesenBitis).toBeInstanceOf(Date)
      expect(adim5.planlananSure).toBeNull() // #REF! hata değeri
      expect(adim5.planlananBitis).toBeNull()
    } finally {
      await k.temizle()
    }
  })

  it('form başlığındaki ad okunur; yer tutucu ad sayılmaz', () => {
    expect(formBasligindanAd('Örnek Ürün A – ÜRÜN / PROJE BİLGİ FORMU')).toBe('Örnek Ürün A')
    expect(formBasligindanAd('[ÜRÜN ADI] – ÜRÜN / PROJE BİLGİ FORMU')).toBeNull()
  })
})
