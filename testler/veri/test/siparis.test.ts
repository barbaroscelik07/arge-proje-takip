import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  bolumuOku,
  cakismalariBul,
  ETKIN_MADDE_ALANLARI,
  etkinMaddeEkle,
  etkinMaddeleriOku,
  kayitYazVeyaBeklet,
  klasorYapisiniKur,
  LOT_SUTUNLARI,
  lotSatiriEkle,
  menseiEkle,
  bosLotSatiri,
  menseiToplamGelen,
  miktarlariTopla,
  TEDARIK_SUTUNLARI,
  tedarikKategorileri,
  tedarikKategorisiEkle,
  tedarikOku,
  tedarikSatiriEkle,
  VARSAYILAN_TEDARIK_KATEGORILERI,
  VERI_SEMA_SURUMU
} from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'

describe('etkin madde ve tedarik veri yapıları (F2-15)', () => {
  let tmp: string
  let kok: string

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-siparis-'))
    kok = join(tmp, 'ag')
    mkdirSync(kok)
    await klasorYapisiniKur(kok)
  })

  afterEach(() => {
    rmSync(tmp, { recursive: true, force: true })
  })

  // Projenin bir bölümüne yeni veriyi yazar (esasa dayanarak) ve okunan esas veriyi döndürür.
  async function yazVeOku(klasor: string, dayanak: string, bolum: string, veri: unknown): Promise<unknown> {
    const r = await kayitYazVeyaBeklet(kok, 'projeler/P-0001', { sema: VERI_SEMA_SURUMU, bolum, n: 2, dayanak: [dayanak], tarih: '2026-12-22T09:00:00.000Z', veri, degisenAlanlar: [] }, join(tmp, 'bekleyen'))
    expect(r.durum).toBe('yazıldı')
    const s = await bolumuOku(klasor, bolum)
    expect(cakismalariBul(s).dalUclari).toEqual([])
    return s.esas!.kayit.veri
  }

  it('Bitti: iki etkin madde, iki menşei ve lot satırları yazılıp okunuyor; toplam gelen miktar doğru', async () => {
    const p = await projeOlustur(kok)
    let veri = (await bolumuOku(p.klasor, 'etkin_madde')).esas!.kayit.veri // yeni projede boş
    expect(etkinMaddeleriOku(veri)).toEqual([])

    const em1 = etkinMaddeEkle(veri, { api_adi: 'Rupatadin fumarat', api_formu: 'Fumarat tuzu', hedef_psd: { d10: '≤ 5', d50: '10–20', d90: '≤ 45' } })
    const em2 = etkinMaddeEkle(em1.veri, { api_adi: 'Montelukast sodyum' })
    const a = menseiEkle(em2.veri, em1.kimlik, { uretici: 'Üretici A', ulke: 'Hindistan' })
    const b = menseiEkle(a.veri, em1.kimlik, { uretici: 'Üretici B', ulke: 'Çin' })
    let v: unknown = b.veri
    v = lotSatiriEkle(v, em1.kimlik, a.kimlik, { lot: 'L001', durum: 'Temin edildi', miktar: { siparis: { sayi: 5, birim: 'kg' }, gelen: { sayi: 5, birim: 'kg' } }, siparis_tarihi: '2026-06-02', gelis_tarihi: '2026-06-26', skt: '2029-06', d10: 2.1, d50: 14.8, d90: 38.2, kalite_degerlendirmesi: 'Uygun' }).veri
    v = lotSatiriEkle(v, em1.kimlik, a.kimlik, { lot: 'L002', miktar: { siparis: { sayi: 10, birim: 'kg' }, gelen: { sayi: 10, birim: 'kg' } } }).veri
    v = lotSatiriEkle(v, em1.kimlik, b.kimlik, { lot: 'B-118', miktar: { siparis: { sayi: 3, birim: 'kg' }, gelen: { sayi: 3, birim: 'kg' } } }).veri
    v = lotSatiriEkle(v, em1.kimlik, b.kimlik, { miktar: { siparis: { sayi: 5, birim: 'kg' }, gelen: null }, siparis_tarihi: '2026-11-12', tahmini_gelis: '2027-01-15' }).veri // bekleyen sipariş
    const c = menseiEkle(v, em2.kimlik, { uretici: 'Üretici C' })
    v = lotSatiriEkle(c.veri, em2.kimlik, c.kimlik, { lot: 'C-1', miktar: { siparis: { sayi: 2, birim: 'kg' }, gelen: { sayi: 1.5, birim: 'kg' } } }).veri

    veri = await yazVeOku(p.klasor, p.kayitlar.etkin_madde, 'etkin_madde', v)
    expect(veri).toEqual(v)
    const liste = etkinMaddeleriOku(veri)
    expect(liste.map((e) => e.alanlar.api_adi.deger)).toEqual(['Rupatadin fumarat', 'Montelukast sodyum'])
    expect(liste[0].alanListesi.map((x) => x.ad)).toEqual(ETKIN_MADDE_ALANLARI.map((x) => x.ad))
    expect(liste[0].alanlar.hedef_psd.deger).toEqual({ d10: '≤ 5', d50: '10–20', d90: '≤ 45' })
    expect(liste[0].menseiListesi.map((m) => [m.uretici, m.ulke, m.satirListesi.map((s) => s.lot)])).toEqual([
      ['Üretici A', 'Hindistan', ['L001', 'L002']],
      ['Üretici B', 'Çin', ['B-118', null]]
    ])
    const l001 = liste[0].menseiListesi[0].satirListesi[0]
    expect(l001).toMatchObject({ durum: { metin: 'Temin edildi', elle: true }, skt: '2029-06', d50: 14.8, kalite_degerlendirmesi: 'Uygun' })
    expect(liste[0].menseiListesi[1].satirListesi[1]).toMatchObject({ lot: null, durum: { metin: 'Sipariş edildi', elle: false }, tahmini_gelis: '2027-01-15' }) // F2-16: sipariş tarihi var
    // Toplam gelen miktar satırlardan: 5 + 10 = 15 kg; 3 kg (bekleyen sipariş sayılmıyor); 1,5 kg
    expect(liste[0].menseiListesi.map((m) => m.toplamGelen)).toEqual([[{ sayi: 15, birim: 'kg' }], [{ sayi: 3, birim: 'kg' }]])
    expect(liste[1].menseiListesi[0].toplamGelen).toEqual([{ sayi: 1.5, birim: 'kg' }])
    // Satır sütunları tasarımdakiler
    expect(LOT_SUTUNLARI.map((s) => s.ad)).toEqual(['Lot', 'Durum', 'Sipariş / gelen miktar', 'Sipariş tarihi', 'Tahmini geliş', 'Geliş tarihi', 'SKT', 'D10', 'D50', 'D90', 'Kalite değerlendirmesi'])
  })

  it('Bitti: tedarik satırı yeni kategoriyle yazılıp okunuyor', async () => {
    const p = await projeOlustur(kok)
    let veri = (await bolumuOku(p.klasor, 'tedarik')).esas!.kayit.veri
    expect(tedarikKategorileri(veri).map((k) => k.ad)).toEqual(['Yardımcı madde', 'Referans ürün', 'Referans standart', 'Kolon', 'Reaktif', 'İmpürite', 'Diğer'])
    const k = tedarikKategorisiEkle(veri, 'Ambalaj malzemesi')
    let v: unknown = tedarikSatiriEkle(k.veri, { malzeme: 'Alu-Alu blister folyo', kategori: k.kimlik, siparis_miktari: { sayi: 20, birim: 'kg' }, siparis_tarihi: '2026-12-10', aciklama: 'Pilot için' }).veri
    v = tedarikSatiriEkle(v, { malzeme: 'C18 kolon 150 × 4,6 mm, 3 µm', kategori: 'kolon', siparis_miktari: { sayi: 2, birim: 'adet' }, durum: 'Tedarikçide stok yok' }).veri

    veri = await yazVeOku(p.klasor, p.kayitlar.tedarik, 'tedarik', v)
    expect(veri).toEqual(v)
    const t = tedarikOku(veri)
    expect(t.kategoriler.at(-1)).toEqual({ kimlik: k.kimlik, ad: 'Ambalaj malzemesi', sablondan: false })
    expect(t.satirlar.map((s) => [s.malzeme, s.kategoriAdi])).toEqual([
      ['Alu-Alu blister folyo', 'Ambalaj malzemesi'],
      ['C18 kolon 150 × 4,6 mm, 3 µm', 'Kolon']
    ])
    expect(t.satirlar[0]).toMatchObject({ siparis_miktari: { sayi: 20, birim: 'kg' }, gelen_miktar: null, siparis_tarihi: '2026-12-10', aciklama: 'Pilot için' })
    expect(t.satirlar[1].durum).toEqual({ metin: 'Tedarikçide stok yok', elle: true })
    expect(TEDARIK_SUTUNLARI.map((s) => s.ad)).toEqual(['Kategori', 'Malzeme / madde', 'Sipariş miktarı', 'Gelen miktar', 'Sipariş tarihi', 'Tahmini geliş', 'Geliş tarihi', 'Lot', 'SKT', 'Durum', 'Açıklama'])
  })

  it('Toplam: birimler ayrı toplanıyor (dönüştürülmüyor), birim yazılışındaki harf ve boşluk farkı aynı birim; boş miktar atlanıyor', () => {
    expect(miktarlariTopla([{ sayi: 5, birim: 'kg' }, { sayi: 0.1, birim: ' KG ' }, null, { sayi: 500, birim: 'g' }, { sayi: 0.2, birim: 'kg' }])).toEqual([
      { sayi: 5.3, birim: 'kg' },
      { sayi: 500, birim: 'g' }
    ])
    expect(menseiToplamGelen({ satirlar: {} })).toEqual([])
    // Birimler satır sırasıyla: yalnızca rakamdan oluşan kimlik öne geçmez
    const lot = (sayi: number, birim: string) => ({ ...bosLotSatiri(), miktar: { siparis: null, gelen: { sayi, birim } } })
    expect(menseiToplamGelen({ satirSirasi: ['aaaaaaa1', '12345678'], satirlar: { aaaaaaa1: lot(3, 'kg'), 12345678: lot(2, 'g') } })).toEqual([{ sayi: 3, birim: 'kg' }, { sayi: 2, birim: 'g' }])
  })

  it('Hatalı girişler: bilinmeyen sütun ya da alan, olmayan etkin madde, menşei ya da kategori; aynı adlı kategori', () => {
    const em = etkinMaddeEkle({})
    const m = menseiEkle(em.veri, em.kimlik, { uretici: 'X' })
    expect(() => etkinMaddeEkle({}, { yok: 1 })).toThrow('Bilinmeyen alan')
    expect(() => menseiEkle(em.veri, 'yok', { uretici: 'X' })).toThrow('Etkin madde bulunamadı')
    expect(() => lotSatiriEkle(m.veri, em.kimlik, 'yok')).toThrow('Menşei bulunamadı')
    expect(() => lotSatiriEkle(m.veri, em.kimlik, m.kimlik, { renk: 'mavi' } as never)).toThrow('Bilinmeyen sütun')
    expect(() => tedarikSatiriEkle({}, { kategori: 'yok' })).toThrow('Kategori bulunamadı')
    expect(() => tedarikKategorisiEkle({}, '  kolon ')).toThrow('zaten var')
    expect(() => tedarikKategorisiEkle({}, '   ')).toThrow('boş')
    const k = tedarikKategorisiEkle({}, 'Ambalaj  malzemesi')
    expect(k.veri.kategoriler[k.kimlik].ad).toBe('Ambalaj malzemesi')
    expect(() => tedarikKategorisiEkle(k.veri, 'AMBALAJ MALZEMESİ')).toThrow('zaten var')
    expect(VARSAYILAN_TEDARIK_KATEGORILERI.some((x) => x.kimlik === k.kimlik)).toBe(false)
  })

  it('İşlevler girdiyi değiştirmiyor; okuma sıra listesinde olmayan kaydı sona koyuyor', () => {
    const em = etkinMaddeEkle({})
    const kopya = structuredClone(em.veri)
    menseiEkle(em.veri, em.kimlik, { uretici: 'X' })
    expect(em.veri).toEqual(kopya)
    const t = tedarikSatiriEkle({}, { kategori: 'diger', malzeme: 'A' })
    const t2 = tedarikSatiriEkle(t.veri, { kategori: 'diger', malzeme: 'B' })
    const bozuk = { ...t2.veri, satirSirasi: [t2.kimlik, 'olmayan', t2.kimlik] }
    expect(tedarikOku(bozuk).satirlar.map((s) => s.malzeme)).toEqual(['B', 'A'])
  })
})
