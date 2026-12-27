import type { HamDeger } from './sayfa.js'
import type { HamBolum } from './timeline.js'
import type { AktarimLot, AktarimSiparis, AktarimSorusu, AktarimUyarisi } from './model.js'
import { isimAnahtari } from '../../../veri/src/index.js'
import { bosMu } from './bos.js'
import { OkumaIzi } from './iz.js'
import { metinOku, tarihOku, sktOku, miktarOku, bolumBul, tabloBasligi, tabloVeriSatirlari, degerYazisi } from './yardimci.js'

// Tedarik kategorisi addan önerilir (TASARIM "Excel alanlarının yeri"). Anlaşılmazsa null.
export function kategoriOner(ad: string): string | null {
  const a = adAnahtari(ad)
  if (/impurite|impurity/.test(a)) return 'İmpürite'
  if (/\b(ws|crs|rs)\b|standart/.test(a)) return 'Referans standart'
  if (/c18|kolon|column|mm.*[µμ]m/.test(a)) return 'Kolon'
  return null
}

// Geliş Tarihi hücresi (BT-070): yalnızca "+" ya da "GELDİ" → malzeme gelmiş, tarihi yazmıyor; "gg.aa.yyyy (…)" → tarih ve
// parantezli yazı; tek başına ayraç ya da kesme işareti içindeki tarih tarihtir. Başka yazı ("… bekleniyor", "… iptal")
// yorumlanmaz, olduğu gibi siparişin açıklamasına gider. 0 boştur.
export interface GelisBilgisi { tarih: string | null; geldi: boolean; yazi: string | null }
const PARANTEZLI_TARIH = /^(\d{1,2}[.,/-]\d{1,2}[.,/-]\d{4})\s*((?:\([^()]*\)\s*)+)$/
export function gelisOku(v: HamDeger): GelisBilgisi | null {
  const tarih = tarihOku(v)
  if (tarih !== null) return { tarih, geldi: true, yazi: null }
  const metin = v instanceof Date ? null : metinOku(v)
  if (metin === null) return null
  if (Number(metin) === 0) return { tarih: null, geldi: false, yazi: null }
  if (/^(\+|geldi)$/.test(adAnahtari(metin))) return { tarih: null, geldi: true, yazi: null }
  const yalin = tarihOku(metin.replace(/^['’(\s]+|['’)\s]+$/g, ''))
  if (yalin !== null) return { tarih: yalin, geldi: true, yazi: null }
  const m = PARANTEZLI_TARIH.exec(metin)
  const bastaki = m && tarihOku(m[1]!)
  return bastaki === null ? { tarih: null, geldi: false, yazi: metin } : { tarih: bastaki, geldi: true, yazi: m![2]!.trim() }
}

// Sipariş durumu: geliş tarihi varsa Temin edildi; yalnızca sipariş tarihi varsa Sipariş edildi; ikisi de yoksa boş.
export function siparisDurumu(siparisTarihi: string | null, gelisTarihi: string | null, geldi = false): AktarimSiparis['durum'] {
  if (gelisTarihi !== null || geldi) return 'Temin edildi'
  if (siparisTarihi !== null) return 'Sipariş edildi'
  return null
}

// Ad anahtarı: büyük/küçük harf, Türkçe harf ("INCI" = "İnci") ve boşluk farkı sayılmaz. Kural ortak/veri'dekiyle aynıdır.
export function adAnahtari(ad: string): string {
  return isimAnahtari(ad)
}

// "Batch: …" ya da "SKT.: …" hücresi; değer aynı hücrede ya da sağındaki hücrede olabilir.
const LOT_ETIKETI = /^(Batch|SKT)\s*\.?\s*:\s*(.*)$/i
const lotEtiketi = (v: HamDeger | undefined) => (typeof v === 'string' ? LOT_ETIKETI.exec(v.trim()) : null)
const batchSatiri = (satir: HamDeger[]) => satir.some((v) => lotEtiketi(v) !== null)

function etiketliDeger<T>(satir: HamDeger[], etiket: 'batch' | 'skt', oku: (v: HamDeger) => T | null, iz: OkumaIzi): T | null {
  const idx = satir.findIndex((v) => lotEtiketi(v)?.[1]!.toLowerCase() === etiket)
  if (idx < 0) return null
  const icindeki = lotEtiketi(satir[idx])![2]!
  if (icindeki !== '') {
    const deger = oku(icindeki)
    if (deger !== null) iz.okundu(satir, idx)
    return deger
  }
  iz.okundu(satir, idx)
  return lotEtiketi(satir[idx + 1]) ? null : iz.al(satir, idx + 1, oku)
}

// Malzeme listesindeki ara başlıklar (BT-066): satırda yalnızca bu ad varsa sipariş açılmaz; bir sonraki başlığa kadar
// altındaki siparişlerin açıklamasına eklenir. Yanındaki parantez ("Miktar Tayini (…)") başlığı değiştirmez.
const ARA_BASLIKLAR = new Set(
  ['Numune', 'İlgili Bileşikler', 'Miktar Tayini', 'Dissolüsyon', 'Kalıntı Çözücü Tayini', 'Tanıma', 'Yardımcı Madde ve Diğer Formülasyon Siparişleri'].map(adAnahtari)
)

const araBaslikMi = (ad: string | null) => ad !== null && ARA_BASLIKLAR.has(adAnahtari(ad.replace(/\s*\([^()]*\)\s*$/, '')))

// Listeden okunan sipariş; geliş hücresindeki yazı ve ara başlık kopyalar birleştirilirken açıklamaya eklenir.
export type ListeKalemi = AktarimSiparis & { araBaslik?: string; gelisYazisi?: string }

export interface MalzemeSonucu {
  // Her kopya için ayrı liste; birleştirme ayrı yapılır.
  listeler: ListeKalemi[][]
  // Her listenin tablosunda miktar ya da tarih sütunu varsa true (kopya seçimi için).
  miktarTarihSutunlu: boolean[]
  // Batch / SKT satırları. Batch ve SKT'si boş satırın yalnızca üreticisi alınır (ureticiler).
  lotlar: AktarimLot[]
  ureticiler: string[]
  uyarilar: AktarimUyarisi[]
}

const MALZEME_BASLIKLARI = ['Malzeme / Madde Adı', 'Miktar', 'Sipariş Tarihi', 'Geliş Tarihi', 'Durum / Açıklama']

// Malzeme listeleri: başlığı "SİPARİŞLERİ" ile biten bölümler (kopyalar). Batch / SKT satırı etkin madde lotudur.
// Üretici adı lot satırında yazmıyorsa hemen üstündeki, yalnızca ad içeren satır üretici başlığıdır. Lot satırı kendi
// üreticisini taşıyorsa üstündeki satır malzemedir.
export function malzemeOku(bolumler: HamBolum[], kaynakAdi = 'Ürün Bilgisi · Siparişler', iz = new OkumaIzi()): MalzemeSonucu {
  const sonuc: MalzemeSonucu = { listeler: [], miktarTarihSutunlu: [], lotlar: [], ureticiler: [], uyarilar: [] }
  const ureticiEkle = (u: string) => {
    if (!sonuc.ureticiler.some((x) => adAnahtari(x) === adAnahtari(u))) sonuc.ureticiler.push(u)
  }

  for (const bolum of bolumler) {
    if (!bolum.baslik.endsWith('SİPARİŞLERİ')) continue
    const baslik = tabloBasligi(bolum, MALZEME_BASLIKLARI)
    if (!baslik) continue
    const sutun = (ad: string) => baslik.sutunlar.get(ad)
    const satirlar = tabloVeriSatirlari(bolum, baslik)
    const adSutunu = sutun('Malzeme / Madde Adı') ?? 0
    const lotSutunu = (satir: HamDeger[]) => metinOku(satir[adSutunu] ?? null)
    let uretici: string | null = null
    let araBaslik: string | null = null
    const liste: ListeKalemi[] = []

    satirlar.forEach((satir, i) => {
      if (batchSatiri(satir)) {
        uretici = iz.al(satir, adSutunu, metinOku) ?? uretici
        const lot = etiketliDeger(satir, 'batch', metinOku, iz)
        const skt = etiketliDeger(satir, 'skt', sktOku, iz)
        if (uretici !== null) ureticiEkle(uretici)
        if (lot !== null || skt !== null) {
          const miktar = iz.al(satir, sutun('Miktar'), miktarOku)
          if (miktar !== null && miktar.birim === null) sonuc.uyarilar.push({ kod: 'lot-birim-yok', metin: `${lot ?? uretici}: miktarda birim yazmıyor.`, kaynak: kaynakAdi })
          const yeni: AktarimLot = { uretici, lot, miktar, gelisTarihi: iz.al(satir, sutun('Geliş Tarihi'), tarihOku), skt, d10: null, d50: null, d90: null, kaliteDegerlendirmesi: null }
          if (!sonuc.lotlar.some((l) => JSON.stringify(l) === JSON.stringify(yeni))) sonuc.lotlar.push(yeni)
        }
        return
      }
      const alt = satirlar[i + 1]
      const yalnizcaAd = satir.every((v, c) => c === adSutunu || bosMu(v))
      if (yalnizcaAd && alt !== undefined && batchSatiri(alt) && lotSutunu(alt) === null) {
        uretici = iz.al(satir, adSutunu, metinOku)
        return
      }
      uretici = null
      if (yalnizcaAd && araBaslikMi(metinOku(satir[adSutunu] ?? null))) {
        araBaslik = iz.al(satir, adSutunu, metinOku)
        return
      }
      const ad = iz.al(satir, adSutunu, metinOku)
      if (ad === null) return // adsız satırın dolu hücreleri notlara gider
      const miktar = iz.al(satir, sutun('Miktar'), miktarOku)
      const siparisTarihi = iz.al(satir, sutun('Sipariş Tarihi'), tarihOku)
      const gelis = iz.al(satir, sutun('Geliş Tarihi'), gelisOku)
      const gelisTarihi = gelis?.tarih ?? null
      if (miktar !== null && miktar.birim === null) sonuc.uyarilar.push({ kod: 'malzeme-birim-yok', metin: `${ad}: miktarda birim yazmıyor.`, kaynak: kaynakAdi })
      liste.push({
        kategori: kategoriOner(ad),
        ad,
        miktar,
        siparisTarihi,
        gelisTarihi,
        skt: null,
        durum: siparisDurumu(siparisTarihi, gelisTarihi, gelis?.geldi),
        aciklama: iz.al(satir, sutun('Durum / Açıklama'), metinOku),
        ...(gelis?.yazi ? { gelisYazisi: gelis.yazi } : {}),
        ...(araBaslik === null ? {} : { araBaslik })
      })
    })
    if (liste.length > 0) {
      sonuc.listeler.push(liste)
      sonuc.miktarTarihSutunlu.push(['Miktar', 'Sipariş Tarihi', 'Geliş Tarihi'].some((ad) => baslik.sutunlar.has(ad)))
    }
  }
  return sonuc
}

const REFERANS_BASLIKLARI = ['Referans Ürün Adı', 'Son Kullanım Tarihi', 'Sipariş Tarihi', 'Geliş Tarihi', 'Açıklama']

// Referans ürün bölümü: Tedarik'te kategorisi "Referans ürün" olan satırlar.
export function referansUrunleriOku(bolumler: HamBolum[], iz = new OkumaIzi()): AktarimSiparis[] {
  const bolum = bolumBul(bolumler, 'REFERANS ÜRÜN BİLGİLERİ')
  const baslik = bolum && tabloBasligi(bolum, REFERANS_BASLIKLARI)
  if (!bolum || !baslik) return []
  const sonuc: AktarimSiparis[] = []
  for (const satir of tabloVeriSatirlari(bolum, baslik)) {
    const ad = iz.al(satir, baslik.sutunlar.get('Referans Ürün Adı'), metinOku)
    if (ad === null) continue
    const siparisTarihi = iz.al(satir, baslik.sutunlar.get('Sipariş Tarihi'), tarihOku)
    const gelis = iz.al(satir, baslik.sutunlar.get('Geliş Tarihi'), gelisOku)
    const aciklama = iz.al(satir, baslik.sutunlar.get('Açıklama'), metinOku)
    sonuc.push({
      ...referansUrun(ad),
      siparisTarihi,
      gelisTarihi: gelis?.tarih ?? null,
      skt: iz.al(satir, baslik.sutunlar.get('Son Kullanım Tarihi'), sktOku),
      durum: siparisDurumu(siparisTarihi, gelis?.tarih ?? null, gelis?.geldi),
      aciklama: [aciklama, gelis?.yazi].filter((x) => x).join(' · ') || null
    })
  }
  return sonuc
}

export const referansUrun = (ad: string): AktarimSiparis => ({ kategori: 'Referans ürün', ad, miktar: null, siparisTarihi: null, gelisTarihi: null, skt: null, durum: null, aciklama: null })

export interface BirlestirSonucu {
  siparisler: AktarimSiparis[]
  uyarilar: AktarimUyarisi[]
  sorular: AktarimSorusu[]
}

const LISTE_ALANLARI = [['miktar', 'Miktar'], ['siparisTarihi', 'Sipariş tarihi'], ['gelisTarihi', 'Geliş tarihi'], ['aciklama', 'Açıklama']] as const
const SIRALAR = ['Birinci', 'İkinci', 'Üçüncü', 'Dördüncü']

// Kopyaları ad ve sırayla eşler. Boş alanlar ötekinden dolar. Farklı dolu alanlar soru olur; miktar/tarih sütunu olan
// kopyanın değeri seçili gelir (TASARIM "Excel alanlarının yeri"). Aynı kopyada yinelenen ad silinmez, uyarılır.
export function kopyalariBirlestir(listeler: ListeKalemi[][], miktarTarihSutunlu: boolean[] = [], kaynakAdi = 'Ürün Bilgisi'): BirlestirSonucu {
  const sonuc: BirlestirSonucu = { siparisler: [], uyarilar: [], sorular: [] }
  const secili = Math.max(0, miktarTarihSutunlu.indexOf(true))
  const satirlar = new Map<string, Array<{ kopya: number; kalem: ListeKalemi }>>()

  listeler.forEach((liste, kopya) => {
    const sayac = new Map<string, number>()
    const yinelenen = new Set<string>()
    for (const kalem of liste) {
      const anahtar = adAnahtari(kalem.ad)
      const k = sayac.get(anahtar) ?? 0
      sayac.set(anahtar, k + 1)
      if (k > 0) yinelenen.add(kalem.ad)
      const kimlik = `${anahtar}#${k}`
      satirlar.set(kimlik, [...(satirlar.get(kimlik) ?? []), { kopya, kalem }])
    }
    for (const ad of yinelenen) {
      sonuc.uyarilar.push({ kod: 'malzeme-yinelenen-ad', metin: `${ad} aynı listede birden çok kez yazıyor; ayrı siparişler olarak aktarılacak.`, kaynak: kaynakAdi })
    }
  })

  for (const [kimlik, kopyalar] of satirlar) {
    const satir = sonuc.siparisler.length
    const { araBaslik: _, gelisYazisi: _g, ...kayit } = kopyalar[0]!.kalem
    // Geliş hücresindeki yazı ve ara başlıklar her halde açıklamada kalır: açıklama iki kopyada farklıysa seçeneklerin hepsine eklenir.
    const basliklar = [...kopyalar.flatMap(({ kalem }) => kalem.gelisYazisi ?? []), ...kopyalar.flatMap(({ kalem }) => kalem.araBaslik ?? [])].filter((b, i, d) => d.findIndex((x) => adAnahtari(x) === adAnahtari(b)) === i)
    const baslikli = (alan: string, v: unknown) => (alan === 'aciklama' && basliklar.length > 0 ? [v, ...basliklar].filter((x) => x !== null).join(' · ') : v)
    for (const [alan, alanAdi] of LISTE_ALANLARI) {
      // Farklı dolu değerler; seçili kopyanınki (doluysa) başa gelir ve önerilir.
      const degerler = kopyalar
        .filter(({ kalem }) => kalem[alan] !== null)
        .sort((a, b) => Number(b.kopya === secili) - Number(a.kopya === secili))
        .filter(({ kalem }, i, d) => d.findIndex((x) => degerYazisi(x.kalem[alan]) === degerYazisi(kalem[alan])) === i)
      kayit[alan] = (degerler[0]?.kalem[alan] ?? null) as never
      if (degerler.length < 2) continue
      const baslik = `Tedarik · ${kayit.ad} · ${alanAdi}`
      sonuc.sorular.push({
        kod: `malzeme-kopya-farki:${alan}:${kimlik}`,
        baslik,
        aciklama: "Timeline'daki iki malzeme listesinde farklı.",
        onerilen: `liste${degerler[0]!.kopya + 1}`,
        kaynak: kaynakAdi,
        secenekler: degerler.map(({ kopya, kalem }) => ({
          kimlik: `liste${kopya + 1}`,
          ad: degerYazisi(kalem[alan], alan),
          aciklama: `${SIRALAR[kopya] ?? `${kopya + 1}.`} liste${miktarTarihSutunlu[kopya] ? ' (miktar ve tarih sütunu olan)' : ''}`,
          degisiklikler: [{ yol: ['siparisler', satir, alan], deger: baslikli(alan, kalem[alan]) }],
          not: { baslik, metin: degerYazisi(kalem[alan], alan) }
        }))
      })
    }
    kayit.aciklama = baslikli('aciklama', kayit.aciklama) as string | null
    kayit.durum = siparisDurumu(kayit.siparisTarihi, kayit.gelisTarihi, kopyalar.some(({ kalem }) => kalem.durum === 'Temin edildi'))
    sonuc.siparisler.push(kayit)
  }
  return sonuc
}
