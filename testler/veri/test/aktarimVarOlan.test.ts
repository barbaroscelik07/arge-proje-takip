import { describe, expect, it } from 'vitest'
import type { AktarimProjesi } from '../../../ortak/raporlar/src/aktarim/model'
import { onizlemeHazirla, type Cevaplar } from '../../../ortak/raporlar/src/aktarim/onizleme'
import {
  AKTARIM_NOTLARI_ALANI,
  aktarilanProjeVerileri,
  aktarimHedefi,
  aktarimiUygula,
  bilgiAlaniDegeri,
  farkliAlanlar,
  gorevTarihHesaplari,
  kartGorunumu,
  kartIslemiUygula,
  projeGorevleri,
  tedarikOku,
  tedarikSatiriEkle,
  tedarikSatiriniDegistir,
  VARSAYILAN_SABLON_V1,
  yeniProjeBilgiVerileri,
  type KartIslemi
} from '../../../ortak/veri/src/index'
import { aktarim, doluAktarim, gorev, kart, lot, siparis } from './yardimci/aktarim'

// F3-18: Aktarım modelinin var olan projeye uygulanması (TASARIM.md "Var olan projeye ekle"). Önizleme, Raporlama
// ajanının işlevidir (onizlemeHazirla); burada onunla birlikte denenir. Veriler uydurmadır.
const SIMDI = new Date('2026-12-24T09:00:00.000Z')
type Veriler = Record<string, any>
const bosProje = (): Veriler => ({ ...yeniProjeBilgiVerileri(VARSAYILAN_SABLON_V1.bilgiler), gorevler: projeGorevleri(VARSAYILAN_SABLON_V1), etkin_madde: {}, tedarik: {} })
const doluProje = (p = doluAktarim()): Veriler => ({ ...bosProje(), ...aktarilanProjeVerileri(p, VARSAYILAN_SABLON_V1, SIMDI) })
const gorunum = (v: Veriler) => kartGorunumu(v, null, '2026-12-24')

function ekle(veriler: Veriler, dosyadaki: AktarimProjesi, cevaplar: Cevaplar = {}) {
  const once = structuredClone(veriler)
  const hedef = aktarimHedefi(veriler, dosyadaki)
  const onizleme = onizlemeHazirla(dosyadaki, cevaplar, hedef.mevcut)
  const degisen = aktarimiUygula(hedef, onizleme.proje, SIMDI)
  expect(veriler).toEqual(once) // girdi değişmez
  return { degisen, sorular: onizleme.sorular, veriler: { ...veriler, ...degisen } as Veriler }
}
function islemler(veriler: Veriler, ...liste: KartIslemi[]): Veriler {
  return liste.reduce((v, i) => {
    const s = kartIslemiUygula(v, i, SIMDI)
    if ('hata' in s) throw new Error(s.hata)
    return { ...v, ...s.degisen }
  }, veriler)
}
const dosyayiSec = (sorular: { kod: string }[]): Cevaplar => Object.fromEntries(sorular.map((s) => [s.kod, { secenek: 'dosya' }]))
const notlar = (v: Veriler): string => String((Object.values(v.genel.bilgiBolumleri.genel.alanlar) as { ad: string; deger: unknown }[]).find((a) => a.ad === AKTARIM_NOTLARI_ALANI)?.deger ?? '')

// Aynı satırların bütün dolu bilgileri farklı: her metne ek, her tarih ve sayı başka.
function farkliAktarim(): AktarimProjesi {
  const p = doluAktarim()
  const AD = /(urunAdi|uretici|apiUreticisi|ilgiliUrun|kaynak|lot|ad|tur|rol|birim|durum|kaynakSayfa|baslik|no|grup|yuzde)$/
  const gez = (n: Record<string, unknown>): void => {
    for (const [k, v] of Object.entries(n)) {
      if (typeof v === 'object' && v !== null) gez(v as Record<string, unknown>)
      else if (AD.test(k)) continue
      else if (k === 'api') n[k] = 'Dosyadaki Etken' // programdaki adı içermez: içerseydi tuz adı sayılırdı (F4-32)
      else if (typeof v === 'number') n[k] = v + 1
      else if (typeof v === 'string') n[k] = /^\d{4}-\d{2}/.test(v) ? v.replace(/^\d{4}/, '2031') : `${v} (dosya)`
    }
  }
  gez(p as unknown as Record<string, unknown>)
  p.notlar = []
  return p
}

describe('var olan projeye aktarım (F3-18)', () => {
  it('Boş projeye eklemek yeni proje oluşturmakla aynı sonucu veriyor', () => {
    const { veriler, sorular } = ekle(bosProje(), doluAktarim())
    expect(sorular).toEqual([])
    const duz = (v: Veriler) => JSON.parse(JSON.stringify(gorunum(v)).replace(/"[0-9a-f]{8}"/g, '"kimlik"'))
    expect(duz(veriler)).toEqual(duz(doluProje()))
  })

  it('Aynı dosyalar ikinci kez aktarıldı: soru yok, hiçbir dosya değişmiyor', () => {
    const { sorular, degisen } = ekle(doluProje(), doluAktarim())
    expect(sorular).toEqual([])
    expect(degisen).toEqual({})
  })

  it('Alan dolu: kullanıcı seçmedikçe hiçbir dolu bilgi değişmiyor (bütün bölümler); dosyadaki değerler notlarda', () => {
    const once = doluProje()
    const { sorular, degisen, veriler } = ekle(once, farkliAktarim())
    expect(sorular.length).toBeGreaterThan(40)
    expect(Object.keys(degisen)).toEqual(['genel'])
    const notAlani = Object.entries(once.genel.bilgiBolumleri.genel.alanlar as Record<string, { ad: string }>).find(([, a]) => a.ad === AKTARIM_NOTLARI_ALANI)![0]
    expect(farkliAlanlar(once.genel, degisen.genel)).toEqual([`bilgiBolumleri.genel.alanlar.${notAlani}.deger`])
    expect(notlar(veriler).startsWith(notlar(once))).toBe(true)
    expect(notlar(veriler)).toContain('Genel proje bilgileri · Doz: Dosyadaki: 10 mg (dosya)')
    expect(ekle(veriler, farkliAktarim()).degisen).toEqual({}) // aynı notlar yinelenmez
  })

  it('Kullanıcı dosyadaki değerleri seçti: hepsi yazılıyor, satırlar ve kimlikleri yerinde, programdaki değerler notlarda', () => {
    const once = doluProje()
    const { sorular } = ekle(once, farkliAktarim())
    const { veriler, degisen } = ekle(once, farkliAktarim(), dosyayiSec(sorular))
    const kimlikler = (v: Veriler) => {
      const g = gorunum(v)
      return [g.bolumler.map((b) => b.tablolar.map((t) => t.satirlar.map((s) => s.kimlik))), g.etkinMadde.etkinMaddeler.map((e) => [e.kimlik, e.menseiler.map((m) => [m.kimlik, m.bag, m.satirlar.map((s) => s.kimlik)])]), g.tedarik.satirlar.map((s) => [s.kimlik, s.referans_urun])]
    }
    expect(kimlikler(veriler)).toEqual(kimlikler(once))
    expect(Object.keys(degisen).sort()).toEqual(['dmf_cep', 'etkin_madde', 'formulasyon', 'genel', 'gorevler', 'grls', 'patent', 'referans', 'tedarik'])
    // Kalan tek fark bilgi taşımayan alanlardır: program artık dosyayla aynıdır.
    expect(ekle(veriler, farkliAktarim()).sorular).toEqual([])
    expect(bilgiAlaniDegeri(veriler.genel, 'genel', 'doz')).toBe('10 mg (dosya)')
    expect(notlar(veriler)).toContain('Programdaki: 10 mg')
    const aciklama = veriler.genel.bilgiBolumleri.durum.alanlar.formulasyon_aciklamasi
    expect([aciklama.deger.metin, aciklama.gecmis.map((a: { metin: string }) => a.metin)]).toEqual(['Deneme üretimi sürüyor. (dosya)', ['Deneme üretimi sürüyor.']])
  })

  it('Boş alan doluyor, olmayan satır sona ekleniyor; kullanıcının öteki bilgilerine dokunulmuyor', () => {
    const once = islemler(
      bosProje(),
      { tur: 'deger', bolum: 'genel', alan: 'urun_adi', deger: 'Uydurma Ürün' },
      { tur: 'deger', bolum: 'genel', alan: 'oncelik', deger: 2 },
      { tur: 'satirEkle', yer: { tur: 'tedarik' }, satir: 'aaaaaaa1', sutun: 'malzeme', deger: 'C18 KOLON' },
      { tur: 'satirDeger', yer: { tur: 'tedarik' }, satir: 'aaaaaaa1', sutun: 'gelen_miktar', deger: { sayi: 1, birim: 'adet' } }
    )
    const { veriler, sorular } = ekle(once, doluAktarim())
    expect(sorular).toEqual([])
    expect(bilgiAlaniDegeri(veriler.genel, 'genel', 'oncelik')).toBe(2)
    const t = gorunum(veriler).tedarik.satirlar
    expect(t[0]).toMatchObject({ kimlik: 'aaaaaaa1', malzeme: 'C18 KOLON', kategoriAdi: 'Kolon', gelen_miktar: { sayi: 1, birim: 'adet' }, siparis_miktari: { sayi: 1, birim: 'adet' }, gelis_tarihi: '2026-02-20', durum: { metin: 'Temin edildi', elle: false } })
    expect(t.map((s) => s.malzeme)).toEqual(['C18 KOLON', 'Madde M', 'Madde N', 'Madde N', 'Referans R', 'Referans S'])
  })

  it('Elle seçilen sipariş durumu tarih dolunca değişmiyor', () => {
    const once = islemler(bosProje(), { tur: 'satirEkle', yer: { tur: 'tedarik' }, satir: 'aaaaaaa1', sutun: 'malzeme', deger: 'Madde M' }, { tur: 'satirDeger', yer: { tur: 'tedarik' }, satir: 'aaaaaaa1', sutun: 'durum', deger: 'İptal' })
    const { veriler } = ekle(once, aktarim((p) => (p.siparisler = [siparis({ ad: 'Madde M', gelisTarihi: '2026-05-01', durum: 'Temin edildi' })])))
    expect(gorunum(veriler).tedarik.satirlar[0]).toMatchObject({ gelis_tarihi: '2026-05-01', durum: { metin: 'İptal', elle: true } })
  })

  it('Kartı olmayan DMF / CEP kaydı ve siparişi olmayan ürün: ikincisi açılmıyor, onlara bağlanıyor', () => {
    const once = bosProje()
    const satirEkle = (dosya: string, bolum: string, tablo: string, satir: object) => {
      const t = once[dosya].bilgiBolumleri[bolum].tablolar[tablo]
      t.satirlar.bbbbbbb1 = satir
      t.satirSirasi.push('bbbbbbb1')
    }
    satirEkle('dmf_cep', 'dmf_cep', 'ureticiler', { uretici: 'ÜRETİCİ A', dmf: { durum: 'Var', belge_no: 'eski', versiyon: '2' }, degerlendirme: 'Uygun' })
    satirEkle('referans', 'referans', 'referans_urunler', { referans_urun: 'Referans R', doz_form: '10 mg' })
    const { veriler, sorular } = ekle(once, doluAktarim())
    expect(sorular.map((s) => s.baslik)).toEqual(['DMF / CEP · Üretici A · DMF'])
    const g = gorunum(veriler)
    expect(g.etkinMadde.ureticiler.map((u) => [u.kimlik === 'bbbbbbb1', u.ad, u.dmf.belge_no, u.dmf.versiyon, u.cep.belge_no, u.degerlendirme, u.bagli])).toEqual([
      [true, 'ÜRETİCİ A', 'eski', '2', 'CEP 2020-1', 'Uygun', 1],
      [false, 'Üretici B', '', '', '', 'Teklif Num Geldi', 1], // F4-43
      [false, 'Üretici C', '', '', '', '', 1]
    ])
    expect(g.tedarik.urunler.map((u) => [u.kimlik === 'bbbbbbb1', u.ad, u.doz_form, u.aciklama, u.bagli])).toEqual([[true, 'Referans R', '10 mg', 'iki kutu', 1], [false, 'Referans S', '', 'aranıyor', 1]])
    const secilen = ekle(once, doluAktarim(), dosyayiSec(sorular)).veriler
    expect(secilen.dmf_cep.bilgiBolumleri.dmf_cep.tablolar.ureticiler.satirlar.bbbbbbb1.dmf).toEqual({ durum: 'Var', belge_no: 'DMF v3', versiyon: '2' })
  })

  it('Bağı olmayan menşei kartı: aynı adlı tek DMF / CEP kaydına bağlanıyor, yoksa yeni kayıt açılıyor', () => {
    let once = islemler(bosProje(), { tur: 'etkinMaddeEkle', ad: 'Etken X' })
    const em = gorunum(once).etkinMadde.etkinMaddeler[0].kimlik
    once = islemler(once, { tur: 'menseiEkle', etkinMadde: em, uretici: { ad: 'Üretici A' }, ulke: 'Ülke 9' })
    const { veriler } = ekle(once, aktarim((p) => ((p.etkinMadde.api = 'ETKEN X'), (p.menseiKartlari = [kart({ dmf: { var: true, belgeNo: 'D1' }, lotlar: [lot({ lot: 'L1', gelisTarihi: '2026-01-01' })] })]))))
    const kartlar = gorunum(veriler).etkinMadde.etkinMaddeler
    expect(kartlar).toHaveLength(1)
    expect(kartlar[0].menseiler).toHaveLength(1)
    expect(kartlar[0].menseiler[0]).toMatchObject({ uretici: 'Üretici A', ulke: 'Ülke 9', belgeler: { dmf: { belge_no: 'D1' } }, satirlar: [{ lot: 'L1', durum: { metin: 'Temin edildi' } }] })
  })

  it('Projede birden çok etkin madde: adı uyan karta yazılıyor; hiçbiri uymuyorsa yeni kart açılıyor, ötekilere dokunulmuyor', () => {
    const once = islemler(bosProje(), { tur: 'etkinMaddeEkle', ad: 'Etken Y' }, { tur: 'etkinMaddeEkle', ad: 'Etken X' })
    const adlar = (v: Veriler) => gorunum(v).etkinMadde.etkinMaddeler.map((e) => [e.ad, e.menseiler.length])
    expect(adlar(ekle(once, doluAktarim()).veriler)).toEqual([['Etken Y', 0], ['Etken X', 3]])
    const z = doluAktarim()
    z.etkinMadde.api = 'Etken Z'
    expect(adlar(ekle(once, z).veriler)).toEqual([['Etken Y', 0], ['Etken X', 0], ['Etken Z', 3]])
  })

  it('Kullanıcının sildiği bölümün ve alanın bilgisi notlara yazılıyor', () => {
    const uretim = Object.keys(bosProje().formulasyon.bilgiBolumleri.formulasyon.alanlar)[0]
    const once = islemler(bosProje(), { tur: 'bolumSil', bolum: 'patent' }, { tur: 'bolumSil', bolum: 'grls' }, { tur: 'alanSil', bolum: 'formulasyon', alan: uretim })
    const { veriler } = ekle(once, doluAktarim())
    expect(veriler.patent.bilgiBolumleri).toEqual({})
    for (const n of ['Patent Bilgileri: Hammadde / EP-1 / 10.01.2026 / 20.01.2026 / İncelendi', 'GRLS ve Alternatif Kaynaklar: Ülke 2, Ülke 3 / GRLS', 'Üretim yöntemi: Yaş granülasyon']) expect(notlar(veriler).split('\n')).toContain(n)
    expect(ekle(veriler, doluAktarim()).degisen).toEqual({})
  })

  it('Görev: hiç değiştirilmemiş görev sorusuz doluyor; süresi dosyadan gelen görevin programda kalan bitişi değişmiyor', () => {
    const once = islemler(bosProje(), { tur: 'gorevAlani', gorev: '4', alan: 'planlanan_baslangic', deger: '2026-02-01' }, { tur: 'gorevAlani', gorev: '4', alan: 'sure', deger: 10 }, { tur: 'gorevAlani', gorev: '5', alan: 'oncul', deger: '4' })
    const dosya = aktarim((p) => (p.gorevler = [gorev({ no: 4, ad: 'Referans ürün siparişi', grup: 2, planlananBaslangic: '2026-02-01', planlananSure: 20, planlananBitis: '2026-02-20', gerceklesenBaslangic: '2026-02-03', durum: 'Devam ediyor' })]))
    const { sorular } = ekle(once, dosya)
    expect(sorular.map((s) => s.baslik.split(' · ').at(-1))).toEqual(['Planlanan süre', 'Planlanan bitiş'])
    const hesap = (v: Veriler, g: string) => gorevTarihHesaplari(v.gorevler)[g]
    const secilmemis = ekle(once, dosya).veriler
    expect(secilmemis.gorevler.gorevler['4']).toMatchObject({ sure: 10, durum: 'Devam ediyor', gerceklesen_baslangic: '2026-02-03' })
    expect(hesap(secilmemis, '4').planlananBitis).toBe('2026-02-10')
    const yalnizSure = ekle(once, dosya, dosyayiSec([sorular[0]])).veriler
    expect(yalnizSure.gorevler.gorevler['4'].sure).toBe(20)
    expect(hesap(yalnizSure, '4').planlananBitis).toBe('2026-02-10')
    const ikisi = ekle(once, dosya, dosyayiSec(sorular)).veriler
    expect(ikisi.gorevler.gorevler['4']).not.toHaveProperty('planlanan_bitis') // hesapla aynı: elle girilmiş sayılmaz
    expect(hesap(ikisi, '5').planlananBaslangic).toBe('2026-02-21') // ardılı hesapla kayar
  })

  it('Görevin durumu dosyadakiyle değişince bitişi de değişiyor; eski durum ve bitiş notlarda', () => {
    const once = islemler(bosProje(), { tur: 'gorevAlani', gorev: '1', alan: 'gerceklesen_bitis', deger: '2026-03-01' })
    const dosya = aktarim((p) => (p.gorevler = [gorev({ no: 1, ad: 'Etkin madde patent incelemesi', grup: 1, durum: 'Devam ediyor', yuzde: 50 })]))
    const { sorular, degisen } = ekle(once, dosya)
    expect(Object.keys(degisen)).toEqual(['genel']) // ürün adı ve notlar
    const v = ekle(once, dosya, dosyayiSec(sorular)).veriler
    expect(v.gorevler.gorevler['1']).toMatchObject({ durum: 'Devam ediyor', gerceklesen_bitis: null })
    expect(notlar(v)).toContain('Programdaki: Tamamlandı · Gerçekleşen bitiş 01.03.2026')
  })

  it('Projeden silinmiş şablon görevi yeni görev olarak ekleniyor; silinen numarayı almıyor', () => {
    const once = islemler(bosProje(), { tur: 'gorevSil', gorev: '1' })
    const { veriler } = ekle(once, doluAktarim())
    expect(Object.values(veriler.gorevler.gorevler as Record<string, { no: number; ad: string }>).filter((g) => g.no > 32).sort((a, b) => a.no - b.no).map((g) => [g.no, g.ad])).toEqual([[33, 'Etkin madde patent incelemesi'], [34, 'Şablonda olmayan iş']])
  })
})

// F4-17a: Geliş Tarihi hücresinde yalnızca "+" ya da "GELDİ" yazan sipariş: önizlemede durumu "Temin edildi", tarihi boş.
describe('geldiği belli, tarihi yazmayan sipariş (F4-17a)', () => {
  const geldi = (ad: string, ek: Partial<AktarimProjesi['siparisler'][number]> = {}) => siparis({ ad, kategori: 'Kolon', miktar: null, skt: null, aciklama: null, siparisTarihi: null, gelisTarihi: null, durum: 'Temin edildi', ...ek })
  const dosya = (x: Partial<AktarimProjesi>) => aktarim((p) => void Object.assign(p, x))
  const satirlar = (v: Veriler) => tedarikOku(v.tedarik).satirlar
  const durumlar = (v: Veriler) => satirlar(v).map((s) => [s.malzeme, s.durum.metin, s.gelis_tarihi])

  it('Bitti: önizleme ile projeye yazılan durum aynı (yeni proje, var olan proje, referans ürün)', () => {
    const p = dosya({ siparisler: [geldi('A'), geldi('B', { siparisTarihi: '2026-05-01' }), geldi('C', { siparisTarihi: '2026-05-01', durum: 'Sipariş edildi' }), geldi('D', { durum: null })], referansUrunler: [geldi('Ref', { kategori: 'Referans ürün' })] })
    const beklenen = [['A', 'Temin edildi', null], ['B', 'Temin edildi', null], ['C', 'Sipariş edildi', null], ['D', '', null], ['Ref', 'Temin edildi', null]]
    expect([...onizlemeHazirla(p, {}).proje.siparisler, ...onizlemeHazirla(p, {}).proje.referansUrunler].map((s) => [s.ad, s.durum ?? '', s.gelisTarihi])).toEqual(beklenen)
    expect(durumlar(doluProje(p))).toEqual(beklenen)
    expect(durumlar(ekle(bosProje(), p).veriler)).toEqual(beklenen)
  })

  it('Bitti: sonradan girilen tarih durumu bozmuyor; aynı dosya yeniden eklenince bir şey değişmiyor', () => {
    const p = dosya({ siparisler: [geldi('A')] })
    const v = doluProje(p)
    const [{ kimlik }] = satirlar(v)
    for (const d of [{ siparis_tarihi: '2026-05-01' }, { tahmini_gelis: '2026-06-01' }, { gelis_tarihi: '2026-06-02' }]) {
      const t = tedarikSatiriniDegistir(v.tedarik, kimlik, d)
      expect(tedarikOku(t).satirlar[0].durum.metin).toBe('Temin edildi')
    }
    expect(ekle(v, p)).toMatchObject({ degisen: {}, sorular: [] })
  })

  it('Bitti: var olan satır: durumu tarihlerden geliyorsa sorusuz yazılıyor; elle yazılmışsa soruluyor, yanıtsız değişmiyor, "Dosyadaki" seçilince yazılıyor', () => {
    let v = bosProje()
    for (const d of [{ malzeme: 'A', siparis_tarihi: '2026-05-01' }, { malzeme: 'B', siparis_tarihi: '2026-05-01', durum: 'Tedarikçide stok yok' }, { malzeme: 'C', durum: 'İptal' }]) v = { ...v, tedarik: tedarikSatiriEkle(v.tedarik, { kategori: 'kolon', ...d }).veri }
    const p = dosya({ siparisler: [geldi('A'), geldi('B'), geldi('C')] })
    const ilk = ekle(v, p)
    expect(ilk.sorular.map((s) => s.baslik)).toEqual(['Tedarik · B · Durum', 'Tedarik · C · Durum'])
    expect(durumlar(ilk.veriler)).toEqual([['A', 'Temin edildi', null], ['B', 'Tedarikçide stok yok', null], ['C', 'İptal', null]])
    expect(durumlar(ekle(v, p, dosyayiSec(ilk.sorular)).veriler)).toEqual([['A', 'Temin edildi', null], ['B', 'Temin edildi', null], ['C', 'Temin edildi', null]])
  })

  it('Siparişi olmayan referans ürün: "GELDİ" yazan dosyayla siparişi oluşuyor', () => {
    const v = doluProje(dosya({ referansUrunler: [geldi('Ref', { kategori: 'Referans ürün', durum: null })] }))
    const siparissiz = { ...v, tedarik: {} }
    const s = ekle(siparissiz, dosya({ referansUrunler: [geldi('Ref', { kategori: 'Referans ürün' })] }))
    expect(durumlar(s.veriler)).toEqual([['Ref', 'Temin edildi', null]])
  })
})
