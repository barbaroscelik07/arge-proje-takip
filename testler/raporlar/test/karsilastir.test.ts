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
    expect(o.sorular.map((s) => [s.kod, s.cevap.secenek])).toEqual([['programda-farkli:genel:doz', 'program']])
    expect(o.sorular[0]!.secenekler.map((x) => [x.ad, x.aciklama])).toEqual([['20 mg', 'Programdaki'], ['10 mg', 'Dosyadaki']])
    expect(o.proje.notlar.map((n) => n.metin)).toEqual(['Dosyadaki: 10 mg'])
    const secilen = onizlemeHazirla(yeni, { 'programda-farkli:genel:doz': { secenek: 'dosya' } }, mevcut).proje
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
    const hepsi = onizlemeHazirla(yeni, Object.fromEntries(o.sorular.map((s) => [s.kod, { secenek: 'dosya' }])), mevcut).proje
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
    expect(onizlemeHazirla(yeni, { [s.kod]: { secenek: 'dosya' } }, mevcut).proje.gorevler[0]).toMatchObject({ durum: 'Tamamlandı', gerceklesenBitis: '2026-03-03' })
  })

  it('sorumlular role göre karşılaştırılır: boş rol dolar, dolu rol sorulur', () => {
    const mevcut = proje((p) => { p.genel.projeSorumlulari = [{ ad: 'Kişi A', rol: 'Analist' }] })
    const yeni = proje((p) => { p.genel.projeSorumlulari = [{ ad: 'Kişi B', rol: 'Analist' }, { ad: 'Kişi C', rol: 'Formülasyon sorumlusu' }] })
    const o = onizlemeHazirla(yeni, {}, mevcut)
    expect(o.proje.genel.projeSorumlulari).toEqual([{ ad: 'Kişi A', rol: 'Analist' }, { ad: 'Kişi C', rol: 'Formülasyon sorumlusu' }])
    expect(o.sorular[0]!.secenekler.map((x) => x.ad)).toEqual(['Kişi A', 'Kişi B'])
  })

  it('görev durumu sorusunda gerçekleşen bitiş görünür ve seçilmeyen tarafın tarihi notlara yazılır (iki yönde)', () => {
    const bitmis = gorev({ durum: 'Tamamlandı', gerceklesenBitis: '2026-03-03' }), suren = gorev({ durum: 'Devam ediyor' })
    const ekle = (m: AktarimGorev, y: AktarimGorev, secenek: string) => {
      const mevcut = proje((p) => { p.gorevler = [m] }), yeni = proje((p) => { p.gorevler = [y] })
      const kod = onizlemeHazirla(yeni, {}, mevcut).sorular[0]!.kod
      return onizlemeHazirla(yeni, { [kod]: { secenek } }, mevcut)
    }
    const a = ekle(suren, bitmis, 'program')
    expect(a.sorular[0]!.secenekler[1]).toMatchObject({ ad: 'Tamamlandı', aciklama: 'Dosyadaki · Gerçekleşen bitiş 03.03.2026' })
    expect(a.proje.notlar.map((n) => n.metin)).toEqual(['Dosyadaki: Tamamlandı · Gerçekleşen bitiş 03.03.2026'])
    const b = ekle(bitmis, suren, 'dosya')
    expect(b.proje.gorevler[0]).toMatchObject({ durum: 'Devam ediyor', gerceklesenBitis: null })
    expect(b.proje.notlar.map((n) => n.metin)).toEqual(['Programdaki: Tamamlandı · Gerçekleşen bitiş 03.03.2026'])
  })

  it('kullanıcının adını değiştirdiği görev numarasından bulunur, ikinci kez eklenmez; ad eşleşmesi önceliklidir', () => {
    const mevcut = proje((p) => { p.gorevler = [gorev({ no: 5, ad: 'Yeniden adlandırılmış', grup: 2 }), gorev({ no: 6, ad: 'G6' })] })
    const yeni = proje((p) => { p.gorevler = [gorev({ no: 5, ad: 'G5', durum: 'Tamamlandı', gerceklesenBitis: '2026-03-03' }), gorev({ no: 6, ad: 'G6' }), gorev({ no: null, ad: 'Ek iş' })] })
    const o = onizlemeHazirla(yeni, {}, mevcut)
    expect(o.proje.gorevler.map((g) => [g.no, g.ad, g.durum])).toEqual([[5, 'Yeniden adlandırılmış', 'Tamamlandı'], [6, 'G6', 'Başlamadı'], [null, 'Ek iş', 'Başlamadı']])
    expect(o.proje.notlar.map((n) => [n.baslik, n.metin])).toEqual([['Görev 5 · Yeniden adlandırılmış · Dosyadaki adı', 'G5']])
  })

  it('hiç değiştirilmemiş görev sorusuz dolar; açıklaması ya da tarihi dolu görevde durum sorulur (MIM-105)', () => {
    const y = proje((p) => { p.gorevler = [gorev({ durum: 'Tamamlandı', gerceklesenBaslangic: '2026-02-02', gerceklesenBitis: '2026-03-03', aciklama: 'Not' })] })
    const ekle = (x: Partial<AktarimGorev>) => onizlemeHazirla(y, {}, proje((p) => { p.gorevler = [gorev(x)] }))
    expect(ekle({}).sorular).toEqual([])
    expect(ekle({}).proje.gorevler[0]).toMatchObject({ durum: 'Tamamlandı', gerceklesenBaslangic: '2026-02-02', gerceklesenBitis: '2026-03-03', aciklama: 'Not' })
    for (const x of [{ aciklama: 'Kullanıcının notu' }, { gerceklesenBaslangic: '2026-01-01' }]) {
      const o = ekle(x)
      expect(o.sorular.map((s) => s.kod.split(':').at(-1))).toContain('durum')
      expect(o.proje.gorevler[0]).toMatchObject({ durum: 'Başlamadı', gerceklesenBitis: null, ...x })
    }
  })

  it('ürün adı programda farklıysa sorulur, programdaki seçilidir; yalnızca yazılış farkı sorulmaz', () => {
    const ekle = (m: string, y: string) => onizlemeHazirla(proje((p) => { p.genel.urunAdi = y }), {}, proje((p) => { p.genel.urunAdi = m }))
    const o = ekle('Uydurma Alfa', 'Uydurma Alfa 10 mg')
    expect(o.sorular.map((s) => [s.baslik, s.onerilen])).toEqual([['Genel proje bilgileri · Ürün adı', 'program']])
    expect(o.proje.genel.urunAdi).toBe('Uydurma Alfa')
    expect(o.proje.notlar.map((n) => n.metin)).toEqual(['Dosyadaki: Uydurma Alfa 10 mg'])
    expect(ekle('Uydurma Alfa', 'UYDURMA  ALFA').sorular).toEqual([])
  })

  it('hiç başlamamış görevde de dolu sorumlu, süre ve planlanan tarihler sorusuz değişmez; boş olanlar dolar (F3-13a)', () => {
    const plan = (kisi: string, rol: 'Analist' | 'Formülasyon sorumlusu', gun: string, sure: number): Partial<AktarimGorev> =>
      ({ sorumlular: [{ ad: kisi, rol }], planlananBaslangic: `2026-01-${gun}`, planlananSure: sure, planlananBitis: `2026-02-${gun}` })
    // Kişilerin rolü farklı: programda görevin tek sorumlu alanı olduğu için yine sorulur, ikinci kişi eklenmez.
    const programdaki = plan('Kişi A', 'Formülasyon sorumlusu', '01', 5), dosyadaki = plan('Kişi B', 'Analist', '09', 7)
    const yeni = proje((p) => { p.gorevler = [gorev({ ...dosyadaki, durum: 'Devam ediyor', gerceklesenBaslangic: '2026-01-10', aciklama: 'Not' })] })
    const ekle = (m: Partial<AktarimGorev>, sec?: string) => {
      const mevcut = proje((p) => { p.gorevler = [gorev(m)] })
      const kodlar = onizlemeHazirla(yeni, {}, mevcut).sorular.map((s) => s.kod)
      return onizlemeHazirla(yeni, sec ? Object.fromEntries(kodlar.map((k) => [k, { secenek: sec }])) : {}, mevcut)
    }
    const o = ekle(programdaki)
    expect(o.sorular.map((s) => [s.baslik, s.onerilen, ...s.secenekler.map((x) => x.ad)])).toEqual([
      ['Görev 1 · G1 · Sorumlu', 'program', 'Kişi A', 'Kişi B'],
      ['Görev 1 · G1 · Planlanan başlangıç', 'program', '01.01.2026', '09.01.2026'],
      ['Görev 1 · G1 · Planlanan süre', 'program', '5', '7'],
      ['Görev 1 · G1 · Planlanan bitiş', 'program', '01.02.2026', '09.02.2026']
    ])
    expect(o.proje.gorevler[0]).toMatchObject({ ...programdaki, durum: 'Devam ediyor', gerceklesenBaslangic: '2026-01-10', aciklama: 'Not' })
    expect(o.proje.notlar).toHaveLength(4) // dosyadaki değerler kaybolmaz
    expect(ekle(programdaki, 'dosya').proje.gorevler[0]).toMatchObject(dosyadaki)
    expect(ekle({}).sorular).toEqual([])
    expect(ekle({}).proje.gorevler[0]).toMatchObject(dosyadaki)
  })
})
