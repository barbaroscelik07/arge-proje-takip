import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  bilesikDeger,
  bolumuOku,
  etkinMaddeEkle,
  farkliAlanlar,
  kayitYaz,
  lotSatiriEkle,
  lotSatiriniDegistir,
  menseiEkle,
  otomatikBirlestir,
  secimleBirlestir,
  tedarikSatiriEkle,
  tedarikSatiriniDegistir,
  ucYonluBirlestir,
  VERI_SEMA_SURUMU,
  type EtkinMaddeVerisi,
  type TedarikVerisi
} from '../../../ortak/veri/src/index'

// F2-16b: Bileşik değerler birleştirmede tek alandır (KARARLAR.md 22.12.2026 07:04).

// Tedarik: tek satır, 5 kg sipariş, sipariş tarihi girilmiş (durum kendiliğinden "Sipariş edildi").
function tedarikTemeli(): { veri: TedarikVerisi; satir: string } {
  const t = tedarikSatiriEkle({}, { kategori: 'yardimci_madde', malzeme: 'Laktoz', siparis_miktari: { sayi: 5, birim: 'kg' }, siparis_tarihi: '2026-12-01' })
  return { veri: t.veri, satir: t.kimlik }
}

describe('bileşik değerler (F2-16b; dosya işlemi yok)', () => {
  it('Bitti (DEN-94, 1. örnek): miktar 5 kg iken biri "5 g", öteki "6 kg" yapıyor: "6 g" oluşmuyor, soru dönüyor', () => {
    const { veri, satir } = tedarikTemeli()
    const esas = tedarikSatiriniDegistir(veri, satir, { siparis_miktari: { sayi: 5, birim: 'g' } })
    const dal = tedarikSatiriniDegistir(veri, satir, { siparis_miktari: { sayi: 6, birim: 'kg' } })
    const s = ucYonluBirlestir(veri, esas, dal)
    expect(s.cakismalar).toEqual([
      { alan: `satirlar.${satir}.siparis_miktari`, yol: ['satirlar', satir, 'siparis_miktari'], ortakDeger: { sayi: 5, birim: 'kg' }, esasDeger: { sayi: 5, birim: 'g' }, dalDeger: { sayi: 6, birim: 'kg' } }
    ])
    expect((s.birlesik as TedarikVerisi).satirlar[satir].siparis_miktari).not.toEqual({ sayi: 6, birim: 'g' })
  })

  it('Bitti (DEN-94, 2. örnek): kendiliğinden "Sipariş edildi" iken biri listeden "Sipariş edildi" seçiyor, öteki geliş tarihini giriyor: soru dönüyor', () => {
    const { veri, satir } = tedarikTemeli()
    expect(veri.satirlar[satir].durum).toEqual({ metin: 'Sipariş edildi', elle: false })
    const esas = tedarikSatiriniDegistir(veri, satir, { durum: 'Sipariş edildi' }) // elle seçildi
    const dal = tedarikSatiriniDegistir(veri, satir, { gelis_tarihi: '2026-12-20' }) // kendiliğinden "Temin edildi"
    const s = ucYonluBirlestir(veri, esas, dal)
    expect(s.cakismalar).toEqual([
      { alan: `satirlar.${satir}.durum`, yol: ['satirlar', satir, 'durum'], ortakDeger: { metin: 'Sipariş edildi', elle: false }, esasDeger: { metin: 'Sipariş edildi', elle: true }, dalDeger: { metin: 'Temin edildi', elle: false } }
    ])
    // Elle girilmiş sayılan "Temin edildi" (karışım) oluşmuyor; geliş tarihi ayrı alan olarak birleşiyor
    expect((s.birlesik as TedarikVerisi).satirlar[satir].durum).not.toEqual({ metin: 'Temin edildi', elle: true })
    expect((s.birlesik as TedarikVerisi).satirlar[satir].gelis_tarihi).toBe('2026-12-20')
  })

  it('Bitti: yalnızca bir taraf değiştirdiyse bileşik değer sorusuz alınıyor (öteki taraf başka alanı değiştirmiş olsa da)', () => {
    const { veri, satir } = tedarikTemeli()
    const esas = tedarikSatiriniDegistir(veri, satir, { siparis_miktari: { sayi: 500, birim: 'g' } })
    const dal = tedarikSatiriniDegistir(veri, satir, { aciklama: 'Tedarikçi değişti', durum: 'Tedarikçide stok yok' })
    const s = ucYonluBirlestir(veri, esas, dal)
    expect(s.cakismalar).toEqual([])
    const r = (s.birlesik as TedarikVerisi).satirlar[satir]
    expect(r.siparis_miktari).toEqual({ sayi: 500, birim: 'g' })
    expect(r.durum).toEqual({ metin: 'Tedarikçide stok yok', elle: true })
    expect(r.aciklama).toBe('Tedarikçi değişti')
    // İki taraf aynı bileşik değeri verdiyse o alınıyor
    const ayni = ucYonluBirlestir(veri, esas, tedarikSatiriniDegistir(veri, satir, { siparis_miktari: { sayi: 500, birim: 'g' } }))
    expect(ayni.cakismalar).toEqual([])
  })

  it('Etkin Madde lot satırında: sipariş ve gelen miktar ayrı alanlardır; her biri kendi içinde tek alandır', () => {
    const em = etkinMaddeEkle({})
    const m = menseiEkle(em.veri, em.kimlik, { uretici: 'A' })
    const l = lotSatiriEkle(m.veri, em.kimlik, m.kimlik, { miktar: { siparis: { sayi: 5, birim: 'kg' }, gelen: null } })
    const satir = (v: EtkinMaddeVerisi) => v.etkinMaddeler[em.kimlik].menseiler[m.kimlik].satirlar[l.kimlik]
    // Biri sipariş miktarını, öteki gelen miktarı giriyor: ikisi de alınıyor
    const a = lotSatiriniDegistir(l.veri, em.kimlik, m.kimlik, l.kimlik, { miktar: { siparis: { sayi: 6, birim: 'kg' } } })
    const b = lotSatiriniDegistir(l.veri, em.kimlik, m.kimlik, l.kimlik, { miktar: { gelen: { sayi: 5, birim: 'kg' } } })
    const s = ucYonluBirlestir(l.veri, a, b)
    expect(s.cakismalar).toEqual([])
    expect(satir(s.birlesik as EtkinMaddeVerisi).miktar).toEqual({ siparis: { sayi: 6, birim: 'kg' }, gelen: { sayi: 5, birim: 'kg' } })
    // İkisi de sipariş miktarını farklı değiştiriyor: soru
    const c = lotSatiriniDegistir(l.veri, em.kimlik, m.kimlik, l.kimlik, { miktar: { siparis: { sayi: 5, birim: 'g' } } })
    expect(ucYonluBirlestir(l.veri, a, c).cakismalar.map((x) => x.yol.at(-1))).toEqual(['siparis'])
  })

  it('Tanıma ve değişen alanlar: bileşik değer değişen alanlar listesinde tek alan; benzemeyen nesnelerin içine eskisi gibi iniliyor', () => {
    expect(bilesikDeger({ sayi: 5, birim: 'kg' })).toBe(true)
    expect(bilesikDeger({ metin: 'İptal', elle: true })).toBe(true)
    expect(bilesikDeger({ ad: 'X', birim: 'Ar-Ge' })).toBe(false)
    expect(bilesikDeger({ sayi: 5, birim: 'kg', not: 'x' })).toBe(false)
    expect(farkliAlanlar({ m: { sayi: 5, birim: 'kg' } }, { m: { sayi: 6, birim: 'kg' } })).toEqual(['m'])
    expect(farkliAlanlar({ s: { ad: 'X', birim: 'A' } }, { s: { ad: 'Y', birim: 'A' } })).toEqual(['s.ad'])
    // Yeni eklenen (ortakta olmayan) bileşik değeri iki taraf farklı girdiyse de soru
    expect(ucYonluBirlestir({}, { m: { sayi: 5, birim: 'kg' } }, { m: { sayi: 6, birim: 'g' } }).cakismalar.map((x) => x.alan)).toEqual(['m'])
  })
})

describe('bileşik değerler: kayıtlarla ve seçimle (F2-16b; yerel geçici klasör)', () => {
  let klasor: string
  beforeEach(() => {
    klasor = mkdtempSync(join(tmpdir(), 'arge-bilesik-'))
  })
  afterEach(() => rmSync(klasor, { recursive: true, force: true }))

  it('Soru gelince seçilen tarafın bileşik değeri bütün olarak yazılıyor', async () => {
    const { veri, satir } = tedarikTemeli()
    const kayit = (n: number, dayanak: string[], v: unknown) => ({ sema: VERI_SEMA_SURUMU, bolum: 'tedarik', n, dayanak, tarih: '2026-12-22T09:00:00.000Z', veri: v, degisenAlanlar: [] })
    const r1 = await kayitYaz(klasor, kayit(1, [], veri))
    const a2 = await kayitYaz(klasor, kayit(2, [r1], tedarikSatiriniDegistir(veri, satir, { siparis_miktari: { sayi: 5, birim: 'g' } })))
    const b2 = await kayitYaz(klasor, kayit(2, [r1], tedarikSatiriniDegistir(veri, satir, { siparis_miktari: { sayi: 6, birim: 'kg' } })))
    const s = await bolumuOku(klasor, 'tedarik')
    const ilk = await otomatikBirlestir(klasor, s, a2, b2)
    expect(ilk.durum).toBe('soru gerekiyor')
    const alan = `satirlar.${satir}.siparis_miktari`
    const sonuc = await secimleBirlestir(klasor, s, a2, b2, { [alan]: 'dal' })
    expect(sonuc).toMatchObject({ durum: 'birleştirildi', kayit: { veri: { satirlar: { [satir]: { siparis_miktari: { sayi: 6, birim: 'kg' } } } }, degisenAlanlar: [alan] } })
  })
})
