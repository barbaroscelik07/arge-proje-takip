import { describe, it, expect } from 'vitest'
import { ortakSozcukler, dosyaAdindanAd, projeAdiBul, dosyalariEsle } from '../../../ortak/raporlar/src/index.js'

describe('F3-10 proje adı ve eşleştirme', () => {
  it('ad sırası: Timeline Ürün Adı, Timeline başlığı, durum ilk hücresi, dosya adı; yer tutucu atlanır', () => {
    const ortak = new Set<string>()
    expect(projeAdiBul({ timelineUrunAdi: 'Ürün X', dosyaAdi: 'a.xlsx' }, ortak)).toEqual({ ad: 'Ürün X', kaynak: 'timeline-urun' })
    expect(projeAdiBul({ timelineUrunAdi: '[Ürün]', timelineBaslik: 'Başlık Y', dosyaAdi: 'a.xlsx' }, ortak)).toEqual({ ad: 'Başlık Y', kaynak: 'timeline-baslik' })
    expect(projeAdiBul({ durumIlkHucre: 'Etken Z', dosyaAdi: 'a.xlsx' }, ortak)).toEqual({ ad: 'Etken Z', kaynak: 'durum-ilk-hucre' })
    expect(projeAdiBul({ dosyaAdi: 'Yeni Urun Detay Takip Rupatadin.xlsx' }, ortak)).toEqual({ ad: 'Rupatadin', kaynak: 'dosya-adi' })
  })

  it('dosya adından genel sözcükler çıkar; tek ürünün iki dosyasında ad silinmez', () => {
    const adlar = ['Yeni Urun Detay Takip Rupatadin timeline.xlsx', 'Yeni Urun Detay Takip Rupatadin durum.xlsx']
    const ortak = ortakSozcukler(adlar)
    expect(dosyaAdindanAd(adlar[0]!, ortak)).toBeNull()
    expect(projeAdiBul({ dosyaAdi: adlar[0]! }, ortak).ad).toBe('Rupatadin')
  })

  it('eşleşme: aynı ad (harf ve boşluk farkı sayılmaz) eşleşir; içeren tek aday "Adı kontrol edin"; kalanlar ayrı satır', () => {
    const satirlar = dosyalariEsle(
      [{ dosyaAdi: 't1.xlsx', ad: 'Uydurma İnci' }, { dosyaAdi: 't2.xlsx', ad: 'Uydurma Beta 25' }, { dosyaAdi: 't3.xlsx', ad: 'Uydurma Gama' }],
      [{ dosyaAdi: 'd1.xlsx', ad: 'UYDURMA INCI' }, { dosyaAdi: 'd2.xlsx', ad: 'Uydurma Beta' }, { dosyaAdi: 'd3.xlsx', ad: 'Başka' }],
      ['Uydurma Gama']
    )
    expect(satirlar.find((s) => s.timeline === 't1.xlsx')).toMatchObject({ durum: 'd1.xlsx', adiKontrolEt: false })
    expect(satirlar.find((s) => s.timeline === 't2.xlsx')).toMatchObject({ durum: 'd2.xlsx', adiKontrolEt: true })
    expect(satirlar.find((s) => s.timeline === 't3.xlsx')).toMatchObject({ durum: null, programdaVar: true })
    expect(satirlar.find((s) => s.durum === 'd3.xlsx')).toMatchObject({ timeline: null })
  })
})
