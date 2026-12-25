import { describe, expect, it } from 'vitest'
import { etkinMaddeSekmesi, farkliAlanlar, kartIslemiUygula, siparisBekliyor, tedarikSekmesi, VARSAYILAN_BILGI_BOLUMLERI, yeniProjeBilgiVerileri, type KartIslemi, type TabloYeri } from '../../../ortak/veri/src/index'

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

  it('Bitti: üretici adı Bilgiler\'de değişince bağ bozulmuyor; bağ kaldırılınca DMF / CEP bilgisi gidiyor, ad kalıyor', () => {
    const { k, em, mensei, dmfYaz, m } = kur()
    dmfYaz('uretici', 'Üretici A Ltd.')
    expect(m()).toMatchObject({ uretici: 'Üretici A Ltd.', bag: 'b0000001', ulke: 'Hindistan' })
    // F2-59: bağlıyken kartta değişen ad yalnızca tabloya yazılıyor
    expect(k.dene({ tur: 'menseiAlani', etkinMadde: em, mensei, alan: 'uretici', deger: ' ' })).toEqual({ hata: 'GECERSIZ_DEGER' })
    const s = k.dene({ tur: 'menseiAlani', etkinMadde: em, mensei, alan: 'uretici', deger: ' Üretici B ' }) as { degisen: Dosyalar }
    expect([Object.keys(s.degisen), farkliAlanlar(k.dosya('dmf_cep'), s.degisen.dmf_cep)]).toEqual([['dmf_cep'], ['bilgiBolumleri.dmf_cep.tablolar.ureticiler.satirlar.b0000001.uretici']])
    k.yap({ tur: 'menseiAlani', etkinMadde: em, mensei, alan: 'uretici', deger: ' Üretici B ' })
    expect(m()).toMatchObject({ uretici: 'Üretici B', bag: 'b0000001' })
    k.yap({ tur: 'menseiBelgesi', etkinMadde: em, mensei, kayit: null, degisen: {} })
    expect(m()).toMatchObject({ uretici: 'Üretici B', bag: null, belgeler: null })
    k.yap({ tur: 'menseiAlani', etkinMadde: em, mensei, alan: 'uretici', deger: 'Üretici C' })
    k.yap({ tur: 'menseiAlani', etkinMadde: em, mensei, alan: 'ulke', deger: '' })
    expect(m()).toMatchObject({ uretici: 'Üretici C', ulke: null })
    expect(k.dene({ tur: 'menseiAlani', etkinMadde: em, mensei, alan: 'uretici', deger: ' ' })).toEqual({ hata: 'GECERSIZ_DEGER' })
  })

  it('Bitti (F2-59): menşei kartından DMF / CEP bilgisi: yalnızca değişen bilgi yazılıyor; bağ kuruluyor, kaldırılıyor; yeni satır açılıyor', () => {
    const { k, em, mensei, dmfYaz, m } = kur()
    const belgesi = (kayit: { satir: string } | 'yeni' | null, degisen: Record<string, unknown> = {}, kart = mensei) => ({ tur: 'menseiBelgesi', etkinMadde: em, mensei: kart, kayit, degisen }) as KartIslemi
    const fark = (islem: KartIslemi): Record<string, string[]> => {
      const s = k.dene(islem) as { degisen: Dosyalar }
      return Object.fromEntries(Object.entries(s.degisen).map(([d, veri]) => [d, farkliAlanlar(k.dosya(d), veri).map((y) => y.replace('bilgiBolumleri.dmf_cep.tablolar.ureticiler.', ''))]))
    }
    const tablo = () => (k.dosya('dmf_cep') as { bilgiBolumleri: { dmf_cep: { tablolar: { ureticiler: { satirlar: Record<string, Dosyalar>; satirSirasi: string[] } } } } }).bilgiBolumleri.dmf_cep.tablolar.ureticiler
    dmfYaz('dmf', belge('Var', 'A-DMF-07', 'v2'))
    // Bağlı kart: yalnızca o alan
    expect(fark(belgesi({ satir: 'b0000001' }, { degerlendirme: 'Uygun' }))).toEqual({ dmf_cep: ['satirlar.b0000001.degerlendirme'] })
    k.yap(belgesi({ satir: 'b0000001' }, { dmf: { versiyon: ' v3 ' }, gelis_tarihi: '2026-12-01' }))
    expect(tablo().satirlar.b0000001).toEqual({ uretici: 'Üretici A', dmf: belge('Var', 'A-DMF-07', 'v3'), gelis_tarihi: '2026-12-01' })
    k.yap(belgesi({ satir: 'b0000001' }, { dmf: { durum: 'Yok' } })) // "Yok" öteki bilgileri silmiyor
    expect(tablo().satirlar.b0000001.dmf).toEqual(belge('Yok', 'A-DMF-07', 'v3'))
    k.yap(belgesi({ satir: 'b0000001' }, { dmf: { durum: null, belge_no: ' ', versiyon: null } }))
    expect(tablo().satirlar.b0000001.dmf).toBeNull()
    // Bağsız kart: var olan satıra bağlanma
    const kart2 = k.yap({ tur: 'menseiEkle', etkinMadde: em, uretici: { ad: 'üretici a' }, ulke: null })
    expect(fark(belgesi({ satir: 'b0000001' }, {}, kart2))).toEqual({ etkin_madde: [`etkinMaddeler.${em}.menseiler.${kart2}.dmf_satiri`, `etkinMaddeler.${em}.menseiler.${kart2}.uretici`] })
    k.yap(belgesi({ satir: 'b0000001' }, { cep: { durum: 'Var', belge_no: 'CEP 1' } }, kart2))
    expect(k.em().etkinMaddeler[0].menseiler.map((x) => [x.uretici, x.belgeler?.cep.belge_no])).toEqual([['Üretici A', 'CEP 1'], ['Üretici A', 'CEP 1']])
    expect(k.em().ureticiler).toMatchObject([{ kimlik: 'b0000001', bagli: 2, gelis_tarihi: '2026-12-01' }])
    // "Bağ yok": tablo satırı duruyor
    expect(fark(belgesi(null, {}, kart2))).toEqual({ etkin_madde: [`etkinMaddeler.${em}.menseiler.${kart2}.dmf_satiri`] })
    k.yap(belgesi(null, {}, kart2))
    // Yeni kayıt: tek satır, kartın adıyla, sona
    k.yap({ tur: 'menseiAlani', etkinMadde: em, mensei: kart2, alan: 'uretici', deger: 'Üretici Z' })
    const yeni = k.yap(belgesi('yeni', { dmf: { durum: 'Var', belge_no: 'Z-1' } }, kart2))
    expect([tablo().satirSirasi, tablo().satirlar[yeni]]).toEqual([['b0000001', yeni], { uretici: 'Üretici Z', dmf: belge('Var', 'Z-1') }])
    expect(k.em().etkinMaddeler[0].menseiler[1]).toMatchObject({ uretici: 'Üretici Z', bag: yeni })
    expect(m().bag).toBe('b0000001')
    for (const [islem, hata] of [
      [belgesi({ satir: 'olmayan' }), 'BAG_YOK'],
      [belgesi({ satir: 'b0000001' }, {}, 'olmayan'), 'KART_YOK'],
      [belgesi({ satir: 'b0000001' }, { dmf: { durum: 'Belki' } }), 'GECERSIZ_DEGER'],
      [belgesi({ satir: 'b0000001' }, { gelis_tarihi: '01.12.2026' }), 'GECERSIZ_DEGER'],
      [belgesi({ satir: 'b0000001' }, { olmayan: 'x' }), 'GECERSIZ_DEGER']
    ] as const) expect(k.dene(islem)).toEqual({ hata })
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
    expect(k.em().ureticiler).toEqual([{ kimlik: 'b0000001', ad: 'Üretici A', belgeNo: 'A-DMF-07', dmf: { durum: 'Var', belge_no: 'A-DMF-07', versiyon: '' }, cep: { durum: null, belge_no: '', versiyon: '' }, gelis_tarihi: null, degerlendirme: '', bagli: 1 }])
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
    const urun = k.yap({ tur: 'yeniReferansUrun', satir: 'e0000001', ad: ' Ürün Y ', doz_form: ' 10 mg tablet ', aciklama: '' })
    expect(k.tedarik().urunler).toEqual([{ kimlik: urun, ad: 'Ürün Y', doz_form: '10 mg tablet', aciklama: '', bagli: 1 }])
    expect(ilk()).toMatchObject({ malzeme: 'Ürün Y', referans_urun: urun })
    expect(k.dene({ tur: 'yeniReferansUrun', satir: 'e0000001', ad: '', doz_form: null, aciklama: null })).toEqual({ hata: 'GECERSIZ_AD' })
    hucre('malzeme', null)
    expect(ilk()).toMatchObject({ malzeme: null, referans_urun: null })
  })

  it('Bitti (F2-65): bağlı ürünün yalnızca değişen bilgisi yazılıyor; durumu boş satır yeni üründe "Sipariş edilecek" oluyor, dolu durum değişmiyor', () => {
    const { k, hucre, ilk } = kur()
    hucre('kategori', 'referans_urun')
    hucre('durum', 'İptal')
    const urun = k.yap({ tur: 'yeniReferansUrun', satir: 'e0000001', ad: 'Ürün Y', doz_form: '10 mg', aciklama: 'Not' })
    expect(ilk().durum.metin).toBe('İptal')
    const [referans, tedarik] = [k.dosya('referans'), k.dosya('tedarik')]
    k.yap({ tur: 'referansUrunDuzenle', satir: 'e0000001', urun, degisen: { ad: 'Ürün Z', aciklama: null } })
    expect([farkliAlanlar(referans, k.dosya('referans')).map((y) => y.split('.').at(-1)), k.dosya('tedarik')]).toEqual([['aciklama', 'referans_urun'], tedarik])
    expect([k.tedarik().urunler, ilk().malzeme]).toEqual([[{ kimlik: urun, ad: 'Ürün Z', doz_form: '10 mg', aciklama: '', bagli: 1 }], 'Ürün Z'])
    for (const [ek, hata] of [[{ ad: ' ' }, 'GECERSIZ_AD'], [{ urun: 'olmayan' }, 'BAG_YOK'], [{ satir: 'olmayan' }, 'SATIR_YOK']] as const) {
      const { ad = 'X', ...yeri } = ek as { ad?: string; urun?: string; satir?: string }
      expect(k.dene({ tur: 'referansUrunDuzenle', satir: 'e0000001', urun, degisen: { ad }, ...yeri })).toEqual({ hata })
    }
    const bos = structuredClone(k.dosya('tedarik')) as { satirlar: Record<string, { durum: unknown }> }
    bos.satirlar.e0000001.durum = { metin: '', elle: false }
    k.geriAl('tedarik', bos)
    k.yap({ tur: 'yeniReferansUrun', satir: 'e0000001', ad: 'Ürün Q', doz_form: null, aciklama: null })
    expect(ilk().durum).toEqual({ metin: 'Sipariş edilecek', elle: false })
  })

  it('Bitti: boş satır kaydedilmiyor; dört satır işlemi; kopya bağı da taşıyor', () => {
    const { k, hucre } = kur()
    hucre('kategori', 'referans_urun')
    const urun = k.yap({ tur: 'yeniReferansUrun', satir: 'e0000001', ad: 'Ürün Y', doz_form: null, aciklama: null })
    expect(k.dene({ tur: 'satirEkle', yer, satir: 'e0000002', sutun: 'siparis_miktari', deger: null })).toEqual({ hata: 'BOS_SATIR' })
    const kopya = k.yap({ tur: 'satirCogalt', yer, satir: 'e0000001' })
    expect(k.tedarik().satirlar[1]).toMatchObject({ kimlik: kopya, referans_urun: urun })
    k.yap({ tur: 'satirTasi', yer, satir: kopya, yon: 'yukari' })
    expect(k.tedarik().satirlar.map((s) => s.kimlik)).toEqual([kopya, 'e0000001'])
    k.yap({ tur: 'satirSil', yer, satir: 'e0000001' })
    expect(k.tedarik().satirlar.map((s) => s.kimlik)).toEqual([kopya])
  })
})

describe('Bekleyen sipariş (F3-20b)', () => {
  // Durum (null: tarihlerden bulunur), sipariş tarihi, geliş tarihi → bekliyor mu?
  const HALLER = [
    [null, null, null, true], // Sipariş edilecek
    [null, '2026-12-01', null, true], // Sipariş edildi
    [null, '2026-12-01', '2026-12-20', false], // Temin edildi
    ['Temin edildi', '2026-12-01', null, false],
    ['İptal', '2026-12-01', null, false],
    ['Tedarikçide stok yok', '2026-12-01', null, true],
    ['Tedarikçide stok yok', '2026-12-01', '2026-12-20', false],
    ['Sipariş edildi', null, '2026-12-20', false]
  ] as const

  it('Bitti: her hal; Tedarik sekmesi, Etkin Madde kartı ve ortak işlev aynı sayıyı veriyor', () => {
    const k = kart()
    const em = k.yap({ tur: 'etkinMaddeEkle', ad: 'Madde A' })
    const mensei = k.yap({ tur: 'menseiEkle', etkinMadde: em, uretici: { ad: 'Üretici A' }, ulke: null })
    HALLER.forEach(([durum, siparis, gelis], i) => {
      for (const [yer, satir, ilk] of [[{ tur: 'tedarik' }, `e000000${i}`, ['malzeme', `Malzeme ${i}`]], [{ tur: 'lot', etkinMadde: em, mensei }, `d000000${i}`, ['lot', `L00${i}`]]] as const) {
        k.yap({ tur: 'satirEkle', yer, satir, sutun: ilk[0], deger: ilk[1] })
        for (const [sutun, deger] of [['siparis_tarihi', siparis], ['gelis_tarihi', gelis], ['durum', durum]] as const) if (deger !== null) k.yap({ tur: 'satirDeger', yer, satir, sutun, deger })
      }
    })
    const beklenen = HALLER.map((h) => h[3])
    const tedarik = k.tedarik()
    const etkin = k.em()
    expect(tedarik.satirlar.map(siparisBekliyor)).toEqual(beklenen)
    expect(etkin.etkinMaddeler[0].menseiler[0].satirlar.map(siparisBekliyor)).toEqual(beklenen)
    expect([tedarik.ozet.bekleyen, etkin.ozet.bekleyen]).toEqual([3, 3])
  })

  it('Durumu boş satır beklemiyor (eski ya da bozuk kayıt)', () => {
    for (const metin of ['', '  ']) expect(siparisBekliyor({ durum: { metin, elle: true }, gelis_tarihi: null })).toBe(false)
    expect(siparisBekliyor({ durum: undefined as never, gelis_tarihi: null })).toBe(false)
  })
})
