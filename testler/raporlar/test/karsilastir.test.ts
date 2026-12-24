import { describe, it, expect } from 'vitest'
import { bosAktarimProjesi, onizlemeHazirla, type AktarimGorev, type AktarimProjesi, type AktarimSiparis } from '../../../ortak/raporlar/src/index.js'

const siparis = (x: Partial<AktarimSiparis>): AktarimSiparis => ({ kategori: null, ad: 'M', miktar: null, siparisTarihi: null, gelisTarihi: null, skt: null, durum: null, aciklama: null, ...x })
const gorev = (x: Partial<AktarimGorev>): AktarimGorev => ({
  no: 1, ad: 'G1', grup: 1, sorumlular: [], planlananBaslangic: null, planlananSure: null, planlananBitis: null, gerceklesenBaslangic: null, gerceklesenBitis: null, durum: 'Başlamadı', yuzde: null, aciklama: null, ...x
})
const proje = (duzenle: (p: AktarimProjesi) => void): AktarimProjesi => { const p = bosAktarimProjesi('dosya'); duzenle(p); return p }

describe('F3-13 var olan projeyle karşılaştırma', () => {
  it('boş alan dolar; farklı dolu alan soru olur, programdaki değer seçilidir ve sorusuz değişmez', () => {
    const yeni = proje((p) => { p.genel = { ...p.genel, projeKodu: 'P-1', doz: '10 mg', farmasotikForm: 'tablet' } })
    const mevcut = proje((p) => { p.genel = { ...p.genel, urunAdi: 'Ad', doz: '20 mg', farmasotikForm: 'tablet' } })
    const o = onizlemeHazirla(yeni, {}, mevcut)
    expect(o.proje.genel).toMatchObject({ urunAdi: 'Ad', projeKodu: 'P-1', doz: '20 mg', farmasotikForm: 'tablet' })
    expect(o.sorular.map((s) => [s.kod, s.cevap.secenek])).toEqual([['programda-farkli:genel:doz', 'Programdaki: 20 mg']])
    expect(o.proje.notlar.map((n) => n.metin)).toEqual(['Dosyadaki: 10 mg'])
    const secilen = onizlemeHazirla(yeni, { 'programda-farkli:genel:doz': { secenek: 'Dosyadaki: 10 mg' } }, mevcut).proje
    expect(secilen.genel.doz).toBe('10 mg')
    expect(secilen.notlar.map((n) => n.metin)).toEqual(['Programdaki: 20 mg'])
    expect(mevcut.genel.doz).toBe('20 mg')
  })

  it('programdaki hiçbir dolu bilgi cevap verilmeden değişmez (bütün bölümler)', () => {
    const doldur = (x: string, tarih: string, sayi: number) => proje((p) => {
      p.genel = { urunAdi: 'Ad', projeKodu: x, doz: x, farmasotikForm: x, baslangicTarihi: tarih, hedefBitisTarihi: tarih, projeSorumlulari: [{ ad: x, rol: 'Analist' }] }
      p.etkinMadde = { api: x, formu: x, bcs: x, hedefPsd: { d10: x, d50: x, d90: x } }
      p.formulasyon = { uretimYontemi: x, uretimFormati: x, projeDurumu: x }
      p.patentler = [{ kimlik: 'p1', tur: 'Hammadde', ad: 'P', talepTarihi: tarih, cevapTarihi: tarih, incelemeDurumu: x === 'dosya' ? 'İncelendi' : x, incelemeListede: x === 'dosya' }]
      p.kaynaklar = [{ kimlik: 'k1', apiUreticisi: 'U', mensei: x, ilgiliUrun: 'I', kaynak: null, durum: x }]
      const s = siparis({ kimlik: 's1', kategori: x, miktar: { deger: sayi, birim: 'g' }, siparisTarihi: tarih, gelisTarihi: tarih, skt: tarih.slice(0, 7), durum: 'Temin edildi', aciklama: x })
      p.siparisler = [s]
      p.referansUrunler = [{ ...s, kategori: 'Referans ürün' }]
      p.menseiKartlari = [{ kimlik: 'm1', uretici: 'U', dmf: { var: true, belgeNo: x }, cep: { var: true, belgeNo: x }, gelisTarihi: tarih, lotlar: [{ kimlik: 'l1', uretici: 'U', lot: 'L', miktar: { deger: sayi, birim: 'g' }, gelisTarihi: tarih, skt: tarih.slice(0, 7), d10: sayi, d50: sayi, d90: sayi, kaliteDegerlendirmesi: x }] }]
      p.gorevler = [gorev({ kimlik: 'g1', sorumlular: [{ ad: x, rol: 'Analist' }], planlananBaslangic: tarih, planlananSure: sayi, planlananBitis: tarih, gerceklesenBaslangic: tarih, gerceklesenBitis: tarih, durum: 'Tamamlandı', aciklama: x })]
    })
    const mevcut = doldur('program', '2026-01-01', 1), yeni = doldur('dosya', '2026-02-02', 2)
    const o = onizlemeHazirla(yeni, {}, mevcut)
    const { notlar: _n, uyarilar: _u, kaynakSayfa: _k, sorular: _s, ...kalan } = o.proje
    const { notlar: _n2, uyarilar: _u2, kaynakSayfa: _k2, sorular: _s2, ...beklenen } = mevcut
    expect(kalan).toEqual(beklenen)
    // genel 5 + sorumlu 1, etkin madde 4, formülasyon 3, patent 3, kaynak 2, referans 5, tedarik 6, kart 3, lot 7, görev 7
    expect(o.sorular).toHaveLength(46)
    // Her soruda dosyadaki değer seçilirse program dosyadaki bilgileri alır; satırların kimliği korunur.
    const hepsi = onizlemeHazirla(yeni, Object.fromEntries(o.sorular.map((s) => [s.kod, { secenek: s.secenekler[1]! }])), mevcut).proje
    expect(JSON.stringify({ ...hepsi, notlar: [], kaynakSayfa: '' })).not.toMatch(/program|2026-01/)
    expect(hepsi.siparisler[0]!.kimlik).toBe('s1')
    expect(hepsi.patentler[0]!.incelemeListede).toBe(true)
  })

  it('olmayan satır sona eklenir, olan satırın yalnızca boşları dolar; aynı adlı satırlar sırayla eşlenir', () => {
    const mevcut = proje((p) => { p.siparisler = [siparis({ kimlik: 'a', ad: 'İmpürite A', siparisTarihi: '2026-01-01', durum: 'Sipariş edildi' })] })
    const yeni = proje((p) => { p.siparisler = [siparis({ ad: 'IMPÜRİTE A', siparisTarihi: '2026-01-01', gelisTarihi: '2026-02-01', durum: 'Temin edildi' }), siparis({ ad: 'İmpürite A' }), siparis({ ad: 'B' })] })
    const o = onizlemeHazirla(yeni, {}, mevcut)
    expect(o.sorular).toEqual([])
    expect(o.proje.siparisler.map((s) => [s.kimlik, s.ad, s.gelisTarihi, s.durum])).toEqual([['a', 'İmpürite A', '2026-02-01', 'Temin edildi'], [undefined, 'İmpürite A', null, null], [undefined, 'B', null, null]])
  })

  it('elle verilmiş sipariş durumu tarih eklenince değişmez', () => {
    const mevcut = proje((p) => { p.siparisler = [siparis({ durum: 'İptal' })] })
    const yeni = proje((p) => { p.siparisler = [siparis({ gelisTarihi: '2026-02-01', durum: 'Temin edildi' })] })
    expect(onizlemeHazirla(yeni, {}, mevcut).proje.siparisler[0]).toMatchObject({ gelisTarihi: '2026-02-01', durum: 'İptal' })
  })

  it('görev durumu ve bitişi birlikte değişir; dosyadaki "Başlamadı" programdaki durumu sormaz', () => {
    const mevcut = proje((p) => { p.gorevler = [gorev({ durum: 'Devam ediyor' }), gorev({ no: 2, ad: 'G2', durum: 'Beklemede' })] })
    const yeni = proje((p) => { p.gorevler = [gorev({ durum: 'Tamamlandı', gerceklesenBitis: '2026-03-03' }), gorev({ no: 2, ad: 'G2' })] })
    const o = onizlemeHazirla(yeni, {}, mevcut)
    expect(o.sorular).toHaveLength(1)
    expect(o.proje.gorevler[0]).toMatchObject({ durum: 'Devam ediyor', gerceklesenBitis: null })
    const s = o.sorular[0]!
    expect(onizlemeHazirla(yeni, { [s.kod]: { secenek: s.secenekler[1]! } }, mevcut).proje.gorevler[0]).toMatchObject({ durum: 'Tamamlandı', gerceklesenBitis: '2026-03-03' })
  })

  it('sorumlular role göre karşılaştırılır: boş rol dolar, dolu rol sorulur', () => {
    const mevcut = proje((p) => { p.genel.projeSorumlulari = [{ ad: 'Kişi A', rol: 'Analist' }] })
    const yeni = proje((p) => { p.genel.projeSorumlulari = [{ ad: 'Kişi B', rol: 'Analist' }, { ad: 'Kişi C', rol: 'Formülasyon sorumlusu' }] })
    const o = onizlemeHazirla(yeni, {}, mevcut)
    expect(o.proje.genel.projeSorumlulari).toEqual([{ ad: 'Kişi A', rol: 'Analist' }, { ad: 'Kişi C', rol: 'Formülasyon sorumlusu' }])
    expect(o.sorular[0]!.secenekler).toEqual(['Programdaki: Kişi A', 'Dosyadaki: Kişi B'])
  })
})
