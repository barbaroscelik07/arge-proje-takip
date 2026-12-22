import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  bolumuOku,
  etkinMaddeEkle,
  etkinMaddeleriOku,
  kayitYazVeyaBeklet,
  klasorYapisiniKur,
  lotSatiriEkle,
  lotSatiriniDegistir,
  menseiEkle,
  siparisDurumuKurali,
  tedarikOku,
  tedarikSatiriEkle,
  tedarikSatiriniDegistir,
  VERI_SEMA_SURUMU,
  type SiparisTarihleri
} from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'

const satir = (durum = 'Sipariş edilecek', elle = false): SiparisTarihleri => ({ durum: { metin: durum, elle }, siparis_tarihi: null, gelis_tarihi: null })

describe('sipariş durumu kuralı (F2-16)', () => {
  it('Bitti: tarihler girilince durum değişiyor (Etkin Madde ve Tedarik satırında aynı işlev)', () => {
    // Tedarik
    const t = tedarikSatiriEkle({}, { kategori: 'kolon', malzeme: 'C18 kolon' })
    expect(tedarikOku(t.veri).satirlar[0].durum).toEqual({ metin: 'Sipariş edilecek', elle: false })
    let tv = tedarikSatiriniDegistir(t.veri, t.kimlik, { siparis_tarihi: '2026-12-01' })
    expect(tv.satirlar[t.kimlik].durum).toEqual({ metin: 'Sipariş edildi', elle: false })
    tv = tedarikSatiriniDegistir(tv, t.kimlik, { tahmini_gelis: '2027-01-10' })
    expect(tv.satirlar[t.kimlik].durum.metin).toBe('Sipariş edildi')
    tv = tedarikSatiriniDegistir(tv, t.kimlik, { gelis_tarihi: '2027-01-08', gelen_miktar: { sayi: 2, birim: 'adet' } })
    expect(tv.satirlar[t.kimlik].durum).toEqual({ metin: 'Temin edildi', elle: false })

    // Etkin madde lot satırı
    const em = etkinMaddeEkle({}, { api_adi: 'Rupatadin fumarat' })
    const m = menseiEkle(em.veri, em.kimlik, { uretici: 'Üretici B', ulke: 'Çin' })
    const l = lotSatiriEkle(m.veri, em.kimlik, m.kimlik, { miktar: { siparis: { sayi: 5, birim: 'kg' }, gelen: null } })
    let ev = lotSatiriniDegistir(l.veri, em.kimlik, m.kimlik, l.kimlik, { siparis_tarihi: '2026-11-12' })
    expect(ev.etkinMaddeler[em.kimlik].menseiler[m.kimlik].satirlar[l.kimlik].durum.metin).toBe('Sipariş edildi')
    ev = lotSatiriniDegistir(ev, em.kimlik, m.kimlik, l.kimlik, { lot: 'B-119', gelis_tarihi: '2027-01-15', miktar: { gelen: { sayi: 5, birim: 'kg' } } })
    const s = ev.etkinMaddeler[em.kimlik].menseiler[m.kimlik].satirlar[l.kimlik]
    expect(s.durum).toEqual({ metin: 'Temin edildi', elle: false })
    expect(s.miktar).toEqual({ siparis: { sayi: 5, birim: 'kg' }, gelen: { sayi: 5, birim: 'kg' } }) // sipariş miktarı korundu
    expect(etkinMaddeleriOku(ev)[0].menseiListesi[0].toplamGelen).toEqual([{ sayi: 5, birim: 'kg' }])

    // Satır tarihlerle açılırsa durum baştan kurala göre
    expect(tedarikSatiriEkle({}, { kategori: 'reaktif', siparis_tarihi: '2026-12-01' }).veri.satirlar).toSatisfy((x: object) => Object.values(x)[0].durum.metin === 'Sipariş edildi')
  })

  it('Bitti: elle "İptal" ya da serbest yazılmış bir durum tarih girilince değişmiyor', () => {
    const t = tedarikSatiriEkle({}, { kategori: 'reaktif', malzeme: 'Asetonitril (HPLC)' })
    let tv = tedarikSatiriniDegistir(t.veri, t.kimlik, { durum: 'İptal' })
    expect(tv.satirlar[t.kimlik].durum).toEqual({ metin: 'İptal', elle: true })
    tv = tedarikSatiriniDegistir(tv, t.kimlik, { siparis_tarihi: '2026-12-01' })
    tv = tedarikSatiriniDegistir(tv, t.kimlik, { gelis_tarihi: '2026-12-20' })
    expect(tv.satirlar[t.kimlik].durum).toEqual({ metin: 'İptal', elle: true })

    // Serbest yazılmış durum, satır açılırken verilmiş
    const t2 = tedarikSatiriEkle({}, { kategori: 'reaktif', durum: 'Tedarikçide stok yok' })
    const tv2 = tedarikSatiriniDegistir(t2.veri, t2.kimlik, { siparis_tarihi: '2026-12-01', gelis_tarihi: '2026-12-22' })
    expect(tv2.satirlar[t2.kimlik].durum).toEqual({ metin: 'Tedarikçide stok yok', elle: true })

    // Etkin madde satırında da aynı
    const em = etkinMaddeEkle({})
    const m = menseiEkle(em.veri, em.kimlik, { uretici: 'A' })
    const l = lotSatiriEkle(m.veri, em.kimlik, m.kimlik, { durum: 'Numune istendi' })
    const ev = lotSatiriniDegistir(l.veri, em.kimlik, m.kimlik, l.kimlik, { gelis_tarihi: '2027-01-15' })
    expect(ev.etkinMaddeler[em.kimlik].menseiler[m.kimlik].satirlar[l.kimlik].durum).toEqual({ metin: 'Numune istendi', elle: true })
  })

  it('Kural işlevi: listeden elle seçilen durum da korunuyor; aynı değişiklikte tarih ve durum verilirse elle durum geçerli; girdi değişmiyor', () => {
    const elleSecildi = siparisDurumuKurali(satir(), { durum: 'Sipariş edildi' })
    expect(siparisDurumuKurali(elleSecildi, { gelis_tarihi: '2027-01-01' }).durum).toEqual({ metin: 'Sipariş edildi', elle: true })
    expect(siparisDurumuKurali(satir(), { gelis_tarihi: '2027-01-01', durum: 'İptal' }).durum).toEqual({ metin: 'İptal', elle: true })
    const girdi = satir()
    const kopya = structuredClone(girdi)
    siparisDurumuKurali(girdi, { siparis_tarihi: '2026-12-01' })
    expect(girdi).toEqual(kopya)
  })

  it('Durum boş bırakılırsa elle durum kalkıyor ve tarihlerden bulunuyor; kendiliğinden durum tarih silinince geri dönüyor', () => {
    const a = siparisDurumuKurali(satir('İptal', true), { siparis_tarihi: '2026-12-01' })
    expect(a.durum).toEqual({ metin: 'İptal', elle: true })
    expect(siparisDurumuKurali(a, { durum: '' }).durum).toEqual({ metin: 'Sipariş edildi', elle: false })
    expect(siparisDurumuKurali(a, { durum: null }).durum).toEqual({ metin: 'Sipariş edildi', elle: false })
    const b = siparisDurumuKurali(satir(), { siparis_tarihi: '2026-12-01', gelis_tarihi: '2026-12-20' })
    expect(b.durum.metin).toBe('Temin edildi')
    expect(siparisDurumuKurali(b, { gelis_tarihi: null }).durum).toEqual({ metin: 'Sipariş edildi', elle: false })
    expect(siparisDurumuKurali(b, { gelis_tarihi: null, siparis_tarihi: null }).durum).toEqual({ metin: 'Sipariş edilecek', elle: false })
  })

  it('Hatalı girişler: olmayan satır, bilinmeyen sütun, olmayan kategori', () => {
    const t = tedarikSatiriEkle({}, { kategori: 'diger' })
    expect(() => tedarikSatiriniDegistir(t.veri, 'yok', { lot: 'x' })).toThrow('Satır bulunamadı')
    expect(() => tedarikSatiriniDegistir(t.veri, t.kimlik, { renk: 1 } as never)).toThrow('Bilinmeyen sütun')
    expect(() => tedarikSatiriniDegistir(t.veri, t.kimlik, { kategori: 'yok' })).toThrow('Kategori bulunamadı')
    const em = etkinMaddeEkle({})
    const m = menseiEkle(em.veri, em.kimlik, { uretici: 'A' })
    expect(() => lotSatiriniDegistir(m.veri, em.kimlik, m.kimlik, 'yok', { lot: 'x' })).toThrow('Satır bulunamadı')
  })

  describe('kayıtla', () => {
    let tmp: string
    let kok: string
    beforeEach(async () => {
      tmp = mkdtempSync(join(tmpdir(), 'arge-durum-k-'))
      kok = join(tmp, 'ag')
      mkdirSync(kok)
      await klasorYapisiniKur(kok)
    })
    afterEach(() => rmSync(tmp, { recursive: true, force: true }))

    it('Elle girilen durum diske yazılıp okunduktan sonra da elle sayılıyor ve tarihle ezilmiyor', async () => {
      const p = await projeOlustur(kok)
      const t = tedarikSatiriEkle((await bolumuOku(p.klasor, 'tedarik')).esas!.kayit.veri, { kategori: 'impurite', durum: 'İptal' })
      const r = await kayitYazVeyaBeklet(kok, 'projeler/P-0001', { sema: VERI_SEMA_SURUMU, bolum: 'tedarik', n: 2, dayanak: [p.kayitlar.tedarik], tarih: '2026-12-22T09:00:00.000Z', veri: t.veri, degisenAlanlar: [] }, join(tmp, 'bekleyen'))
      expect(r.durum).toBe('yazıldı')
      const okunan = (await bolumuOku(p.klasor, 'tedarik')).esas!.kayit.veri
      expect(tedarikSatiriniDegistir(okunan, t.kimlik, { gelis_tarihi: '2027-01-05' }).satirlar[t.kimlik].durum).toEqual({ metin: 'İptal', elle: true })
    })
  })
})
