import { describe, expect, it } from 'vitest'
import {
  bosEtkinMaddeVerisi,
  etkinMaddeEkle,
  kartUstBolumu,
  milestoneHesabi,
  projeGorevleri,
  projeIlerlemesi,
  VARSAYILAN_BILGI_BOLUMLERI,
  VARSAYILAN_MILESTONE_TANIMI,
  VARSAYILAN_SABLON_V1,
  yeniProjeBilgiVerileri
} from '../../../ortak/veri/src/index'

// F2-33: Proje kartının üst bölümü.
const BUGUN = '2026-12-23'

describe('proje kartının üst bölümü (F2-33)', () => {
  const genel = yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI).genel
  const a = genel.bilgiBolumleri.genel.alanlar
  Object.assign(a.urun_adi, { deger: 'Ürün' })
  Object.assign(a.durum, { deger: 'Devam ediyor' })
  Object.assign(a.oncelik, { deger: 2 })
  Object.assign(a.doz, { deger: '10 mg' })
  const etkin_madde = etkinMaddeEkle(bosEtkinMaddeVerisi(), { api_adi: 'Madde A' }).veri

  it('Bitti: değerler F2-18 ve F2-19 sonuçlarıyla aynı; eşleştirilmemiş adımlar sayılıyor ve paydada kalıyor', () => {
    const gorevler = projeGorevleri(VARSAYILAN_SABLON_V1)
    for (const no of [1, 2, 3]) gorevler.gorevler[String(no)].durum = 'Tamamlandı'
    gorevler.gorevler['15'].durum = 'Uygulanamaz'
    Object.assign(gorevler.gorevler['6'], { planlanan_bitis: '2027-01-05' })
    const tanim = structuredClone(VARSAYILAN_MILESTONE_TANIMI)
    tanim.adimlar[4].gorevler = [] // bağlantısı yok
    tanim.adimlar[9].gorevler = [999] // bağlı görev projede yok
    const ust = kartUstBolumu({ genel, gorevler, etkin_madde }, tanim, BUGUN)
    const i = projeIlerlemesi(gorevler)
    const h = milestoneHesabi(tanim, gorevler, BUGUN)
    expect(ust).toEqual({
      urunAdi: 'Ürün',
      durum: 'Devam ediyor',
      oncelik: 2,
      doz: '10 mg',
      farmasotikForm: null,
      baslangicTarihi: null,
      hedefBitisTarihi: null,
      etkinMaddeler: ['Madde A'],
      genelIlerleme: { tamamlanan: i.tamamlanan, uygulanabilir: i.uygulanabilir, uygulanamaz: i.uygulanamaz, yuzde: i.yuzde },
      pmIlerlemesi: { tamamlanan: h.tamamlanan, uygulanabilir: h.uygulanabilir, yuzde: h.yuzde, eslestirilmemis: 2 },
      siradakiAdim: h.siradakiAdim
    })
    expect(ust.genelIlerleme).toMatchObject({ tamamlanan: 3, uygulanabilir: 31, uygulanamaz: 1 })
    expect(ust.siradakiAdim).toMatchObject({ planlananBitis: '2027-01-05' })
  })

  it('Milestone tanımı ya da bölümler okunamadıysa boş', () => {
    expect(kartUstBolumu({}, null, BUGUN)).toMatchObject({ urunAdi: null, etkinMaddeler: [], genelIlerleme: { uygulanabilir: 0, yuzde: null }, pmIlerlemesi: null, siradakiAdim: null })
  })
})
