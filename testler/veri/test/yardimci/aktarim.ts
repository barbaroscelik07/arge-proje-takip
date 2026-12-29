import type { AktarimGorev, AktarimLot, AktarimMenseiKarti, AktarimNotu, AktarimProjesi, AktarimSiparis } from '../../../../ortak/raporlar/src/aktarim/model'
import { bosAktarimProjesi } from '../../../../ortak/raporlar/src/aktarim/model'

// Uydurma aktarım modelleri (yalnızca test). Bütün adlar uydurmadır.
export const siparis = (x: Partial<AktarimSiparis>): AktarimSiparis => ({ kategori: null, ad: 'Malzeme', miktar: null, siparisTarihi: null, gelisTarihi: null, skt: null, durum: null, aciklama: null, ...x })
export const lot = (x: Partial<AktarimLot>): AktarimLot => ({ uretici: null, lot: null, miktar: null, gelisTarihi: null, skt: null, d10: null, d50: null, d90: null, kaliteDegerlendirmesi: null, ...x })
export const kart = (x: Partial<AktarimMenseiKarti>): AktarimMenseiKarti => ({ uretici: 'Üretici A', dmf: null, cep: null, gelisTarihi: null, lotlar: [], ...x })
export const gorev = (x: Partial<AktarimGorev>): AktarimGorev => ({
  no: null, ad: 'Görev', grup: null, sorumlular: [], planlananBaslangic: null, planlananSure: null, planlananBitis: null, gerceklesenBaslangic: null, gerceklesenBitis: null, durum: 'Başlamadı', yuzde: null, aciklama: null, ...x
})
export function aktarim(duzenle: (p: AktarimProjesi) => void = () => undefined): AktarimProjesi {
  const p = bosAktarimProjesi('Uydurma dosya')
  p.genel.urunAdi = 'Uydurma Ürün'
  duzenle(p)
  return p
}

// Her alanı dolu proje.
export const doluAktarim = (): AktarimProjesi =>
  aktarim((p) => {
    p.genel = {
      urunAdi: 'Uydurma Ürün', projeKodu: 'KOD-1', doz: '10 mg', farmasotikForm: 'film kaplı tablet', baslangicTarihi: '2026-01-05', hedefBitisTarihi: '2027-06-30',
      projeSorumlulari: [{ ad: 'Kişi F', rol: 'Formülasyon sorumlusu' }, { ad: 'Kişi A', rol: 'Analitik sorumlusu' }, { ad: 'Kişi B', rol: 'Analist' }, { ad: 'Kişi C', rol: 'Analist' }]
    }
    p.etkinMadde = { api: 'Etken X', formu: 'hidroklorür', bcs: 'Sınıf II', hedefPsd: { d10: '≤ 5', d50: null, d90: '≤ 50' } }
    p.formulasyon = { uretimYontemi: 'Yaş granülasyon', uretimFormati: '30 tablet', projeDurumu: 'Deneme üretimi sürüyor.' }
    p.patentler = [
      { tur: 'Hammadde', ad: 'EP-1', talepTarihi: '2026-01-10', cevapTarihi: '2026-01-20', incelemeDurumu: 'İncelendi', incelemeListede: true },
      { tur: 'Bitmiş ürün', ad: null, talepTarihi: '2026-02-10', cevapTarihi: null, incelemeDurumu: 'başka bir yazı', incelemeListede: false }
    ]
    p.kaynaklar = [{ apiUreticisi: 'Üretici K', mensei: 'Ülke 1', ilgiliUrun: 'İlgili ürün 1', kaynak: null, durum: 'yanıt bekleniyor' }, { apiUreticisi: null, mensei: 'Ülke 2, Ülke 3', ilgiliUrun: null, kaynak: 'GRLS', durum: null }]
    p.menseiKartlari = [
      kart({ uretici: 'Üretici A', dmf: { var: true, belgeNo: 'DMF v3' }, cep: { var: true, belgeNo: 'CEP 2020-1' }, gelisTarihi: '2026-03-01', lotlar: [lot({ uretici: 'Üretici A', lot: 'L-1', miktar: { deger: 2.5, birim: 'kg' }, gelisTarihi: '2026-03-05', skt: '2028-03', d10: 1.1, d50: 5.2, d90: 20.3, kaliteDegerlendirmesi: 'uygun' }), lot({ uretici: 'Üretici A', lot: 'L-2', miktar: { deger: 3, birim: null }, skt: '2029-01' })] }),
      kart({ uretici: 'Üretici B', dmf: { var: false, belgeNo: null } }),
      kart({ uretici: 'Üretici C' })
    ]
    p.siparisler = [
      siparis({ kategori: 'Kolon', ad: 'C18 kolon', miktar: { deger: 1, birim: 'adet' }, siparisTarihi: '2026-02-01', gelisTarihi: '2026-02-20', durum: 'Temin edildi', aciklama: 'kolon açıklaması' }),
      siparis({ ad: 'Madde M', miktar: { deger: 500, birim: 'g' }, siparisTarihi: '2026-02-02', durum: 'Sipariş edildi' }),
      siparis({ ad: 'Madde N' }),
      siparis({ ad: 'Madde N' })
    ]
    p.referansUrunler = [siparis({ kategori: 'Referans ürün', ad: 'Referans R', siparisTarihi: '2026-01-15', gelisTarihi: '2026-01-25', skt: '2027-12', durum: 'Temin edildi', aciklama: 'iki kutu' }), siparis({ kategori: 'Referans ürün', ad: 'Referans S', aciklama: 'aranıyor' })]
    p.gorevler = [
      gorev({ no: 1, ad: 'Etkin madde patent incelemesi', grup: 1, sorumlular: [{ ad: 'Kişi F', rol: 'Formülasyon sorumlusu' }, { ad: 'Kişi B', rol: 'Analist' }], planlananBaslangic: '2026-01-05', planlananSure: 10, planlananBitis: '2026-01-14', gerceklesenBaslangic: '2026-01-06', gerceklesenBitis: '2026-01-16', durum: 'Tamamlandı', yuzde: 100, aciklama: 'görev açıklaması' }),
      gorev({ no: 2, ad: 'DMF incelemesi ve Etkin madde siparişi', grup: 2, planlananBaslangic: '2026-01-15', planlananSure: 5, planlananBitis: '2026-01-25', gerceklesenBaslangic: '2026-01-17', durum: 'Devam ediyor', yuzde: 40, aciklama: 'Yüzde: %40' }),
      gorev({ no: 3, ad: 'Kolon-reaktif-standart-impürite siparişi', grup: 2, planlananSure: 2.5 }),
      gorev({ ad: 'Şablonda olmayan iş', grup: 2, durum: 'Devam ediyor', gerceklesenBaslangic: '2026-04-01' })
    ]
    const yerli = (yer: NonNullable<AktarimNotu['yer']>): AktarimNotu => ({ baslik: 'Yeri olan not', metin: yer.yazi, kaynak: 'Uydurma', yer }) // F4-43
    p.notlar = [
      { baslik: 'Raf Ömrü', metin: '24 ay', kaynak: 'Uydurma' },
      { baslik: 'Etken Sipariş Durumu', metin: 'iki satırlı\nbir metin', kaynak: 'Uydurma' },
      yerli({ tur: 'kutu', kutu: 'patent', yazi: 'Uydurma patent bitti' }),
      yerli({ tur: 'etkinMadde', alan: 'aciklama', etkinMadde: null, yazi: 'Hedef PSD: uydurma kaynak' }),
      yerli({ tur: 'degerlendirme', uretici: 'Üretici B', yazi: 'Teklif Num Geldi' })
    ]
  })
