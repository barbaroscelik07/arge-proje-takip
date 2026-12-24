import { describe, expect, it } from 'vitest'
import {
  degerYazisi,
  farkliAlanlar,
  gorunenAd,
  gorunenAlan,
  kartIslemiUygula,
  projeGorevleri,
  VARSAYILAN_BILGI_BOLUMLERI,
  VARSAYILAN_SABLON_V1,
  yeniProjeBilgiVerileri,
  type KartIslemi
} from '../../../ortak/veri/src/index'

// F2-25a: Alanın kayıttaki yerinden kullanıcının gördüğü ad ve değer yazısı. Veriler uydurmadır.
type Dosyalar = Record<string, unknown>
const DMF = { tur: 'bilgi', bolum: 'dmf_cep', tablo: 'ureticiler' } as const
const REFERANS = { tur: 'bilgi', bolum: 'referans', tablo: 'referans_urunler' } as const
const TEDARIK = { tur: 'tedarik' } as const

function kart() {
  let d: Dosyalar = { ...yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI), etkin_madde: {}, tedarik: {}, gorevler: projeGorevleri(VARSAYILAN_SABLON_V1) }
  const yap = (islem: KartIslemi): string => {
    const s = kartIslemiUygula(d, islem, new Date('2026-12-23T10:00:00.000Z'))
    if ('hata' in s) throw new Error(s.hata)
    d = { ...d, ...s.degisen }
    return s.eklenen ?? ''
  }
  const ad = (dosya: string, yol: string): string => gorunenAd(gorunenAlan(dosya, yol.split('.'), d))
  const yazi = (dosya: string, yol: string, deger: unknown): string => gorunenAlan(dosya, yol.split('.'), d).yazi(deger)
  return { yap, ad, yazi, veriler: () => d }
}
function dolu() {
  const k = kart()
  k.yap({ tur: 'satirEkle', yer: DMF, satir: 'b0000001', sutun: 'uretici', deger: 'Üretici A' })
  k.yap({ tur: 'satirEkle', yer: REFERANS, satir: 'c0000001', sutun: 'referans_urun', deger: 'Ürün X' })
  const em = k.yap({ tur: 'etkinMaddeEkle', ad: 'Madde A' })
  const mensei = k.yap({ tur: 'menseiEkle', etkinMadde: em, uretici: { satir: 'b0000001' }, ulke: 'Çin' })
  k.yap({ tur: 'satirEkle', yer: { tur: 'lot', etkinMadde: em, mensei }, satir: 'd0000001', sutun: 'lot', deger: 'L001' })
  k.yap({ tur: 'satirEkle', yer: TEDARIK, satir: 'e0000001', sutun: 'malzeme', deger: 'C18 kolon' })
  k.yap({ tur: 'satirDeger', yer: TEDARIK, satir: 'e0000001', sutun: 'kategori', deger: 'kolon' })
  k.yap({ tur: 'satirEkle', yer: TEDARIK, satir: 'e0000002', sutun: 'kategori', deger: 'referans_urun' })
  return { ...k, em, m: `etkinMaddeler.${em}.menseiler.${mensei}` }
}

describe('görünen ad (F2-25a)', () => {
  it('Bitti: her sekmeden bir alan ve bir tablo satırı doğru adla; adsız satır', () => {
    const { ad, yap, em, m } = dolu()
    expect(ad('genel', 'bilgiBolumleri.genel.alanlar.doz.deger')).toBe('Genel Proje Bilgileri · Doz')
    expect(ad('dmf_cep', 'bilgiBolumleri.dmf_cep.tablolar.ureticiler.satirlar.b0000001.degerlendirme')).toBe('DMF / CEP Bilgileri · Üretici A · Değerlendirme')
    expect(ad('dmf_cep', 'bilgiBolumleri.dmf_cep.tablolar.ureticiler.satirlar.b0000001.dmf.belge_no')).toBe('DMF / CEP Bilgileri · Üretici A · DMF · Belge no')
    expect(ad('etkin_madde', `etkinMaddeler.${em}.alanlar.api_formu.deger`)).toBe('Etkin Madde · Madde A · API formu (tuz / hidrat / polimorf)')
    expect(ad('etkin_madde', `${m}.ulke`)).toBe('Etkin Madde · Üretici A · Ülke')
    expect(ad('etkin_madde', `${m}.satirlar.d0000001.miktar.gelen`)).toBe('Etkin Madde · Üretici A · L001 · Gelen miktar')
    expect(ad('gorevler', 'gorevler.17.durum')).toBe('Görevler · 17 Pivotal BE çalışması · Durum')
    expect(ad('tedarik', 'satirlar.e0000001.durum')).toBe('Tedarik · C18 kolon · Durum')
    expect(ad('tedarik', 'satirlar.e0000002.lot')).toBe('Tedarik · adsız satır · Lot')
    yap({ tur: 'referansBagla', satir: 'e0000002', urun: 'c0000001' })
    yap({ tur: 'satirDeger', yer: REFERANS, satir: 'c0000001', sutun: 'referans_urun', deger: 'Ürün X 10 mg' })
    expect(ad('tedarik', 'satirlar.e0000002.lot')).toBe('Tedarik · Ürün X 10 mg · Lot') // bağlıysa bölümdeki adı
  })

  it('Bitti: yeniden adlandırılmış alan ve bölüm yeni adıyla; silinmiş kayıt yedekten okunuyor', () => {
    const { ad, yap, veriler } = dolu()
    yap({ tur: 'alanAdi', bolum: 'formulasyon', alan: 'uretim_formati', ad: 'Parti boyu' })
    yap({ tur: 'bolumAdi', bolum: 'formulasyon', ad: 'Üretim' })
    expect(ad('formulasyon', 'bilgiBolumleri.formulasyon.alanlar.uretim_formati.deger')).toBe('Üretim · Parti boyu')
    const once = veriler().tedarik
    yap({ tur: 'satirSil', yer: TEDARIK, satir: 'e0000001' })
    const g = gorunenAlan('tedarik', ['satirlar', 'e0000001'], veriler(), once)
    expect(gorunenAd(g)).toBe('Tedarik · C18 kolon · Satır')
    expect(g.yazi(undefined)).toBe('(silindi)')
    expect(g.yazi((once as { satirlar: Record<string, unknown> }).satirlar.e0000001)).toBe('Kategori: Kolon\nMalzeme / madde: C18 kolon\nDurum: Sipariş edilecek')
  })

  it('Değer yazıları: tarih, ay, sayı, birim, kategori ve bağlar görünen halleriyle; sıra listesi adlarla', () => {
    const { yazi, em, m, veriler } = dolu()
    expect(yazi('tedarik', 'satirlar.e0000001.siparis_tarihi', '2026-12-01')).toBe('01.12.2026')
    expect(yazi('tedarik', 'satirlar.e0000001.skt', '2029-06')).toBe('06.2029')
    expect(yazi('tedarik', 'satirlar.e0000001.kategori', 'kolon')).toBe('Kolon')
    expect(yazi('tedarik', 'satirlar.e0000001.referans_urun', 'c0000001')).toBe('Ürün X')
    expect(yazi('tedarik', 'satirlar.e0000001.referans_urun', 'ffffffff')).toBe('Silinmiş ürün')
    expect(yazi('tedarik', 'satirSirasi', ['e0000001', 'e0000002'])).toBe('C18 kolon\nadsız satır')
    expect(yazi('etkin_madde', `${m}.dmf_satiri`, 'b0000001')).toBe('Üretici A')
    expect(yazi('etkin_madde', 'etkinMaddeSirasi', [em])).toBe('Madde A')
    expect(yazi('etkin_madde', `etkinMaddeler.${em}.menseiSirasi`, [m.split('.')[3]])).toBe('Üretici A')
    expect(yazi('gorevler', 'gorevler.17.oncul', '16')).toBe('16 Stabilite takibi başlatılması')
    expect(yazi('gorevler', 'gorevler.17.sure', 79)).toBe('79 gün')
    expect(yazi('gorevler', 'gorevler.17.gerceklesen_bitis', '2026-12-01')).toBe('01.12.2026')
    expect(yazi('gorevler', 'gorevSirasi', ['1', '12'])).toBe('1 Etkin madde patent incelemesi\n12 Patent değerlendirmesi')
    expect(yazi('genel', 'bolumSirasi', ['genel', 'patent'])).toBe('Genel Proje Bilgileri\nPatent Bilgileri')
    expect(yazi('patent', 'bilgiBolumleri.patent', (veriler().patent as { bilgiBolumleri: Record<string, unknown> }).bilgiBolumleri.patent)).toBe('')
    expect([undefined, true, 2.5, { sayi: 15, birim: 'kg' }, { metin: 'Sipariş edildi', elle: false }, ['a', 'b']].map(degerYazisi)).toEqual(['', 'Evet', '2,5', '15 kg', 'Sipariş edildi', 'a\nb'])
    expect(degerYazisi({ metin: 'BE sürüyor', tarih: new Date(2026, 11, 22, 9, 5).toISOString() })).toBe('BE sürüyor\nSon güncelleme: 22.12.2026 09:05')
    expect(degerYazisi({ siparis: { sayi: 5, birim: 'kg' }, gelen: null })).toBe('5 kg / —')
    expect(degerYazisi({ durum: 'Var', belge_no: 'A-DMF-07', versiyon: null })).toBe('Var · A-DMF-07')
  })

  it('Bitti: kartta değişebilen hiçbir alanın adında iç yol ya da kimlik yok', () => {
    const k = dolu()
    const bos: Dosyalar = { ...yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI), etkin_madde: {}, tedarik: {} }
    k.yap({ tur: 'bolumEkle', ad: 'Stabilite' })
    k.yap({ tur: 'kategoriEkle', ad: 'Ambalaj' })
    k.yap({ tur: 'alanEkle', bolum: 'genel', ad: 'Sertlik', alanTuru: 'sayi_birim', secenekler: ['N'] })
    k.yap({ tur: 'aciklama', alan: 'formulasyon_aciklamasi', metin: 'x' })
    const adlar = Object.entries(bos).flatMap(([dosya, once]) => [
      ...farkliAlanlar(once, k.veriler()[dosya]).map((yol) => k.ad(dosya, yol)),
      ...yollar(k.veriler()[dosya]).map((yol) => k.ad(dosya, yol))
    ])
    adlar.push(...yollar(k.veriler().gorevler).map((yol) => k.ad('gorevler', yol)))
    expect(adlar.length).toBeGreaterThan(300)
    for (const ad of adlar) expect(ad).not.toMatch(/_|undefined|\b[0-9a-f]{8}\b|Sirasi|bilgiBolumleri|satirlar/)
    for (const yol of ['yeniAlan', 'satirlar', 'satirlar.e0000001.bilinmeyen_alan', '']) expect(k.ad('tedarik', yol)).toMatch(/Diğer bilgi$/)
  })
})

// Verideki bütün yollar (nesneler de dahil).
function yollar(v: unknown, on: string[] = []): string[] {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return []
  return Object.entries(v).flatMap(([k, x]) => [[...on, k].join('.'), ...yollar(x, [...on, k])])
}
