import { describe, expect, it } from 'vitest'
import { etkinMaddeSekmesi, kartIslemiUygula, tedarikSekmesi, VARSAYILAN_BILGI_BOLUMLERI, yeniProjeBilgiVerileri, type KartIslemi, type TabloYeri } from '../../../ortak/veri/src/index'

// F2-37, F2-38: Etkin Madde ve Tedarik sekmelerinin işlemleri ve görünümleri. Veriler uydurmadır.
type Dosyalar = Record<string, unknown>
const SIMDI = new Date('2026-12-23T10:00:00.000Z')

// Kartın verisi: işlemler sırayla uygulanır.
function kart() {
  let d: Dosyalar = { ...yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI), etkin_madde: {}, tedarik: {} }
  const dene = (islem: KartIslemi) => {
    const once = structuredClone(d)
    const s = kartIslemiUygula(d, islem, SIMDI)
    expect(d).toEqual(once) // girdi değişmez
    return s
  }
  return {
    dene,
    yap: (islem: KartIslemi): string => {
      const s = dene(islem)
      if ('hata' in s) throw new Error(s.hata)
      d = { ...d, ...s.degisen }
      return s.eklenen ?? ''
    },
    geriAl: (dosya: string, veri: unknown) => void (d = { ...d, [dosya]: veri }),
    dosya: (ad: string) => d[ad],
    em: () => etkinMaddeSekmesi(d),
    tedarik: () => tedarikSekmesi(d)
  }
}
const DMF = { tur: 'bilgi', bolum: 'dmf_cep', tablo: 'ureticiler' } as const
const REFERANS = { tur: 'bilgi', bolum: 'referans', tablo: 'referans_urunler' } as const
const belge = (durum: 'Var' | 'Yok' | null, belge_no: string | null = null, versiyon: string | null = null) => ({ durum, belge_no, versiyon })

describe('Etkin Madde sekmesi (F2-37)', () => {
  const kur = () => {
    const k = kart()
    k.yap({ tur: 'satirEkle', yer: DMF, satir: 'b0000001', sutun: 'uretici', deger: 'Üretici A' })
    const em = k.yap({ tur: 'etkinMaddeEkle', ad: ' Madde A ' })
    const mensei = k.yap({ tur: 'menseiEkle', etkinMadde: em, uretici: { satir: 'b0000001' }, ulke: 'Hindistan' })
    const dmfYaz = (sutun: string, deger: unknown): void => void k.yap({ tur: 'satirDeger', yer: DMF, satir: 'b0000001', sutun, deger })
    const m = () => k.em().etkinMaddeler[0].menseiler[0]
    return { k, em, mensei, dmfYaz, m, yer: { tur: 'lot', etkinMadde: em, mensei } as TabloYeri }
  }

  it('Bitti: DMF / CEP bilgisi bağlı satırdan geliyor', () => {
    const { dmfYaz, m } = kur()
    const bos = { durum: null, belge_no: '', versiyon: '' }
    expect(m().belgeler).toEqual({ dmf: bos, cep: bos, degerlendirme: '' })
    dmfYaz('dmf', belge('Var', 'A-DMF-07', 'v2'))
    dmfYaz('degerlendirme', 'Uygun')
    expect(m().belgeler).toEqual({ dmf: { durum: 'Var', belge_no: 'A-DMF-07', versiyon: 'v2' }, cep: bos, degerlendirme: 'Uygun' })
  })

  it('Bitti: üretici adı Bilgiler\'de değişince bağ bozulmuyor; bağ kaldırılınca DMF / CEP bilgisi gidiyor, ad kalıyor; yeniden bağlanıyor', () => {
    const { k, em, mensei, dmfYaz, m } = kur()
    dmfYaz('uretici', 'Üretici A Ltd.')
    expect(m()).toMatchObject({ uretici: 'Üretici A Ltd.', bag: 'b0000001', ulke: 'Hindistan' })
    expect(k.dene({ tur: 'menseiAlani', etkinMadde: em, mensei, alan: 'uretici', deger: 'x' })).toEqual({ hata: 'GECERSIZ_DEGER' }) // bağlıyken ad tablodan
    k.yap({ tur: 'menseiBagla', etkinMadde: em, mensei, satir: null })
    expect(m()).toMatchObject({ uretici: 'Üretici A Ltd.', bag: null, belgeler: null })
    k.yap({ tur: 'menseiAlani', etkinMadde: em, mensei, alan: 'uretici', deger: 'Üretici C' })
    k.yap({ tur: 'menseiAlani', etkinMadde: em, mensei, alan: 'ulke', deger: '' })
    expect(m()).toMatchObject({ uretici: 'Üretici C', ulke: null })
    expect(k.dene({ tur: 'menseiAlani', etkinMadde: em, mensei, alan: 'uretici', deger: ' ' })).toEqual({ hata: 'GECERSIZ_DEGER' })
    k.yap({ tur: 'menseiBagla', etkinMadde: em, mensei, satir: 'b0000001' })
    expect(m()).toMatchObject({ uretici: 'Üretici A Ltd.', bag: 'b0000001' })
    expect(k.dene({ tur: 'menseiBagla', etkinMadde: em, mensei, satir: 'olmayan' })).toEqual({ hata: 'BAG_YOK' })
  })

  it('Bağlı satır silinince kart son bilinen adla kalıyor, bağsız görünüyor; satır geri gelince bağ da geliyor', () => {
    const { k, m } = kur()
    const once = k.dosya('dmf_cep')
    k.yap({ tur: 'satirSil', yer: DMF, satir: 'b0000001' })
    expect(m()).toMatchObject({ uretici: 'Üretici A', bag: null, belgeler: null })
    k.geriAl('dmf_cep', once)
    expect(m().bag).toBe('b0000001')
  })

  it('Serbest yazılan üretici bağ kurmuyor; adsız etkin madde ve menşei eklenmiyor; üretici seçeneklerinde DMF belge no', () => {
    const { k, em, dmfYaz } = kur()
    dmfYaz('dmf', belge('Var', 'A-DMF-07'))
    k.yap({ tur: 'menseiEkle', etkinMadde: em, uretici: { ad: 'Üretici A' }, ulke: null })
    expect(k.em().etkinMaddeler[0].menseiler[1]).toMatchObject({ uretici: 'Üretici A', bag: null })
    expect(k.em().ureticiler).toEqual([{ kimlik: 'b0000001', ad: 'Üretici A', belgeNo: 'A-DMF-07' }])
    expect(k.dene({ tur: 'etkinMaddeEkle', ad: ' ' })).toEqual({ hata: 'GECERSIZ_AD' })
    expect(k.dene({ tur: 'menseiEkle', etkinMadde: em, uretici: { ad: '' }, ulke: 'Çin' })).toEqual({ hata: 'GECERSIZ_AD' })
  })

  it('Bitti: lot satırları: geliş tarihi girilince "Temin edildi"; toplam gelen; boş satır kaydedilmiyor; dört satır işlemi', () => {
    const { k, m, yer } = kur()
    const hucre = (satir: string, sutun: string, deger: unknown): void => void k.yap({ tur: 'satirDeger', yer, satir, sutun, deger })
    k.yap({ tur: 'satirEkle', yer, satir: 'd0000001', sutun: 'miktar', deger: { siparis: { sayi: 5, birim: 'KG' }, gelen: null } })
    expect(m().satirlar[0]).toMatchObject({ miktar: { siparis: { sayi: 5, birim: 'kg' }, gelen: null }, durum: { metin: 'Sipariş edilecek', elle: false } })
    hucre('d0000001', 'siparis_tarihi', '2026-06-02')
    expect(m().satirlar[0].durum.metin).toBe('Sipariş edildi')
    hucre('d0000001', 'gelis_tarihi', '2026-06-26')
    hucre('d0000001', 'miktar', { siparis: { sayi: 5, birim: 'kg' }, gelen: { sayi: 5, birim: 'kg' } })
    hucre('d0000001', 'skt', '2029-06')
    hucre('d0000001', 'd50', 14.8)
    expect(m()).toMatchObject({ lotSayisi: 1, toplamGelen: [{ sayi: 5, birim: 'kg' }], satirlar: [{ durum: { metin: 'Temin edildi' }, skt: '2029-06', d50: 14.8 }] })
    for (const [sutun, deger] of [['skt', '2029-13'], ['d10', '2,1'], ['miktar', { siparis: { sayi: 5, birim: '' }, gelen: null }], ['gelis_tarihi', '26.06.2026']] as const) {
      expect(k.dene({ tur: 'satirDeger', yer, satir: 'd0000001', sutun, deger })).toEqual({ hata: 'GECERSIZ_DEGER' })
    }
    expect(k.dene({ tur: 'satirEkle', yer, satir: 'd0000002', sutun: 'miktar', deger: { siparis: null, gelen: null } })).toEqual({ hata: 'BOS_SATIR' })
    k.yap({ tur: 'satirEkle', yer, satir: 'd0000002', sutun: 'lot', deger: 'L002' })
    const kopya = k.yap({ tur: 'satirCogalt', yer, satir: 'd0000001' })
    const sira = (): string[] => m().satirlar.map((s) => s.kimlik)
    expect(sira()).toEqual(['d0000001', kopya, 'd0000002'])
    k.yap({ tur: 'satirTasi', yer, satir: 'd0000002', yon: 'yukari' })
    expect(sira()).toEqual(['d0000001', 'd0000002', kopya])
    k.yap({ tur: 'satirSil', yer, satir: 'd0000001' })
    expect(sira()).toEqual(['d0000002', kopya])
    expect(k.em().ozet).toEqual({ etkinMadde: 1, mensei: 1, lot: 1, bekleyen: 1 })
    expect(k.dene({ tur: 'satirSil', yer: { tur: 'lot', etkinMadde: yer.tur === 'lot' ? yer.etkinMadde : '', mensei: 'olmayan' }, satir: 'x' })).toEqual({ hata: 'TABLO_YOK' })
  })

  it('Kart alanları: API adı boş bırakılamıyor; hedef PSD; kartlar taşınıyor ve siliniyor', () => {
    const { k, em, mensei } = kur()
    const alan = (kimlik: string) => k.em().etkinMaddeler[0].alanlar.find((a) => a.kimlik === kimlik)!
    k.yap({ tur: 'etkinMaddeAlani', etkinMadde: em, alan: 'hedef_psd', deger: { d10: '≤ 5', d50: ' ', d90: '≤ 45' } })
    expect(alan('hedef_psd').deger).toEqual({ d10: '≤ 5', d50: null, d90: '≤ 45' })
    k.yap({ tur: 'etkinMaddeAlani', etkinMadde: em, alan: 'hedef_psd', deger: { d10: '', d50: '', d90: null } })
    expect(alan('hedef_psd').deger).toBeNull()
    expect(alan('bcs_sinifi').secenekler).toEqual(['Sınıf I', 'Sınıf II', 'Sınıf III', 'Sınıf IV'])
    expect(k.dene({ tur: 'etkinMaddeAlani', etkinMadde: em, alan: 'api_adi', deger: null })).toEqual({ hata: 'GECERSIZ_DEGER' })
    const em2 = k.yap({ tur: 'etkinMaddeEkle', ad: 'Madde B' })
    k.yap({ tur: 'etkinMaddeTasi', etkinMadde: em2, yon: 'yukari' })
    expect(k.em().etkinMaddeler.map((x) => x.ad)).toEqual(['Madde B', 'Madde A'])
    expect(k.dene({ tur: 'etkinMaddeTasi', etkinMadde: em2, yon: 'yukari' })).toEqual({ hata: 'TASINAMAZ' })
    const mensei2 = k.yap({ tur: 'menseiEkle', etkinMadde: em, uretici: { ad: 'Üretici B' }, ulke: 'Çin' })
    k.yap({ tur: 'menseiTasi', etkinMadde: em, mensei: mensei2, yon: 'yukari' })
    expect(k.em().etkinMaddeler[1].menseiler.map((x) => x.uretici)).toEqual(['Üretici B', 'Üretici A'])
    k.yap({ tur: 'menseiSil', etkinMadde: em, mensei })
    k.yap({ tur: 'etkinMaddeSil', etkinMadde: em2 })
    expect(k.em().etkinMaddeler.map((x) => [x.ad, x.menseiler.map((y) => y.uretici)])).toEqual([['Madde A', ['Üretici B']]])
  })
})

describe('Tedarik sekmesi (F2-38)', () => {
  const yer = { tur: 'tedarik' } as const
  const kur = () => {
    const k = kart()
    k.yap({ tur: 'satirEkle', yer, satir: 'e0000001', sutun: 'malzeme', deger: 'Malzeme 1' })
    const hucre = (sutun: string, deger: unknown): void => void k.yap({ tur: 'satirDeger', yer, satir: 'e0000001', sutun, deger })
    return { k, hucre, ilk: () => k.tedarik().satirlar[0] }
  }

  it('Bitti: yeni satırın kategorisi boş; kategori ekleniyor ve seçiliyor; olmayan kategori ve aynı ad kabul edilmiyor', () => {
    const { k, hucre, ilk } = kur()
    expect(ilk()).toMatchObject({ kategori: null, kategoriAdi: null, durum: { metin: 'Sipariş edilecek' } })
    const kategori = k.yap({ tur: 'kategoriEkle', ad: 'Ambalaj' })
    hucre('kategori', kategori)
    expect(ilk().kategoriAdi).toBe('Ambalaj')
    expect(k.tedarik().kategoriler.at(-1)).toEqual({ kimlik: kategori, ad: 'Ambalaj' })
    expect(k.dene({ tur: 'satirDeger', yer, satir: 'e0000001', sutun: 'kategori', deger: 'olmayan' })).toEqual({ hata: 'GECERSIZ_DEGER' })
    for (const ad of ['', 'AMBALAJ', 'kolon']) expect(k.dene({ tur: 'kategoriEkle', ad })).toEqual({ hata: 'GECERSIZ_AD' })
  })

  it('Bitti: tarih girilince durum kurala göre değişiyor; elle yazılan durum korunuyor; boşaltılınca yeniden tarihlerden', () => {
    const { k, hucre, ilk } = kur()
    hucre('siparis_miktari', { sayi: 2, birim: ' ADET' })
    expect(ilk().siparis_miktari).toEqual({ sayi: 2, birim: 'adet' })
    hucre('siparis_tarihi', '2026-12-01')
    expect(ilk().durum).toEqual({ metin: 'Sipariş edildi', elle: false })
    hucre('durum', 'Tedarikçide stok yok')
    hucre('gelis_tarihi', '2026-12-20')
    expect(ilk().durum).toEqual({ metin: 'Tedarikçide stok yok', elle: true })
    expect(k.tedarik().ozet).toEqual({ siparis: 1, teminEdildi: 0, bekleyen: 0 })
    hucre('durum', null)
    expect(ilk().durum.metin).toBe('Temin edildi')
    expect(k.tedarik().ozet).toEqual({ siparis: 1, teminEdildi: 1, bekleyen: 0 })
  })

  it('Bitti: sipariş referans ürüne bağlanıyor; ad bölümden okunuyor; başka kategoriye geçilirse bağ kalkıyor, ad kalıyor', () => {
    const { k, hucre, ilk } = kur()
    k.yap({ tur: 'satirEkle', yer: REFERANS, satir: 'c0000001', sutun: 'referans_urun', deger: 'Ürün X' })
    expect(k.dene({ tur: 'referansBagla', satir: 'e0000001', urun: 'c0000001' })).toEqual({ hata: 'GECERSIZ_DEGER' })
    hucre('kategori', 'referans_urun')
    expect(ilk()).toMatchObject({ malzeme: 'Malzeme 1', referans_urun: null }) // seçim yapılana kadar yazılı ad durur
    k.yap({ tur: 'referansBagla', satir: 'e0000001', urun: 'c0000001' })
    k.yap({ tur: 'satirDeger', yer: REFERANS, satir: 'c0000001', sutun: 'referans_urun', deger: 'Ürün X 10 mg' })
    expect(ilk()).toMatchObject({ malzeme: 'Ürün X 10 mg', referans_urun: 'c0000001' })
    hucre('kategori', 'kolon')
    expect(ilk()).toMatchObject({ malzeme: 'Ürün X 10 mg', referans_urun: null })
    expect(k.dene({ tur: 'referansBagla', satir: 'e0000001', urun: 'olmayan' })).toEqual({ hata: 'GECERSIZ_DEGER' })
  })

  it('Bitti: "+ Yeni referans ürün" ürünü bölüme ekliyor ve satırı bağlıyor', () => {
    const { k, hucre, ilk } = kur()
    hucre('kategori', 'referans_urun')
    const urun = k.yap({ tur: 'yeniReferansUrun', satir: 'e0000001', ad: ' Ürün Y ' })
    expect(k.tedarik().urunler).toEqual([{ kimlik: urun, ad: 'Ürün Y' }])
    expect(ilk()).toMatchObject({ malzeme: 'Ürün Y', referans_urun: urun })
    expect(k.dene({ tur: 'yeniReferansUrun', satir: 'e0000001', ad: '' })).toEqual({ hata: 'GECERSIZ_AD' })
    hucre('malzeme', null)
    expect(ilk()).toMatchObject({ malzeme: null, referans_urun: null })
  })

  it('Bitti: boş satır kaydedilmiyor; dört satır işlemi; kopya bağı da taşıyor', () => {
    const { k, hucre } = kur()
    hucre('kategori', 'referans_urun')
    const urun = k.yap({ tur: 'yeniReferansUrun', satir: 'e0000001', ad: 'Ürün Y' })
    expect(k.dene({ tur: 'satirEkle', yer, satir: 'e0000002', sutun: 'siparis_miktari', deger: null })).toEqual({ hata: 'BOS_SATIR' })
    const kopya = k.yap({ tur: 'satirCogalt', yer, satir: 'e0000001' })
    expect(k.tedarik().satirlar[1]).toMatchObject({ kimlik: kopya, referans_urun: urun })
    k.yap({ tur: 'satirTasi', yer, satir: kopya, yon: 'yukari' })
    expect(k.tedarik().satirlar.map((s) => s.kimlik)).toEqual([kopya, 'e0000001'])
    k.yap({ tur: 'satirSil', yer, satir: 'e0000001' })
    expect(k.tedarik().satirlar.map((s) => s.kimlik)).toEqual([kopya])
  })
})
