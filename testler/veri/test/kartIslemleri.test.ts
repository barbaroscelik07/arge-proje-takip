import { describe, expect, it } from 'vitest'
import {
  etkinMaddeEkle,
  farkliAlanlar,
  hucreDegeriGecerli,
  kartBilgiBolumleri,
  kartIslemiUygula,
  menseiEkle,
  tedarikSatiriEkle,
  VARSAYILAN_BILGI_BOLUMLERI,
  yeniProjeBilgiVerileri,
  type EtkinMaddeVerisi,
  type KartIslemi,
  type TedarikVerisi
} from '../../../ortak/veri/src/index'

// F2-36: Proje kartındaki tablo satırları, açıklama kutuları ve bağlar. Veriler uydurmadır.
const SIMDI = new Date('2026-12-23T10:00:00.000Z')
type Dosyalar = Record<string, unknown>
const bos = (): Dosyalar => ({ ...yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI), etkin_madde: {}, tedarik: {} })
const uygula = (d: Dosyalar, islem: KartIslemi, simdi = SIMDI): { d: Dosyalar; degisen: string[]; eklenen?: string } => {
  const once = structuredClone(d)
  const s = kartIslemiUygula(d, islem, simdi)
  if ('hata' in s) throw new Error(s.hata)
  expect(d).toEqual(once) // girdi değişmez
  return { d: { ...d, ...s.degisen }, degisen: Object.keys(s.degisen).sort(), eklenen: s.eklenen }
}
const tablo = (d: Dosyalar, bolum: string, kimlik: string) => kartBilgiBolumleri(d).find((b) => b.kimlik === bolum)!.tablolar.find((t) => t.kimlik === kimlik)!
const GRLS = { tur: 'bilgi', bolum: 'grls', tablo: 'alternatif_kaynaklar' } as const
const REFERANS = { tur: 'bilgi', bolum: 'referans', tablo: 'referans_urunler' } as const
const DMF = { tur: 'bilgi', bolum: 'dmf_cep', tablo: 'ureticiler' } as const

const ureticiSutunu = 'api_ureticisi'
const adlar = (d: Dosyalar): unknown[] => tablo(d, GRLS.bolum, GRLS.tablo).satirlar.map((s) => s[ureticiSutunu])
const ucSatir = (): Dosyalar => ['a0000001', 'a0000002', 'a0000003'].reduce((d, satir, i) => uygula(d, { tur: 'satirEkle', yer: GRLS, satir, sutun: ureticiSutunu, deger: `Üretici ${i + 1}` }).d, bos())

describe('tablo satırları (F2-36)', () => {
  it('Bitti: satır ilk değerle ekleniyor ve sona geliyor; hücre değişiyor; boş satır kaydedilmiyor', () => {
    const d = ucSatir()
    expect(adlar(d)).toEqual(['Üretici 1', 'Üretici 2', 'Üretici 3'])
    const s = uygula(d, { tur: 'satirDeger', yer: GRLS, satir: 'a0000002', sutun: ureticiSutunu, deger: ' Üretici B ' })
    expect(s.degisen).toEqual(['grls'])
    expect(farkliAlanlar(d.grls, s.d.grls)).toEqual([`bilgiBolumleri.grls.tablolar.alternatif_kaynaklar.satirlar.a0000002.${ureticiSutunu}`])
    expect(adlar(s.d)).toEqual(['Üretici 1', 'Üretici B', 'Üretici 3'])
    for (const deger of [null, '', '  ']) expect(kartIslemiUygula(d, { tur: 'satirEkle', yer: GRLS, satir: 'a0000004', sutun: ureticiSutunu, deger }, SIMDI)).toEqual({ hata: 'BOS_SATIR' })
    for (const satir of ['a0000001', 'x', '__proto__']) expect(kartIslemiUygula(d, { tur: 'satirEkle', yer: GRLS, satir, sutun: ureticiSutunu, deger: 'x' }, SIMDI)).toEqual({ hata: 'GECERSIZ_KIMLIK' })
    expect(kartIslemiUygula(d, { tur: 'satirDeger', yer: GRLS, satir: 'a0000001', sutun: 'olmayan', deger: 'x' }, SIMDI)).toEqual({ hata: 'GECERSIZ_DEGER' })
    expect(kartIslemiUygula(d, { tur: 'satirDeger', yer: GRLS, satir: 'olmayan', sutun: ureticiSutunu, deger: 'x' }, SIMDI)).toEqual({ hata: 'SATIR_YOK' })
    expect(kartIslemiUygula(d, { tur: 'satirSil', yer: { ...GRLS, tablo: 'olmayan' }, satir: 'a0000001' }, SIMDI)).toEqual({ hata: 'TABLO_YOK' })
  })

  it('Bitti: Çoğalt kopyayı hemen altına koyuyor ve asıl satır değişmiyor; taşıma ve silme', () => {
    const d = ucSatir()
    const k = uygula(d, { tur: 'satirCogalt', yer: GRLS, satir: 'a0000001' })
    expect(adlar(k.d)).toEqual(['Üretici 1', 'Üretici 1', 'Üretici 2', 'Üretici 3'])
    expect(tablo(k.d, 'grls', GRLS.tablo).satirlar[1].kimlik).toBe(k.eklenen)
    const degisen = uygula(k.d, { tur: 'satirDeger', yer: GRLS, satir: k.eklenen!, sutun: ureticiSutunu, deger: 'Kopya' }).d
    expect(adlar(degisen)).toEqual(['Üretici 1', 'Kopya', 'Üretici 2', 'Üretici 3'])
    expect(adlar(uygula(d, { tur: 'satirTasi', yer: GRLS, satir: 'a0000003', yon: 'yukari' }).d)).toEqual(['Üretici 1', 'Üretici 3', 'Üretici 2'])
    expect(adlar(uygula(d, { tur: 'satirTasi', yer: GRLS, satir: 'a0000001', yon: 'asagi' }).d)).toEqual(['Üretici 2', 'Üretici 1', 'Üretici 3'])
    expect(kartIslemiUygula(d, { tur: 'satirTasi', yer: GRLS, satir: 'a0000001', yon: 'yukari' }, SIMDI)).toEqual({ hata: 'TASINAMAZ' })
    expect(adlar(uygula(d, { tur: 'satirSil', yer: GRLS, satir: 'a0000002' }).d)).toEqual(['Üretici 1', 'Üretici 3'])
  })

  it('DMF ve CEP hücresi: "Yok" seçilince belge bilgisi kayıtta duruyor; değer listeleri tabloyla geliyor', () => {
    const belge = { durum: 'Yok', belge_no: 'A-DMF-07', versiyon: 'v2' }
    const d = uygula(bos(), { tur: 'satirEkle', yer: DMF, satir: 'b0000001', sutun: 'dmf', deger: belge }).d
    expect(tablo(d, 'dmf_cep', 'ureticiler').satirlar[0].dmf).toEqual(belge)
    for (const kotu of ['Var', { durum: 'Belki', belge_no: null, versiyon: null }, { durum: 'Var', belge_no: 5, versiyon: null }]) expect(hucreDegeriGecerli('var_yok_belge', kotu)).toBe(false)
    const { sutunlar } = tablo(d, 'dmf_cep', 'ureticiler')
    expect(sutunlar.find((s) => s.kimlik === 'degerlendirme')).toMatchObject({ etiketli: true, secenekler: ['Uygun', 'İnceleniyor', 'Uygun değil'] })
  })
})

describe('referans ürünün siparişleri ve bağlar (F2-36)', () => {
  const siparisli = (): Dosyalar => {
    let d = uygula(bos(), { tur: 'satirEkle', yer: REFERANS, satir: 'c0000001', sutun: 'referans_urun', deger: 'Ürün X' }).d
    d = uygula(d, { tur: 'satirEkle', yer: REFERANS, satir: 'c0000002', sutun: 'referans_urun', deger: 'Ürün Y' }).d
    let v: unknown = {}
    for (const s of [{ siparis_tarihi: '2026-09-01', gelis_tarihi: '2026-10-05', skt: '2029-06' }, {}, { siparis_tarihi: '2026-12-01', tahmini_gelis: '2027-01-15' }]) v = tedarikSatiriEkle(v, { kategori: 'referans_urun', malzeme: 'eski ad', ...s }).veri
    for (const s of Object.values((v as TedarikVerisi).satirlar)) s.referans_urun = 'c0000001'
    return { ...d, tedarik: v }
  }

  it('Bitti: Tedarik\'teki siparişin durumu Referans Ürün satırında; sipariş tarihi en yeni üstte', () => {
    const d = siparisli()
    const [x, y] = tablo(d, 'referans', 'referans_urunler').satirlar
    expect(x.siparisler!.map((s) => [s.durum, s.gelis_tarihi, s.skt, s.tahmini_gelis])).toEqual([
      ['Sipariş edildi', null, null, '2027-01-15'],
      ['Temin edildi', '2026-10-05', '2029-06', null],
      ['Sipariş edilecek', null, null, null]
    ])
    expect([x.bagli, y.bagli, y.siparisler]).toEqual([3, 0, []])
  })

  it('F2-57: sütunun adı "Sipariş durumu"; eski adla kaydedilmiş projede de', () => {
    const d = structuredClone(bos()) as { referans: { bilgiBolumleri: { referans: { tablolar: { referans_urunler: { sutunlar: Record<string, { ad: string }> } } } } } }
    d.referans.bilgiBolumleri.referans.tablolar.referans_urunler.sutunlar.siparis_durumu.ad = "Sipariş durumu (Tedarik'ten)"
    expect(tablo(d, 'referans', 'referans_urunler').sutunlar.find((s) => s.tur === 'tedarikten')).toMatchObject({ ad: 'Sipariş durumu', secenekler: ['Sipariş edilecek', 'Sipariş edildi', 'Temin edildi', 'İptal'] })
  })

  it('Bitti (F2-57): durum Tedarik satırına yazılıyor; siparişsiz üründe bağlı tek satır açılıyor; durumu boş siparişte yeni satır açılmıyor', () => {
    const d = siparisli()
    const satirlar = (x: Dosyalar) => Object.entries((x.tedarik as TedarikVerisi).satirlar)
    const [k1, k2] = satirlar(d).map(([k]) => k)
    // Seçilen siparişin durumu; ötekiler ve ürün satırı değişmiyor
    const s = uygula(d, { tur: 'referansDurumu', urun: 'c0000001', siparis: k2, durum: ' İptal ' })
    expect([s.degisen, farkliAlanlar(d.tedarik, s.d.tedarik)]).toEqual([['tedarik'], [`satirlar.${k2}.durum`]])
    expect((s.d.tedarik as TedarikVerisi).satirlar[k2].durum).toEqual({ metin: 'İptal', elle: true })
    // Boş bırakılınca Tedarik'teki gibi tarihlerden bulunuyor
    expect((uygula(uygula(d, { tur: 'referansDurumu', urun: 'c0000001', siparis: k1, durum: 'İptal' }).d, { tur: 'referansDurumu', urun: 'c0000001', siparis: k1, durum: null }).d.tedarik as TedarikVerisi).satirlar[k1].durum).toEqual({ metin: 'Temin edildi', elle: false })
    // Siparişi olmayan ürün
    const y = uygula(d, { tur: 'referansDurumu', urun: 'c0000002', siparis: null, durum: 'Sipariş edildi' })
    expect(y.degisen).toEqual(['tedarik'])
    expect(satirlar(y.d)).toHaveLength(4)
    expect((y.d.tedarik as TedarikVerisi).satirlar[y.eklenen!]).toMatchObject({ kategori: 'referans_urun', malzeme: 'Ürün Y', referans_urun: 'c0000002', durum: { metin: 'Sipariş edildi', elle: true }, siparis_tarihi: null })
    expect((y.d.tedarik as TedarikVerisi).satirSirasi.at(-1)).toBe(y.eklenen)
    // Ekran yeni satırı henüz görmediyse de ikinci satır açılmıyor
    expect(satirlar(uygula(y.d, { tur: 'referansDurumu', urun: 'c0000002', siparis: null, durum: 'İptal' }).d)).toHaveLength(4)
    // Durumu boş kayıt
    const boslu = structuredClone(d)
    ;(boslu.tedarik as TedarikVerisi).satirlar[k2].durum = { metin: '', elle: false }
    const b = uygula(boslu, { tur: 'referansDurumu', urun: 'c0000001', siparis: k2, durum: 'Temin edildi' }).d
    expect([satirlar(b).length, (b.tedarik as TedarikVerisi).satirlar[k2].durum.metin]).toEqual([3, 'Temin edildi'])
    // Yeni ürün satırında ilk doldurulan hücre durumsa ürün satırı da açılıyor
    const yeni = uygula(d, { tur: 'referansDurumu', urun: 'c0000009', siparis: null, durum: 'İptal' })
    expect([yeni.degisen, tablo(yeni.d, 'referans', 'referans_urunler').satirlar.at(-1)]).toEqual([['referans', 'tedarik'], expect.objectContaining({ kimlik: 'c0000009', bagli: 1 })])
    for (const [islem, hata] of [
      [{ urun: 'c0000001', siparis: 'olmayan', durum: 'İptal' }, 'SATIR_YOK'],
      [{ urun: 'c0000002', siparis: k1, durum: 'İptal' }, 'SATIR_YOK'],
      [{ urun: 'c0000002', siparis: null, durum: null }, 'BOS_SATIR'],
      [{ urun: '__proto__', siparis: null, durum: 'İptal' }, 'GECERSIZ_KIMLIK']
    ] as const) expect(kartIslemiUygula(d, { tur: 'referansDurumu', ...islem }, SIMDI)).toEqual({ hata })
  })

  it('Bağlı ürün silinince siparişler kalıyor ve son bilinen adı koruyor; ürün geri gelirse bağ da geri geliyor', () => {
    const d = siparisli()
    const s = uygula(d, { tur: 'satirSil', yer: REFERANS, satir: 'c0000001' })
    expect(s.degisen).toEqual(['referans', 'tedarik'])
    expect(Object.values((s.d.tedarik as TedarikVerisi).satirlar).map((x) => x.malzeme)).toEqual(['Ürün X', 'Ürün X', 'Ürün X'])
    expect(tablo({ ...s.d, referans: d.referans }, 'referans', 'referans_urunler').satirlar[0].bagli).toBe(3)
    expect(uygula(d, { tur: 'satirSil', yer: REFERANS, satir: 'c0000002' }).degisen).toEqual(['referans'])
  })

  it('Bağlı üretici silinince menşei kartı son bilinen adı koruyor', () => {
    let d = uygula(bos(), { tur: 'satirEkle', yer: DMF, satir: 'b0000001', sutun: 'uretici', deger: 'Üretici A' }).d
    const em = etkinMaddeEkle({}, { api_adi: 'Madde A' })
    const m = menseiEkle(em.veri, em.kimlik, { uretici: 'eski ad' })
    m.veri.etkinMaddeler[em.kimlik].menseiler[m.kimlik].dmf_satiri = 'b0000001'
    d = { ...d, etkin_madde: m.veri }
    expect(tablo(d, 'dmf_cep', 'ureticiler').satirlar[0].bagli).toBe(1)
    const s = uygula(d, { tur: 'satirSil', yer: DMF, satir: 'b0000001' })
    expect(s.degisen).toEqual(['dmf_cep', 'etkin_madde'])
    expect((s.d.etkin_madde as EtkinMaddeVerisi).etkinMaddeler[em.kimlik].menseiler[m.kimlik].uretici).toBe('Üretici A')
  })
})

describe('açıklama kutuları (F2-36)', () => {
  const kutular = (d: Dosyalar) => Object.fromEntries(kartBilgiBolumleri(d).flatMap((b) => b.alanlar.filter((a) => a.tur === 'aciklama').map((a) => [a.kimlik, a])))

  it('Bitti: iki kutunun geçmişi ayrı', () => {
    let d = bos()
    const yaz = (alan: string, metin: string, gun: number): void => void (d = uygula(d, { tur: 'aciklama', alan, metin }, new Date(Date.UTC(2026, 11, gun))).d)
    yaz('formulasyon_aciklamasi', 'F1', 1)
    yaz('analitik_aciklamasi', 'A1', 2)
    yaz('formulasyon_aciklamasi', 'F2', 3)
    const k = kutular(d)
    expect(k.formulasyon_aciklamasi.deger).toMatchObject({ metin: 'F2', tarih: '2026-12-03T00:00:00.000Z' })
    expect((k.formulasyon_aciklamasi.gecmis as { metin: string }[]).map((g) => g.metin)).toEqual(['F1'])
    expect(k.analitik_aciklamasi.deger).toMatchObject({ metin: 'A1' })
    expect(k.analitik_aciklamasi.gecmis ?? []).toEqual([])
    expect(kartIslemiUygula(d, { tur: 'aciklama', alan: 'doz', metin: 'x' }, SIMDI)).toEqual({ hata: 'GECERSIZ_DEGER' })
    expect(kartIslemiUygula(d, { tur: 'olmayan' } as unknown as KartIslemi, SIMDI)).toEqual({ hata: 'BILINMEYEN_ISLEM' })
  })
})
