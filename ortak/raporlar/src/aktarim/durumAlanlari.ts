import type { HamDeger } from './sayfa.js'
import type { HamDurumProje } from './durum.js'
import type { AktarimEtkinMadde, AktarimFormulasyon, AktarimKaynak, AktarimLot, AktarimMiktar, AktarimNotu, AktarimNotYeri, AktarimUyarisi } from './model.js'
import { OkumaIzi } from './iz.js'
import { adAnahtari } from './malzeme.js'
import { metinOku, tarihOku, sktOku, sayiOku, miktarOku, takvimTarihi } from './yardimci.js'

// Etiketler (sol ve sağ sütun). Değer, etiketten sonraki ilk dolu ve etiket olmayan hücredir.
const ETIKETLER: readonly string[] = [
  'Etken Adı', 'Etken Formu (Tuz / Hidrat / Polimorf)', 'Referans Ürünler', 'Referans Ürünlerin Durumu',
  'Üretim Yöntemi', 'GRLS Menşeileri', 'BCS', 'Format Bilgileri', 'Etken Sipariş Durumu', 'PSD Hedefi', 'Patent Bilgileri'
]
const etiketMi = (v: HamDeger | undefined) => typeof v === 'string' && ETIKETLER.includes(v.trim())

export function etiketDegeri(p: HamDurumProje, etiket: string, iz = new OkumaIzi()): string | null {
  for (const satir of p.ustAlanlar) {
    const idx = satir.findIndex((v) => typeof v === 'string' && v.trim() === etiket)
    if (idx < 0) continue
    iz.okundu(satir, idx)
    for (let c = idx + 1; c < satir.length && !etiketMi(satir[c]); c++) {
      if (satir[c] !== null) return iz.al(satir, c, metinOku)
    }
  }
  return null
}

// PSD hedefi: "D10 ≤ 5 / D50 …" etiketli ya da yalnızca üç değer olarak yazılmış metin. Programda hedef serbest metindir
// ("≤ 5"). Metnin tamamı ayrışmıyorsa (açıklama, aralık, birden çok üretici) hiçbir değer yazılmaz: null, metin notlara
// gider (BT-066).
const PSD_DEGERI = '(?:[≤≥<>~]\\s*)?\\d+(?:[.,]\\d+)?'
export function psdHedefi(metin: string): AktarimEtkinMadde['hedefPsd'] {
  const etiketler = (metin.match(/D(?:10|50|90)(?!\d)/gi) ?? []).map((x) => x.toUpperCase())
  const etiketsiz = metin.replace(/D(10|50|90)(?!\d)/gi, ' ')
  const degerler = etiketsiz.match(new RegExp(PSD_DEGERI, 'g')) ?? []
  // Değer, etiket, birim ve ayraç dışında yazı varsa metin ayrışmamıştır.
  if (etiketsiz.replace(new RegExp(PSD_DEGERI, 'g'), '').replace(/mikron|[µμu]m|[\s:=,;/|()-]/gi, '') !== '') return null
  if (etiketler.length === 0) return degerler.length === 3 ? { d10: degerler[0]!, d50: degerler[1]!, d90: degerler[2]! } : null
  const deger = (etiket: string) => new RegExp(`${etiket}(?!\\d)\\s*[:=]?\\s*(${PSD_DEGERI})`, 'i').exec(metin)?.[1] ?? null
  // Her etiketin tek değeri olmalı ("D90 10-60" aralıktır, iki D90 iki üreticinindir).
  if (new Set(etiketler).size !== etiketler.length || degerler.length !== etiketler.length || etiketler.some((e) => deger(e) === null)) return null
  return { d10: deger('D10'), d50: deger('D50'), d90: deger('D90') }
}

export function etkinMaddeOku(p: HamDurumProje, iz = new OkumaIzi()): AktarimEtkinMadde {
  const psd = etiketDegeri(p, 'PSD Hedefi', iz)
  return {
    api: etiketDegeri(p, 'Etken Adı', iz),
    formu: etiketDegeri(p, 'Etken Formu (Tuz / Hidrat / Polimorf)', iz),
    bcs: etiketDegeri(p, 'BCS', iz),
    hedefPsd: psd === null ? null : psdHedefi(psd)
  }
}

// "Lot No / Geliş Bilgisi" hücresi: içindeki tarih Geliş tarihi, kalanı Lot olur. Geliş bilgisi ya da tarih yazdığı
// halde tarih ayrılamıyorsa (ör. "Mart 2026", 31.02.2026) metnin tamamı Lot'a yazılır ve uyarılır.
const TARIH_DESENI = /(?<!\d)(\d{1,2})[.,/-](\d{1,2})[.,/-](\d{4}|\d{2})(?!\d)/
const TARIH_IZI = /geliş|\b\d{1,2}[./]\d{4}\b|\b(ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık)\b/iu
export function lotVeGelisOku(v: HamDeger): { lot: string | null; gelisTarihi: string | null; ayrilamadi: boolean } {
  if (v instanceof Date) return { lot: null, gelisTarihi: tarihOku(v), ayrilamadi: false }
  const metin = metinOku(v)
  if (metin === null) return { lot: null, gelisTarihi: null, ayrilamadi: false }
  const m = TARIH_DESENI.exec(metin)
  const gelisTarihi = m && takvimTarihi(Number(m[3]!.length === 2 ? `20${m[3]}` : m[3]), Number(m[2]), Number(m[1]))
  if (!gelisTarihi) return { lot: metin, gelisTarihi: null, ayrilamadi: m !== null || TARIH_IZI.test(metin) }
  const lot = metin.replace(m[0], '').replace(/geliş( tarihi)?\s*:?/i, '').replace(/\(\s*\)/, '').replace(/^[\s\-/,;|:]+|[\s\-/,;|:]+$/g, '')
  return { lot: lot === '' ? null : lot, gelisTarihi, ayrilamadi: false }
}

export interface LotSonucu {
  lotlar: AktarimLot[]
  uyarilar: AktarimUyarisi[]
}

// Lot tablosu: A #, B Etken, C Üretici, D Lot No / Geliş Bilgisi, E Gelen Miktar, F D10, G D50, H D90, I SKT, J Not.
// Yalnızca sıra numarası olan boş satırlar atlanır. Etken adı API adından farklıysa notlara gider.
export function lotlariOku(p: HamDurumProje, iz = new OkumaIzi()): LotSonucu {
  const sonuc: LotSonucu = { lotlar: [], uyarilar: [] }
  const api = etiketDegeri(p, 'Etken Adı')
  for (const satir of p.lotlar) {
    iz.okundu(satir, 0)
    const etken = metinOku(satir[1] ?? null)
    if (etken !== null && api !== null && adAnahtari(etken) === adAnahtari(api)) iz.okundu(satir, 1)
    const uretici = iz.al(satir, 2, metinOku)
    const { lot, gelisTarihi, ayrilamadi } = lotVeGelisOku(satir[3] ?? null)
    if (lot !== null || gelisTarihi !== null) iz.okundu(satir, 3)
    const kayit: AktarimLot = {
      uretici,
      lot,
      miktar: iz.al(satir, 4, miktarOku),
      gelisTarihi,
      skt: iz.al(satir, 8, sktOku),
      d10: iz.al(satir, 5, sayiOku),
      d50: iz.al(satir, 6, sayiOku),
      d90: iz.al(satir, 7, sayiOku),
      kaliteDegerlendirmesi: iz.al(satir, 9, metinOku)
    }
    if (Object.values(kayit).every((v) => v === null)) continue
    const adi = lot ?? uretici ?? 'Lot numarası olmayan satır'
    const uyar = (kod: string, metin: string) => sonuc.uyarilar.push({ kod, metin: `${adi}: ${metin}`, kaynak: p.sayfaAdi })
    if (ayrilamadi) uyar('lot-tarih-ayrilamadi', 'lot ve geliş tarihi ayrılamadı, metnin tamamı lot olarak yazıldı.')
    if (kayit.miktar?.birim === null) uyar('lot-birim-yok', 'miktarda birim yazmıyor.')
    if (kayit.miktar === null && metinOku(satir[4] ?? null) !== null) uyar('lot-miktar-okunamadi', 'miktar okunamadı, notlara yazıldı.')
    sonuc.lotlar.push(kayit)
  }
  return sonuc
}

const LOT_ALANLARI = ['miktar', 'gelisTarihi', 'skt', 'd10', 'd50', 'd90', 'kaliteDegerlendirmesi'] as const
export type LotAlani = (typeof LOT_ALANLARI)[number]
// Aynı miktarın iki yazılışı fark sayılmaz: "75g" ile "75 GR".
const gramMi = (b: string | null) => b !== null && /^gr(am)?$|^g$/i.test(b)
export const ayniMiktar = (x: AktarimMiktar, y: AktarimMiktar): boolean => x.deger === y.deger && (adAnahtari(x.birim ?? '') === adAnahtari(y.birim ?? '') || (gramMi(x.birim) && gramMi(y.birim)))
const ayniDeger = (a: unknown, b: unknown): boolean => {
  const [x, y] = [a, b] as Array<AktarimLot['miktar'] | string | number>
  if (typeof x === 'object' && typeof y === 'object' && x !== null && y !== null) return ayniMiktar(x, y)
  return a === b
}
const ayniAd = (a: string | null, b: string | null) => (a === null || b === null ? a === b : adAnahtari(a) === adAnahtari(b))

// Farklı iki SKT'den önerilen: ilkinin ay ve yılı ötekinin geliş tarihiyle aynıysa SKT yerine geliş tarihi yazılmıştır,
// ötekinin SKT'si önerilir (BT-066). Değilse ilki.
export const sktOnerisi = (lot: AktarimLot, oteki: AktarimLot): string | null => (lot.skt !== null && oteki.gelisTarihi?.slice(0, 7) === lot.skt ? oteki.skt : lot.skt)

// Aynı üretici ve lot no iki dosyada da varsa tek satır olur; boş alanlar ötekinden dolar. İki dosyada farklı dolu alan
// ilk listedeki değeriyle kalır ve onFark ile bildirilir (önizlemede sorulur).
export function lotlariBirlestir(a: AktarimLot[], b: AktarimLot[], onFark?: (lot: AktarimLot, alan: LotAlani, oteki: AktarimLot[LotAlani], otekiLot: AktarimLot) => void): AktarimLot[] {
  const cikti: AktarimLot[] = a.map((x) => ({ ...x }))
  for (const y of b) {
    const hedef = y.lot === null ? undefined : cikti.find((x) => ayniAd(x.lot, y.lot) && ayniAd(x.uretici, y.uretici))
    if (!hedef) { cikti.push({ ...y }); continue }
    for (const alan of LOT_ALANLARI) {
      if (y[alan] === null) continue
      if (hedef[alan] === null) hedef[alan] = y[alan] as never
      else if (!ayniDeger(hedef[alan], y[alan])) onFark?.(hedef, alan, y[alan], y)
    }
  }
  return cikti
}

export function formulasyonOku(p: HamDurumProje, iz = new OkumaIzi()): AktarimFormulasyon {
  return {
    uretimYontemi: etiketDegeri(p, 'Üretim Yöntemi', iz),
    uretimFormati: etiketDegeri(p, 'Format Bilgileri', iz),
    projeDurumu: metinOku(p.projeDurumu)
  }
}

// GRLS Menşeileri metni: GRLS ve Alternatif Kaynaklar'da Kaynak'ı "GRLS" olan bir satır (metin bölünmez). Bulunamadığını
// söyleyen metin menşei değildir, satırın Durum / açıklama'sıdır (F4-32).
const BULUNAMADI = /bulun(?:a)?ma(?:di|z|mak|mis)|bulunmuyor/ // adAnahtari yazılışıyla
export const bulunamadiMi = (metin: string | null): boolean => metin !== null && BULUNAMADI.test(adAnahtari(metin))
export function grlsOku(p: HamDurumProje, iz = new OkumaIzi()): AktarimKaynak[] {
  const mensei = etiketDegeri(p, 'GRLS Menşeileri', iz)
  if (mensei === null) return []
  const yok = bulunamadiMi(mensei)
  return [{ apiUreticisi: null, mensei: yok ? null : mensei, ilgiliUrun: null, kaynak: 'GRLS', durum: yok ? mensei : null }]
}

// Ayrı alanı olmayan durum bilgileri ve programdaki yerleri (F4-32). Hedef PSD'nin ayrışmayan metninden sayı ayıklanmaz.
const DURUM_YERLERI: Readonly<Record<string, (metin: string) => AktarimNotYeri>> = {
  'PSD Hedefi': (m) => ({ tur: 'etkinMadde', alan: 'aciklama', etkinMadde: null, yazi: `Hedef PSD: ${m}` }),
  'Etken Sipariş Durumu': (m) => ({ tur: 'kutu', kutu: 'etkinMaddeSiparisi', yazi: m }),
  'Patent Bilgileri': (m) => ({ tur: 'kutu', kutu: 'patent', yazi: m })
}
export function durumNotlari(p: HamDurumProje, iz = new OkumaIzi()): AktarimNotu[] {
  return Object.entries(DURUM_YERLERI).flatMap(([baslik, yer]) => {
    const metin = etiketDegeri(p, baslik, iz)
    if (metin === null || (baslik === 'PSD Hedefi' && psdHedefi(metin) !== null)) return []
    return [{ baslik, metin, kaynak: p.sayfaAdi, yer: yer(metin) }]
  })
}
