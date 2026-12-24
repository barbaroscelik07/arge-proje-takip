import type { HamDeger } from './sayfa.js'
import type { HamBolum } from './timeline.js'
import type { AktarimGenel, AktarimMenseiKarti, AktarimNotu, AktarimPatent, AktarimKaynak, AktarimUyarisi, AktarimDmfCep } from './model.js'
import { metinOku, tarihOku, bolumBul, tabloBasligi, tabloVeriSatirlari, hucre } from './yardimci.js'

// Doz: metnin başındaki "sayı + birim" (ör. "10 mg"); kalanı farmasötik form. Rakam yoksa tüm metin formdur.
// Bu ayrım TASARIM "Excel alanlarının yeri"nde ayrıntısız yazılı; yorum PR'da belirtilir.
const DOZ = /^(\d+(?:[.,]\d+)?\s*(?:mg|g|mcg|µg|ug|ml|mL|%|IU|UI)\b)\s*(.*)$/i
export function dozVeForm(metin: string): { doz: string | null; form: string | null } {
  const eslesme = DOZ.exec(metin.trim())
  if (eslesme) return { doz: eslesme[1]!.trim(), form: eslesme[2]?.trim() || null }
  if (/\d/.test(metin)) return { doz: metin.trim(), form: null }
  return { doz: null, form: metin.trim() || null }
}

export interface GenelSonucu {
  genel: Omit<AktarimGenel, 'projeSorumlulari'>
  etkinMaddeApi: string | null
  sorumluHam: string | null  // Proje Sorumlusu hücresi (ayrıştırma F3-09'da)
}

// Genel Proje Bilgileri: etiket (A) → değer (B). Hedef Bitiş Tarihi dosyada hesaplanmış bir değerdir; aktarılmaz.
export function genelBilgiOku(bolum: HamBolum | undefined): GenelSonucu {
  const sonuc: GenelSonucu = {
    genel: { urunAdi: null, projeKodu: null, doz: null, farmasotikForm: null, baslangicTarihi: null },
    etkinMaddeApi: null,
    sorumluHam: null
  }
  if (!bolum) return sonuc
  for (const satir of bolum.satirlar) {
    const etiket = metinOku(satir[0] ?? null)
    const deger = satir[1] ?? null
    if (etiket === null) continue
    switch (etiket) {
      case 'Ürün Adı': sonuc.genel.urunAdi = metinOku(deger); break
      case 'Proje Kodu': sonuc.genel.projeKodu = metinOku(deger); break
      case 'Etkin Madde': sonuc.etkinMaddeApi = metinOku(deger); break
      case 'Proje Sorumlusu': sonuc.sorumluHam = metinOku(deger); break
      case 'Proje Başlangıç Tarihi': sonuc.genel.baslangicTarihi = tarihOku(deger); break
      case 'Doz / Farmasötik Form': {
        const m = metinOku(deger)
        if (m !== null) {
          const { doz, form } = dozVeForm(m)
          sonuc.genel.doz = doz
          sonuc.genel.farmasotikForm = form
        }
        break
      }
      default: break
    }
  }
  return sonuc
}

const PATENT_BASLIKLARI = ['Talep Edildiği Tarih', 'Cevaplanma Tarihi', 'İncelenme Durumu']
const LISTEDEKI_INCELEME = ['İncelendi', 'Cevap bekleniyor']

// Patent tabloları (Hammadde ve Bitmiş ürün). Tür, bölüm başlığından gelir.
export function patentOku(bolumler: HamBolum[]): AktarimPatent[] {
  const sonuc: AktarimPatent[] = []
  for (const bolum of bolumler) {
    if (!bolum.baslik.includes('PATENT BİLGİLERİ')) continue
    const tur = bolum.baslik.startsWith('BİTMİŞ') ? 'Bitmiş ürün' : 'Hammadde'
    const baslik = tabloBasligi(bolum, PATENT_BASLIKLARI)
    if (!baslik) continue
    for (const satir of tabloVeriSatirlari(bolum, baslik)) {
      const ad = metinOku(satir[0] ?? null)
      const talep = tarihOku(hucre(satir, baslik, 'Talep Edildiği Tarih'))
      const cevap = tarihOku(hucre(satir, baslik, 'Cevaplanma Tarihi'))
      const durum = metinOku(hucre(satir, baslik, 'İncelenme Durumu'))
      if (ad === null && talep === null && cevap === null && durum === null) continue
      sonuc.push({
        tur,
        ad,
        talepTarihi: talep,
        cevapTarihi: cevap,
        incelemeDurumu: durum,
        incelemeListede: durum !== null && LISTEDEKI_INCELEME.includes(durum)
      })
    }
  }
  return sonuc
}

const KAYNAK_BASLIKLARI = ['Ürün Adı', 'Menşei', 'API Kaynak', 'Durum / Açıklama']

// Hammadde kaynak araştırması: API Kaynak → API üreticisi, Ürün Adı → İlgili ürün (TASARIM "Excel alanlarının yeri").
export function kaynakOku(bolumler: HamBolum[]): AktarimKaynak[] {
  const bolum = bolumBul(bolumler, 'HAMMADDE KAYNAK ARAŞTIRMASI')
  if (!bolum) return []
  const baslik = tabloBasligi(bolum, KAYNAK_BASLIKLARI)
  if (!baslik) return []
  const sonuc: AktarimKaynak[] = []
  for (const satir of tabloVeriSatirlari(bolum, baslik)) {
    const kayit: AktarimKaynak = {
      apiUreticisi: metinOku(hucre(satir, baslik, 'API Kaynak')),
      mensei: metinOku(hucre(satir, baslik, 'Menşei')),
      ilgiliUrun: metinOku(hucre(satir, baslik, 'Ürün Adı')),
      kaynak: null,
      durum: metinOku(hucre(satir, baslik, 'Durum / Açıklama'))
    }
    if (kayit.apiUreticisi || kayit.mensei || kayit.ilgiliUrun || kayit.durum) sonuc.push(kayit)
  }
  return sonuc
}

const DMF_BASLIKLARI = ['Kaynağı', 'Versiyon No', 'Geliş Tarihi', 'Durum / Açıklama']
const BILINEN_DMF_SUTUNLARI = new Set(DMF_BASLIKLARI)

export interface DmfCepSonucu {
  kartlar: AktarimMenseiKarti[]
  notlar: AktarimNotu[]
  uyarilar: AktarimUyarisi[]
}

// DMF tablosu: Kaynağı = üretici; her üretici için bir menşei kartı. Versiyon No → DMF;
// "U.Y" → DMF yok; açıklamada "CEP" ile başlayan metin → CEP (metnin tamamı); kalanlar notlara.
export function dmfCepOku(bolumler: HamBolum[], kaynakAdi = 'Ürün Bilgisi · DMF BİLGİLERİ'): DmfCepSonucu {
  const sonuc: DmfCepSonucu = { kartlar: [], notlar: [], uyarilar: [] }
  const bolum = bolumBul(bolumler, 'DMF BİLGİLERİ')
  if (!bolum) return sonuc
  const baslik = tabloBasligi(bolum, DMF_BASLIKLARI)
  if (!baslik) return sonuc

  // Bilinmeyen sütunlar (başlıksız ya da başlığı model alanına karşılık gelmeyen): değerleri notlara gider.
  // A sütunu satır türüdür (DMF), atlanır.
  const basliklarSatiri = bolum.satirlar[baslik.satir] ?? []
  const veriSatirlari = tabloVeriSatirlari(bolum, baslik)
  const sutunSayisi = Math.max(basliklarSatiri.length, ...veriSatirlari.map((s) => s.length))
  const bilinmeyenSutunlar: Array<{ idx: number; baslik: string }> = []
  for (let idx = 1; idx < sutunSayisi; idx++) {
    const h = basliklarSatiri[idx]
    const hs = typeof h === 'string' ? h.trim() : ''
    if (hs !== '' && BILINEN_DMF_SUTUNLARI.has(hs)) continue
    bilinmeyenSutunlar.push({ idx, baslik: hs !== '' ? hs : `Başlıksız sütun (${idx + 1}.)` })
  }

  const gorulen = new Map<string, AktarimMenseiKarti>()
  for (const satir of veriSatirlari) {
    const uretici = metinOku(hucre(satir, baslik, 'Kaynağı'))
    const versiyon = metinOku(hucre(satir, baslik, 'Versiyon No'))
    const gelis = tarihOku(hucre(satir, baslik, 'Geliş Tarihi'))
    const aciklama = metinOku(hucre(satir, baslik, 'Durum / Açıklama'))
    if (uretici === null && versiyon === null && gelis === null && aciklama === null) continue

    let dmf: AktarimDmfCep | null = null
    if (versiyon !== null) {
      dmf = versiyon.toLocaleUpperCase('tr-TR').replace(/\.$/, '') === 'U.Y'
        ? { var: false, belgeNo: null }
        : { var: true, belgeNo: versiyon }
    }
    let cep: AktarimDmfCep | null = null
    const notlar: AktarimNotu[] = []
    if (aciklama !== null) {
      if (/^CEP/i.test(aciklama)) cep = { var: true, belgeNo: aciklama }
      else notlar.push({ baslik: 'DMF açıklaması', metin: aciklama, kaynak: kaynakAdi })
    }
    for (const b of bilinmeyenSutunlar) {
      const d = metinOku(satir[b.idx] ?? null)
      if (d !== null) notlar.push({ baslik: b.baslik, metin: d, kaynak: kaynakAdi })
    }

    const anahtar = uretici ?? ''
    const mevcut = anahtar !== '' ? gorulen.get(anahtar) : undefined
    if (mevcut) {
      // Aynı üreticinin ikinci satırı: ilk kartta kalır, bu satırın bilgileri notlara ve uyarıya gider.
      sonuc.uyarilar.push({ kod: 'dmf-ayni-uretici', metin: 'Aynı üreticinin ikinci DMF satırı; bilgiler notlara yazıldı', kaynak: kaynakAdi })
      mevcut.notlar.push(...notlar.map((n) => `${n.baslik}: ${n.metin}`))
      continue
    }
    const kart: AktarimMenseiKarti = {
      uretici,
      dmf,
      cep,
      gelisTarihi: gelis,
      notlar: notlar.map((n) => `${n.baslik}: ${n.metin}`),
      lotlar: []
    }
    if (uretici !== null) gorulen.set(anahtar, kart)
    sonuc.kartlar.push(kart)
  }
  return sonuc
}
