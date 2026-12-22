import { describe, expect, it } from 'vitest'
import {
  bosEtkinMaddeVerisi,
  etkinMaddeEkle,
  milestoneHesabi,
  projeAyrintisi,
  projeGorevleri,
  siradakiAdimlar,
  VARSAYILAN_BILGI_BOLUMLERI,
  VARSAYILAN_MILESTONE_TANIMI,
  VARSAYILAN_SABLON_V1,
  yeniProjeBilgiVerileri
} from '../../../ortak/veri/src/index'

// F2-27: Seçilen projenin özeti (üç blok).
const BUGUN = '2026-12-22'

describe('proje ayrıntısı (F2-27)', () => {
  const genel = yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI).genel
  const gorevler = projeGorevleri(VARSAYILAN_SABLON_V1)
  const gorev = (no: number) => gorevler.gorevler[String(no)]
  for (const no of [1, 2, 3, 4, 5]) gorev(no).durum = 'Tamamlandı'
  for (const no of [13, 14, 32, 15, 17]) gorev(no).durum = 'Uygulanamaz' // 4. fazın bütün adımları
  Object.assign(gorev(6), { durum: 'Devam ediyor', planlanan_bitis: '2027-02-01' })
  Object.assign(gorev(7), { planlanan_bitis: '2026-12-01' }) // gecikmiş
  Object.assign(gorev(24), { planlanan_bitis: '2027-01-10' })
  const a = genel.bilgiBolumleri.genel.alanlar
  Object.assign(a.doz, { deger: '10 mg' })
  Object.assign(a.farmasotik_form, { deger: 'Film tablet' })
  Object.assign(a.baslangic_tarihi, { deger: '2025-09-10' })
  Object.assign(a.hedef_bitis_tarihi, { deger: '2027-03-15' })
  Object.assign(a.oncelik, { deger: 1 })
  const etkin_madde = etkinMaddeEkle(bosEtkinMaddeVerisi(), { api_adi: 'Rupatadin fumarat' }).veri

  it('Bitti: üç blok proje verisiyle ve F2-19 sonucuyla aynı', () => {
    const s = projeAyrintisi({ genel, gorevler, etkin_madde }, VARSAYILAN_MILESTONE_TANIMI, BUGUN)
    expect(s).toMatchObject({ etkinMaddeler: ['Rupatadin fumarat'], doz: '10 mg', farmasotikForm: 'Film tablet', baslangicTarihi: '2025-09-10', hedefBitisTarihi: '2027-03-15', oncelik: 1 })
    expect(s.fazlar).toEqual([
      { no: 1, ad: 'Hazırlık / Tedarik', tamamlanan: 4, uygulanabilir: 4, yuzde: 100 },
      { no: 2, ad: 'Geliştirme', tamamlanan: 1, uygulanabilir: 3, yuzde: 33 },
      { no: 3, ad: 'Scale-up ve validasyonlar', tamamlanan: 0, uygulanabilir: 4, yuzde: 0 },
      { no: 4, ad: 'Klinik çalışmalar', tamamlanan: 0, uygulanabilir: 0, yuzde: null },
      { no: 5, ad: 'Ruhsat', tamamlanan: 0, uygulanabilir: 2, yuzde: 0 }
    ])
    const h = milestoneHesabi(VARSAYILAN_MILESTONE_TANIMI, gorevler, BUGUN)
    const topla = (k: 'tamamlanan' | 'uygulanabilir'): number => s.fazlar!.reduce((t, f) => t + f[k], 0)
    expect([topla('tamamlanan'), topla('uygulanabilir')]).toEqual([h.tamamlanan, h.uygulanabilir])
    expect(s.siradakiAdimlar).toEqual([
      { no: 7, ad: 'Analitik metot geliştirme', planlananBitis: '2026-12-01', gecikmeli: true },
      { no: 16, ad: 'Bakanlık başvurusu', planlananBitis: '2027-01-10', gecikmeli: false },
      { no: 6, ad: 'Deneme üretimleri ve analizleri', planlananBitis: '2027-02-01', gecikmeli: false }
    ])
    expect(s.siradakiAdimlar![0]).toMatchObject(h.siradakiAdim!)
    expect(siradakiAdimlar(h.adimlar)).toHaveLength(8) // 16 adım: 5 tamam, 3 uygulanamaz
  })

  it('Milestone tanımı yoksa iki blok null; bölümler okunamadıysa bilgiler boş', () => {
    expect(projeAyrintisi({}, null, BUGUN)).toEqual({ etkinMaddeler: [], doz: null, farmasotikForm: null, baslangicTarihi: null, hedefBitisTarihi: null, oncelik: null, fazlar: null, siradakiAdimlar: null })
  })
})
