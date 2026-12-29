// Denetimde açılan üç örnek Proje Raporu'nun verisi (E 19): boş proje; uygulanamaz görevli proje; kullanıcının tablosu,
// sütunu ve görevi olan proje. Bütün adlar ve değerler uydurmadır.
import { gorevEkle, type ProjeGorevleriVerisi } from '../../../../ortak/veri/src/index.js'
import { uydurProje } from './uydurProje.js'

type Veri = Record<string, any>

export function bosProje(): Veri {
  return { ...uydurProje({ ad: 'Uydurma Boş Proje', durum: 'Başlamadı' }), dokumanlar: { dokumanlar: {} } }
}

const g = (durum: string, pb: string | null, sure: number | null, gb: string | null = null, ge: string | null = null) => ({ durum, sorumlu: 'Ayşe Örnek', planlanan_baslangic: pb, sure, gerceklesen_baslangic: gb, gerceklesen_bitis: ge })

export function uygulanamazliProje(): Veri {
  const v = uydurProje({
    ad: 'Uydurma Alfa 10 mg Film Tablet', durum: 'Devam ediyor', oncelik: 1, tur: 'Jenerik', hedef: '2027-09-30', formulasyon: 'Ayşe Örnek', analitik: 'Veli Deneme',
    aciklama: { formulasyon: 'Deneme üretimleri tamamlandı. '.repeat(6).trim(), analitik: 'Metot validasyonu sürüyor.', patent: 'Uydurma patentin süresi 2099 yılında doluyor.' },
    gorevler: {
      1: g('Tamamlandı', '2026-05-04', 15, '2026-05-04', '2026-05-20'), 2: g('Tamamlandı', '2026-05-19', 30, '2026-05-21', '2026-06-17'), 3: g('Tamamlandı', '2026-06-01', 20, null, null),
      4: g('Devam ediyor', '2026-11-20', 25, '2026-11-25'), 5: { ...g('Başlamadı', null, 10), oncul: '4' }, 6: g('Beklemede', '2027-01-15', 45), 12: g('Tamamlandı', '2026-05-04', 10, '2026-05-04', '2026-05-13'),
      13: g('Uygulanamaz', '2027-03-01', 20), 14: g('Uygulanamaz', '2027-03-21', 10), 15: { durum: 'Uygulanamaz' }, 17: { durum: 'Uygulanamaz' }, 7: { durum: 'Başlamadı', planlanan_bitis: '2027-04-30' }
    },
    tedarik: [{ malzeme: 'Kolon K', durum: 'Sipariş edilecek' }, { malzeme: 'Reaktif R', durum: 'Tedarikçide stok yok', kategori: 'reaktif', tahmini_gelis: '2027-01-10' }, { malzeme: 'Vazgeçilen standart', durum: 'İptal', kategori: 'referans_standart' }]
  }) as Veri
  Object.assign(v['genel'].bilgiBolumleri.genel.alanlar.proje_kodu, { deger: 'UYD-001' })
  Object.assign(v['genel'].bilgiBolumleri.genel.alanlar.baslangic_tarihi, { deger: '2026-05-04' })
  Object.assign(v['genel'].bilgiBolumleri.genel.alanlar.doz, { deger: '10 mg' })
  Object.assign(v['genel'].bilgiBolumleri.genel.alanlar.farmasotik_form, { deger: 'Film kaplı tablet' })
  tablo(v, 'dmf_cep', 'dmf_cep', 'ureticiler', {
    u1: { uretici: 'Üretici A Farma', dmf: { durum: 'Var', belge_no: 'A-DMF-07', versiyon: 'v2' }, cep: { durum: 'Yok', belge_no: 'SAKLI-1', versiyon: null }, gelis_tarihi: '2026-06-26', degerlendirme: 'Uygun' },
    u2: { uretici: 'Üretici B', dmf: { durum: 'Var', belge_no: 'B-AP-03', versiyon: 'v1' }, cep: { durum: 'Var', belge_no: 'CEP 2099-001 Rev 00', versiyon: null } }
  })
  tablo(v, 'referans', 'referans', 'referans_urunler', { r1: { referans_urun: 'Referans Alfa 10 mg', doz_form: '10 mg / film tablet', aciklama: 'Uydurma ürün' }, r2: { referans_urun: 'Referans Alfa 2. seri' } })
  const siparis = (d: object) => ({ siparis_miktari: { sayi: 2, birim: 'kutu' }, gelen_miktar: null, siparis_tarihi: '2026-09-01', tahmini_gelis: null, gelis_tarihi: null, lot: null, skt: null, aciklama: null, kategori: 'referans_urun', durum: { metin: 'Sipariş edildi', elle: false }, ...d })
  v['tedarik'].satirSirasi.push('s8', 's9')
  Object.assign(v['tedarik'].satirlar, {
    s8: siparis({ malzeme: 'eski ad', referans_urun: 'r1', gelen_miktar: { sayi: 2, birim: 'kutu' }, gelis_tarihi: '2026-10-01', lot: '10-12', skt: '2028-03', durum: { metin: 'Temin edildi', elle: false } }),
    s9: siparis({ malzeme: 'eski ad', referans_urun: 'r1', tahmini_gelis: '2026-12-30' })
  })
  const lot = (d: object) => ({ lot: null, durum: { metin: 'Temin edildi', elle: false }, miktar: { siparis: { sayi: 5, birim: 'kg' }, gelen: { sayi: 5, birim: 'kg' } }, siparis_tarihi: '2026-06-02', tahmini_gelis: null, gelis_tarihi: '2026-06-26', skt: '2029-06', d10: 2.1, d50: 14.8, d90: 38.2, kalite_degerlendirmesi: 'Uygun', ...d })
  const alan = (ad: string, deger: unknown, tur = 'metin') => ({ ad, tur, sablondan: true, deger })
  v['etkin_madde'] = {
    etkinMaddeSirasi: ['e1'],
    etkinMaddeler: {
      e1: {
        alanSirasi: ['api_adi', 'api_formu', 'bcs_sinifi', 'hedef_psd'],
        alanlar: { api_adi: alan('API adı', 'Uydurma alfa fumarat'), api_formu: alan('API formu (tuz / hidrat / polimorf)', 'Fumarat tuzu'), bcs_sinifi: alan('BCS sınıfı', 'Sınıf II'), hedef_psd: alan('Hedef PSD · D10 / D50 / D90', { d10: '≤ 5', d50: '10–20', d90: '≤ 45' }, 'hedef_psd') },
        aciklama: 'Hedef PSD uydurma bir kaynaktan alındı.\nSeçilen kaynak: Üretici A', farmakope_analitik_metot: 'Uydurma farmakope monografı var; analitik metot firma içi.',
        menseiSirasi: ['m1', 'm2', 'm3'],
        menseiler: {
          m1: { uretici: 'Üretici A', ulke: 'Hindistan', dmf_satiri: 'u1', satirSirasi: ['l1', 'l2'], satirlar: { l1: lot({ lot: 'L001' }), l2: lot({ lot: 'L002', gelis_tarihi: '2026-09-03', d90: 40.1 }) } },
          m2: { uretici: 'Bağsız Üretici', ulke: 'Çin', satirSirasi: ['l1'], satirlar: { l1: lot({ lot: null, durum: { metin: 'Sipariş edildi', elle: false }, miktar: { siparis: { sayi: 3, birim: 'kg' }, gelen: null }, gelis_tarihi: null, tahmini_gelis: '2027-01-15', skt: null, d10: null, d50: null, d90: null, kalite_degerlendirmesi: null }) } },
          m3: { uretici: 'Siparişsiz Üretici', ulke: null, satirSirasi: [], satirlar: {} }
        }
      }
    }
  }
  v['dokumanlar'] = { dokumanlar: {} }
  return v
}

export function ekliProje(): Veri {
  const v = uygulanamazliProje()
  v['genel'].bilgiBolumleri.genel.alanlar.urun_adi.deger = 'Uydurma Beta 25 mg / 5 mL Süspansiyon'
  v['gorevler'] = gorevEkle(v['gorevler'] as ProjeGorevleriVerisi, { ad: 'Kullanıcının eklediği uydurma görev', grup: 9 }).veri
  Object.assign(Object.values(v['gorevler'].gorevler as Record<string, any>).find((x) => x.no === 33)!, { planlanan_baslangic: '2027-02-01', sure: 12, aciklama: 'Uydurma açıklama' })
  const sutun = (ad: string, tur: string, ek: object = {}) => ({ ad, tur, sablondan: false, ...ek })
  const alan = (ad: string, tur: string, deger: unknown, ek: object = {}) => ({ ad, tur, sablondan: false, deger, ...ek })
  const formul = v['formulasyon'].bilgiBolumleri.formulasyon
  formul.alanlar.uretim_yontemi.deger = 'Yaş granülasyon'
  formul.alanSirasi.push('x1', 'x2', 'x3', 'x4', 'x5', 'x6')
  Object.assign(formul.alanlar, {
    x1: alan('Tablet sertliği', 'sayi_birim', { sayi: 95.5, birim: 'N' }, { birimler: ['N', 'kP'] }), x2: alan('Kaplama', 'onay_kutusu', true), x3: alan('Kullanılan ekipman', 'coklu_secim', ['Mikser', 'Fırın'], { secenekler: ['Mikser', 'Fırın', 'Pres'] }),
    x4: alan('Üretim notu', 'uzun_metin', `${'Uydurma uzun bir üretim notu. '.repeat(12).trim()}\nİkinci paragraf.`), x5: alan('Üretim kaydı', 'dosya', { dokuman: 'd1' }), x6: alan('Kaynak sayfa', 'dosya', { adres: 'https://example.com/belge', ad: 'Örnek belge' })
  })
  tablo(v, 'formulasyon', 'formulasyon', 'birim_formul', { f1: { madde: 'Uydurma alfa fumarat', miktar: '12,80 mg', islev: 'Etkin madde' }, f2: { madde: 'Laktoz', miktar: '46,20 mg', islev: 'Dolgu' } })
  const genis = Object.fromEntries(['Zaman', 'Tarih', 'Görünüş', 'Miktar tayini', 'Safsızlık', 'Çözünme', 'Sertlik', 'Su', 'Uygun mu', 'Not'].map((ad, i) => [`k${i}`, sutun(ad, ['metin', 'tarih', 'metin', 'sayi', 'sayi', 'metin', 'sayi_birim', 'sayi', 'onay_kutusu', 'uzun_metin'][i]!, i === 6 ? { birimler: ['N'] } : {})]))
  formul.tabloSirasi.push('t1')
  formul.tablolar.t1 = {
    ad: 'Stabilite sonuçları', sablondan: false, sutunSirasi: Object.keys(genis), sutunlar: genis, satirSirasi: ['s1', 's2'],
    satirlar: { s1: { k0: '0. ay', k1: '2026-08-01', k2: 'Beyaz tablet', k3: 99.8, k4: 0.12, k5: '%85 (30 dk)', k6: { sayi: 90, birim: 'N' }, k7: 2.4, k8: true, k9: 'Uydurma not' }, s2: { k0: '3. ay', k1: '2026-11-01', k3: 99.1, k8: false } }
  }
  const patent = v['patent'].bilgiBolumleri.patent.tablolar.patentler
  patent.sutunSirasi.push('p1')
  patent.sutunlar.p1 = sutun('Ülke', 'liste', { secenekler: ['TR', 'AB'] })
  tablo(v, 'patent', 'patent', 'patentler', { a1: { patent_turu: 'Hammadde', patent_no: 'UYD/2099/0001', talep_tarihi: '2025-08-14', cevaplanma_tarihi: '2025-09-02', inceleme_durumu: 'İncelendi', p1: 'TR' } })
  v['genel'].bilgiBolumleri.kb = { ad: 'Uydurma bölüm', sablondan: false, alanSirasi: ['b1', 'b2'], alanlar: { b1: alan('Bütçe kalemi', 'liste', 'A', { secenekler: ['A', 'B'] }), b2: alan('Adet', 'sayi', 12.5) }, tabloSirasi: ['bt'], tablolar: { bt: { ad: 'Boş tablo', sablondan: false, sutunSirasi: ['c1', 'c2'], sutunlar: { c1: sutun('Başlık', 'metin'), c2: sutun('Tarih', 'tarih') }, satirSirasi: [], satirlar: {} } } }
  v['genel'].bolumSirasi.push('kb')
  v['dokumanlar'] = { dokumanlar: { d1: { ad: 'Uydurma üretim kaydı.docx', saklama: 'bağlantı', yol: '\\\\uydurma-sunucu\\paylasim\\kayit.docx', gorev: '4', eklenme_tarihi: '2026-12-01T09:00:00.000Z', aciklama: 'Taslak' } } }
  return v
}

function tablo(v: Veri, dosya: string, bolum: string, kimlik: string, satirlar: Record<string, object>): void {
  const t = v[dosya].bilgiBolumleri[bolum].tablolar[kimlik]
  t.satirSirasi = Object.keys(satirlar)
  t.satirlar = satirlar
}

export const ORNEKLER: ReadonlyArray<readonly [dosya: string, veri: () => Veri]> = [['1-bos-proje', bosProje], ['2-uygulanamaz-gorevli-proje', uygulanamazliProje], ['3-kullanicinin-ekledikleri', ekliProje]]
