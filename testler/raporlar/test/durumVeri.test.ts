import { describe, it, expect } from 'vitest'
import { genelOzet, projeDurumu } from '../../../ortak/raporlar/src/index.js'
import { etkinMaddeSekmesi, tedarikSekmesi, VARSAYILAN_MILESTONE_TANIMI, VARSAYILAN_SABLON_V1 } from '../../../ortak/veri/src/index.js'
import { uydurProje, type UydurProje } from './yardimci/uydurProje.js'

const BUGUN = '2026-12-24'
const proje = (p: UydurProje = {}) => projeDurumu(uydurProje(p), VARSAYILAN_MILESTONE_TANIMI, BUGUN)
const ozet = (...l: UydurProje[]) => genelOzet(l.map(proje))
const bitti = { durum: 'Tamamlandı', gerceklesen_bitis: '2026-05-05' }
const geciken = (gun: string) => ({ planlanan_bitis: `2026-12-${gun}` })

describe('F4-07 gecikme (R Durum 4)', () => {
  it('bugün − planlanan bitiş; bugün biten görev gecikmiş değildir; en uzun gecikme başta', () => {
    const p = proje({ gorevler: { 1: geciken('14'), 2: geciken('01'), 3: geciken('24'), 4: geciken('25') } })
    expect(p.gecikenler.map((g) => [g.no, g.gecikme])).toEqual([[2, 23], [1, 10]])
  })

  it('tamamlanan ve uygulanamaz görev gecikmiş sayılmaz', () => {
    expect(proje({ gorevler: { 1: { ...geciken('01'), ...bitti }, 2: { ...geciken('01'), durum: 'Uygulanamaz' } } }).gecikenler).toEqual([])
  })

  it('durumu Tamamlandı ya da İptal edildi olan projede gecikme ve kırmızı hedef yok; ötekilerde var', () => {
    for (const durum of ['Tamamlandı', 'İptal edildi']) expect(proje({ durum, hedef: '2026-10-31', gorevler: { 1: geciken('01') } })).toMatchObject({ gecikenler: [], hedefGecti: false })
    for (const durum of ['Başlamadı', 'Devam ediyor', 'Beklemede', 'Yarım kaldı', null]) {
      const p = proje({ durum, hedef: '2026-10-31', gorevler: { 1: geciken('01') } })
      expect([p.gecikenler.length, p.hedefGecti]).toEqual([1, true])
    }
    expect(proje({ hedef: BUGUN }).hedefGecti).toBe(false)
  })
})

describe('F4-07 proje cümlesi (R Durum 3, 5)', () => {
  it('ilerleme, gecikme ve sıradaki adım', () => {
    const p = proje({ gorevler: { 1: bitti, 2: { durum: 'Devam ediyor', planlanan_bitis: '2027-01-01' }, 3: geciken('14') } })
    expect(p.ozet).toBe('Genel ilerleme %3. Geciken 1 görev var, en uzun gecikme 10 gün. Sıradaki Milestone adımı: Kolon-reaktif-standart-impürite siparişi (plan 14.12.2026).')
  })

  it('geciken yoksa "Geciken görev yok."; plan tarihi yoksa "(plan …)" yazılmaz', () => {
    expect(proje().ozet).toBe('Genel ilerleme %0. Geciken görev yok. Sıradaki Milestone adımı: Patent incelemesi / literatür taraması.')
  })

  it('bütün adımlar bittiyse öyle yazar; uygulanabilir adım ya da yüzde yoksa cümlesi yazılmaz', () => {
    expect(proje({ tumGorevler: bitti }).ozet).toBe('Genel ilerleme %100. Geciken görev yok. Bütün Milestone adımları tamamlandı.')
    expect(proje({ tumGorevler: { durum: 'Uygulanamaz' } }).ozet).toBe('Geciken görev yok.')
  })

  it('Milestone tanımı okunamadıysa rapor yine çıkar', () => {
    expect(projeDurumu(uydurProje(), null, BUGUN)).toMatchObject({ milestone: null, fazlar: [], siradakiAdim: null, ozet: 'Genel ilerleme %0. Geciken görev yok.' })
  })
})

describe('F4-07 proje listeleri (R Durum 5)', () => {
  it('sıradaki görevler: Devam ediyor, Beklemede, Başlamadı; erken tarih önce, tarihsiz sonda; gecikenler yinelenmez', () => {
    const p = proje({
      tumGorevler: bitti,
      gorevler: {
        1: { durum: 'Başlamadı', planlanan_bitis: '2027-01-05' }, 2: { durum: 'Beklemede', planlanan_bitis: '2027-06-01' }, 3: { durum: 'Devam ediyor', planlanan_bitis: null },
        4: { durum: 'Devam ediyor', planlanan_bitis: '2027-03-01' }, 5: { durum: 'Devam ediyor', ...geciken('01') }, 6: { durum: 'Başlamadı', planlanan_bitis: '2027-01-02' }
      }
    })
    expect(p.siradakiler.map((g) => g.no)).toEqual([4, 3, 2, 6, 1])
    expect(p.gecikenler.map((g) => g.no)).toEqual([5])
  })

  it('bekleyen siparişler: tahmini gelişe göre; etkin madde dahil; temin edilen ve iptal edilen girmez', () => {
    const p = proje({
      tedarik: [{ malzeme: 'Kolon K', durum: 'Sipariş edilecek' }, { malzeme: 'Gelen', durum: 'Temin edildi' }, { malzeme: 'İptal', durum: 'İptal' }, { malzeme: 'Reaktif R', durum: 'Sipariş edildi', tahmini_gelis: '2027-01-10', kategori: 'reaktif' }],
      etkin: { ad: 'Örnek Etken A', durum: 'Sipariş edildi', tahmini_gelis: '2027-01-02' }
    })
    expect(p.bekleyenler.map((s) => [s.ad, s.kategori])).toEqual([['Örnek Etken A', 'Etkin madde'], ['Reaktif R', 'Reaktif'], ['Kolon K', 'Kolon']])
  })

  it('F4-04a: elle yazılmış durum da bekler; durumu boş ya da malzemesi gelmiş satır beklemez; sayı programdakiyle aynı', () => {
    const veriler = uydurProje({
      tedarik: [{ malzeme: 'Elle', durum: 'Tedarikçide stok yok' }, { malzeme: 'Boş', durum: '' }, { malzeme: 'Gelmiş', durum: 'Gümrükte' }, { malzeme: 'Kolon', durum: 'Sipariş edildi' }],
      etkin: { ad: 'Örnek Etken A', durum: 'Teklif bekleniyor' }
    }) as Record<string, any>
    veriler['tedarik'].satirlar.s2.gelis_tarihi = '2026-12-01'
    const p = projeDurumu(veriler, VARSAYILAN_MILESTONE_TANIMI, BUGUN)
    expect(p.bekleyenler.map((s) => [s.ad, s.durum])).toEqual([['Örnek Etken A', 'Teklif bekleniyor'], ['Elle', 'Tedarikçide stok yok'], ['Kolon', 'Sipariş edildi']])
    expect(p.bekleyenler).toHaveLength(etkinMaddeSekmesi(veriler).ozet.bekleyen + tedarikSekmesi(veriler).ozet.bekleyen)
  })
})

describe('F4-07 genel özet (R Durum 1, 3, 5)', () => {
  it('cümle: yalnızca "devam ediyor" ve "tamamlandı"; 0 olan yazılmaz', () => {
    expect(ozet({ ad: 'Alfa', gorevler: { 1: geciken('01') } }, { ad: 'Beta', gorevler: { 1: geciken('14') } }, { durum: 'Tamamlandı' }, { durum: 'Beklemede' }).cumle)
      .toBe('4 proje: 2 devam ediyor, 1 tamamlandı. Geciken görevi olan 2 proje var, en uzun gecikme 23 gün (Alfa).')
    expect(ozet({ durum: 'Tamamlandı' }, {}).cumle).toBe('2 proje: 1 devam ediyor, 1 tamamlandı. Geciken görev yok.')
    expect(ozet({}, {}).cumle).toBe('2 proje: 2 devam ediyor. Geciken görev yok.')
    expect(ozet({ durum: 'Beklemede' }, { durum: null }).cumle).toBe('2 proje. Geciken görev yok.')
  })

  it('ortalamaya İptal edildi ve ilerlemesi "—" olan proje girmez; hesaplanacak proje yoksa boş', () => {
    const yarisi = { gorevler: Object.fromEntries(VARSAYILAN_SABLON_V1.gorevler.slice(0, 16).map((g) => [g.no, bitti])) }
    expect(ozet(yarisi, { tumGorevler: bitti }, { durum: 'İptal edildi' }, { tumGorevler: { durum: 'Uygulanamaz' } }).ortalama).toBe(75)
    expect(ozet({ durum: 'İptal edildi' }, { durum: 'İptal edildi' }).ortalama).toBeNull()
  })

  it('bekleyen sipariş kutusuna iptal edilen projenin siparişi girmez', () => {
    const tedarik = [{ malzeme: 'K', durum: 'Sipariş edildi' }]
    expect(ozet({ tedarik }, { tedarik, durum: 'İptal edildi' }, { tedarik, durum: 'Beklemede' }).bekleyenSiparis).toBe(2)
  })

  it('duruma göre: bütün durumlar sayılarıyla; durumu girilmemiş varsa en altta; toplam proje sayısını tutar', () => {
    const o = ozet({}, {}, { durum: 'Beklemede' }, { durum: null }, { durum: null }, { durum: null })
    expect(o.durumlar.map((d) => [d.ad, d.sayi])).toEqual([['Devam ediyor', 2], ['Beklemede', 1], ['Tamamlandı', 0], ['Başlamadı', 0], ['Yarım kaldı', 0], ['İptal edildi', 0], ['Durum girilmemiş', 3]])
    expect(ozet({}, {}).durumlar.map((d) => d.ad)).not.toContain('Durum girilmemiş')
  })

  it('en çok geciken 5: en uzun gecikmeye, eşitlikte geciken görev sayısına göre', () => {
    const o = ozet(
      { ad: 'A', gorevler: { 1: geciken('20') } }, { ad: 'B', gorevler: { 1: geciken('10') } }, { ad: 'C', gorevler: { 1: geciken('10'), 2: geciken('22') } },
      { ad: 'D', gorevler: { 1: geciken('01') } }, { ad: 'E', gorevler: { 1: geciken('21') } }, { ad: 'F', gorevler: { 1: geciken('23') } }, { ad: 'G' }
    )
    expect(o.enCokGeciken).toEqual([{ ad: 'D', gorev: 1, gun: 23 }, { ad: 'C', gorev: 2, gun: 14 }, { ad: 'B', gorev: 1, gun: 14 }, { ad: 'A', gorev: 1, gun: 4 }, { ad: 'E', gorev: 1, gun: 3 }])
    expect(o.gecikenProje).toBe(6)
  })

  it('projeler önceliğe, sonra ada göre (Türkçe sıra); önceliği belirlenmemiş olanlar sonda', () => {
    expect(ozet({ ad: 'Zeta' }, { ad: 'Şura', oncelik: 2 }, { ad: 'Sura', oncelik: 2 }, { ad: 'Beta', oncelik: 1 }, { ad: 'Çam' }, { ad: 'Cam' }).projeler.map((p) => p.ad)).toEqual(['Beta', 'Sura', 'Şura', 'Cam', 'Çam', 'Zeta'])
  })
})
