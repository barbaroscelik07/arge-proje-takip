import { randomBytes } from 'node:crypto'
import { bilgiBolumleriniOku, EKLENEN_ALAN_TURLERI, projeTurunuDegistir, type BilgiBolumuGorunumu, type BilgiDosyasiVerisi, type EklenenAlanTuru, type ProjeBilgiAlani } from './bilgiBolumleri'
import { yerineKoy } from './birlestirme'
import { tabloDegeriGecerli } from './tabloAlanlari'

// F2-34: Bilgiler sekmesinde yapılan bir işlemin proje dosyalarının verisine uygulanması. Girdi değişmez; işlemin
// değiştirdiği tek dosyanın yeni verisi döner. Dosyaya yazmak çağıranın işidir (otomatik kayıt).
export type BilgiDegeri = string | number | boolean | string[] | { sayi: number; birim: string } | null
export type TasimaYonu = 'yukari' | 'asagi' | number // number: listedeki yeni sırası (sürükleme)
export type BilgiIslemi =
  | { tur: 'deger'; bolum: string; alan: string; deger: BilgiDegeri }
  | { tur: 'bolumEkle'; ad: string }
  | { tur: 'bolumAdi'; bolum: string; ad: string }
  | { tur: 'bolumTasi'; bolum: string; yon: TasimaYonu }
  | { tur: 'bolumSil'; bolum: string }
  // secenekler: liste ve çoklu seçimin seçenekleri, sayı + birim'in birimleri (en az bir); öteki türlerde verilmez.
  | { tur: 'alanEkle'; bolum: string; ad: string; alanTuru: EklenenAlanTuru; secenekler?: string[] }
  | { tur: 'alanAdi'; bolum: string; alan: string; ad: string }
  | { tur: 'alanSecenekleri'; bolum: string; alan: string; secenekler: string[] } // F2-35b: kullanıcının eklediği alanın seçenekleri ya da birimleri
  | { tur: 'alanTasi'; bolum: string; alan: string; yon: TasimaYonu }
  | { tur: 'alanSil'; bolum: string; alan: string }
// eklenen: eklenen bölümün ya da alanın kimliği.
export type BilgiIslemiSonucu = { dosya: string; veri: BilgiDosyasiVerisi; eklenen?: string } | { hata: string }

// F2-35: Programın kullandığı alanlar ve tablolar (TASARIM.md "Proje kartında ekleme, silme ve menüler" 4). Silinemez ve
// yeniden adlandırılamaz; bunları taşıyan bölüm silinemez, yeniden adlandırılabilir. Bölüm → alan ya da tablo kimlikleri.
export const KORUNAN_BILGILER: Readonly<Record<string, readonly string[]>> = {
  genel: ['urun_adi', 'proje_kodu', 'doz', 'farmasotik_form', 'baslangic_tarihi', 'hedef_bitis_tarihi', 'durum', 'oncelik', 'proje_turu', 'ana_proje'],
  sorumlular: ['formulasyon_sorumlusu', 'analitik_sorumlusu', 'analist'],
  referans: ['referans_urunler'],
  dmf_cep: ['ureticiler'],
  durum: ['formulasyon_aciklamasi', 'analitik_aciklamasi']
}
const korunanMi = (bolum: string, kimlik: string): boolean => Object.hasOwn(KORUNAN_BILGILER, bolum) && KORUNAN_BILGILER[bolum].includes(kimlik)

// Değer girilmiş mi (silme onayındaki "dolu alan" sayısı için).
export function doluMu(deger: unknown): boolean {
  if (typeof deger === 'string') return deger.trim() !== ''
  if (Array.isArray(deger)) return deger.length > 0
  if (typeof deger !== 'object' || deger === null) return deger !== null && deger !== undefined && deger !== false
  return Object.values('sayi' in deger ? { sayi: deger.sayi } : 'metin' in deger ? { metin: deger.metin } : deger).some(doluMu)
}

// F2-35: Bilgiler sekmesinin ekranda gösterilen bölümleri: sıralı görünüm ve menülerin bilgisi (ekran hesap yapmaz).
export interface KartBolumu extends BilgiBolumuGorunumu {
  korunan: boolean // silinemez
  doluAlan: number
  doluSatir: number
  alanlar: (BilgiBolumuGorunumu['alanlar'][number] & { korunan: boolean; dolu: boolean })[] // korunan: silinemez ve adlandırılamaz
}

export function kartBolumleri(dosyalar: Record<string, unknown>): KartBolumu[] {
  return bilgiBolumleriniOku(dosyalar).map((b) => ({
    ...b,
    alanlar: b.alanlar.map((a) => ({ ...a, korunan: korunanMi(b.kimlik, a.kimlik), dolu: doluMu(a.deger) })),
    korunan: [...b.alanlar, ...b.tablolar].some((x) => korunanMi(b.kimlik, x.kimlik)),
    doluAlan: b.alanlar.filter((a) => doluMu(a.deger)).length,
    doluSatir: b.tablolar.reduce((t, x) => t + x.satirlar.filter(({ kimlik: _, ...hucreler }) => Object.values(hucreler).some(doluMu)).length, 0)
  }))
}

// Boş değer null'dur. Zorunlu alan (ürün adı) boş bırakılamaz. Açıklama kutuları (F2-36) ve ana proje (Faz 6) burada
// değiştirilmez.
export function bilgiDegeriGecerli(alan: Pick<ProjeBilgiAlani, 'tur' | 'zorunlu' | 'secenekler' | 'birimler'>, deger: unknown): deger is BilgiDegeri {
  if (deger === null) return alan.zorunlu !== true && alan.tur !== 'aciklama' && alan.tur !== 'proje'
  switch (alan.tur) {
    case 'aciklama':
    case 'proje':
      return false
    case 'proje_durumu':
      return tabloDegeriGecerli('durum', deger)
    case 'oncelik':
      return tabloDegeriGecerli('oncelik', deger)
    case 'tarih':
      return tabloDegeriGecerli('hedef_bitis_tarihi', deger)
    case 'sayi':
      return typeof deger === 'number' && Number.isFinite(deger)
    case 'sayi_birim': {
      const d = deger as { sayi?: unknown; birim?: unknown }
      return typeof d === 'object' && Object.keys(d).length === 2 && typeof d.sayi === 'number' && Number.isFinite(d.sayi) && alan.birimler?.includes(d.birim as string) === true
    }
    case 'liste':
      return alan.secenekler?.includes(deger as string) === true
    case 'coklu_secim':
      return Array.isArray(deger) && deger.length > 0 && deger.every((d) => alan.secenekler?.includes(d))
    case 'onay_kutusu':
      return typeof deger === 'boolean'
    default:
      return typeof deger === 'string' && deger.trim() !== ''
  }
}

const adOku = (ad: unknown): string => (typeof ad === 'string' ? ad.trim() : '')

export function yeniKimlik(kullanilan: readonly string[]): string {
  for (;;) {
    const k = randomBytes(4).toString('hex')
    if (!kullanilan.includes(k)) return k
  }
}

// Kimliği listede bir yer yukarı ya da aşağı ya da verilen sıraya (sürükleme; F2-41b) taşır; taşınamıyorsa null.
export function tasi(liste: readonly string[], kimlik: string, yon: TasimaYonu): string[] | null {
  const i = liste.indexOf(kimlik)
  const j = yon === 'yukari' ? i - 1 : yon === 'asagi' ? i + 1 : yon
  if (i < 0 || !Number.isInteger(j) || j < 0 || j >= liste.length) return null
  const sonuc = liste.filter((k) => k !== kimlik)
  sonuc.splice(j, 0, kimlik)
  return sonuc
}

// F2-35a: Seçenek ya da birim listesi: boşlar ve tekrarlar atılır.
export const secenekListesi = (liste: unknown): string[] => (Array.isArray(liste) ? [...new Set(liste.map(adOku).filter((s) => s !== ''))] : [])
const SECENEKLI: Partial<Record<EklenenAlanTuru, 'secenekler' | 'birimler'>> = { liste: 'secenekler', coklu_secim: 'secenekler', sayi_birim: 'birimler' }

// F2-35a: Alan işlemleri. Alan bölümün kendi dosyasındadır; sırası alanSirasi'ndadır.
function alanIslemi(dosyalar: Record<string, unknown>, bolum: BilgiBolumuGorunumu, islem: Extract<BilgiIslemi, { tur: `alan${string}` }>): BilgiIslemiSonucu {
  const ilk = dosyalar[bolum.dosya] as BilgiDosyasiVerisi
  // Proje türü eski projede dosyada yoktur; alanlar taşınırken yeri bilinsin diye boş olarak oluşturulur (F2-12a).
  const turuYok = islem.tur === 'alanTasi' && bolum.kimlik === 'genel' && !Object.hasOwn(ilk.bilgiBolumleri.genel.alanlar, 'proje_turu')
  const veri = turuYok ? projeTurunuDegistir(ilk, null) : structuredClone(ilk)
  const b = veri.bilgiBolumleri[bolum.kimlik]
  const sonuc = { dosya: bolum.dosya, veri }
  if (islem.tur === 'alanEkle') {
    const ad = adOku(islem.ad)
    if (ad === '') return { hata: 'AD_BOS' }
    if (!EKLENEN_ALAN_TURLERI.includes(islem.alanTuru)) return { hata: 'GECERSIZ_TUR' }
    const listeAdi = SECENEKLI[islem.alanTuru]
    const liste = secenekListesi(islem.secenekler)
    if (listeAdi !== undefined && liste.length === 0) return { hata: 'SECENEK_YOK' }
    const kimlik = yeniKimlik([...Object.keys(b.alanlar), ...b.alanSirasi])
    b.alanlar[kimlik] = { ad, tur: islem.alanTuru, sablondan: false, deger: null, ...(listeAdi === undefined ? {} : { [listeAdi]: liste }) }
    b.alanSirasi.push(kimlik)
    return { ...sonuc, eklenen: kimlik }
  }
  if (!bolum.alanlar.some((a) => a.kimlik === islem.alan)) return { hata: 'ALAN_YOK' }
  if (islem.tur === 'alanTasi') {
    const sira = tasi(bolum.alanlar.map((a) => a.kimlik), islem.alan, islem.yon)
    if (sira === null) return { hata: 'TASINAMAZ' }
    b.alanSirasi = sira
    return sonuc
  }
  if (islem.tur === 'alanSecenekleri') {
    // F2-35b: Yalnızca liste değişir; alandaki değer listede kalmasa da olduğu gibi durur.
    const alan = b.alanlar[islem.alan]
    const listeAdi = SECENEKLI[alan.tur as EklenenAlanTuru]
    if (alan.sablondan || listeAdi === undefined) return { hata: 'SECENEKSIZ_ALAN' }
    const liste = secenekListesi(islem.secenekler)
    if (liste.length === 0) return { hata: 'SECENEK_YOK' }
    alan[listeAdi] = liste
    return sonuc
  }
  if (korunanMi(bolum.kimlik, islem.alan)) return { hata: 'KORUNAN' }
  if (islem.tur === 'alanAdi') {
    const ad = adOku(islem.ad)
    if (ad === '') return { hata: 'AD_BOS' }
    b.alanlar[islem.alan].ad = ad
    return sonuc
  }
  delete b.alanlar[islem.alan]
  b.alanSirasi = b.alanSirasi.filter((k) => k !== islem.alan)
  return sonuc
}

// F2-35: Bölüm işlemleri. Bölümlerin sırası genel dosyasındaki bolumSirasi'ndadır; silinen bölümün kimliği oradan
// çıkarılmaz, taşırken de yeri korunur (F2-16e). Kullanıcının eklediği bölüm genel dosyasında durur.
function bolumIslemi(dosyalar: Record<string, unknown>, bolumler: BilgiBolumuGorunumu[], islem: Exclude<BilgiIslemi, { tur: 'deger' }>): BilgiIslemiSonucu {
  const kopya = (dosya: string): BilgiDosyasiVerisi => structuredClone(dosyalar[dosya] as BilgiDosyasiVerisi)
  const gorunen = bolumler.map((b) => b.kimlik)
  const siraylaGenel = (yeniSira: string[]): BilgiDosyasiVerisi | null => {
    if (!bolumler.some((b) => b.dosya === 'genel')) return null // genel dosyası okunamadı
    const genel = kopya('genel')
    const eski = Array.isArray(genel.bolumSirasi) ? genel.bolumSirasi : gorunen
    return { ...genel, bolumSirasi: yerineKoy(eski, yeniSira, eski) }
  }
  if (islem.tur === 'bolumEkle') {
    const ad = adOku(islem.ad)
    if (ad === '') return { hata: 'AD_BOS' }
    const genel = siraylaGenel(gorunen)
    if (genel === null) return { hata: 'GENEL_YOK' }
    const kimlik = yeniKimlik([...gorunen, ...genel.bolumSirasi!])
    genel.bilgiBolumleri[kimlik] = { ad, sablondan: false, alanSirasi: [], alanlar: {}, tabloSirasi: [], tablolar: {} }
    genel.bolumSirasi!.push(kimlik)
    return { dosya: 'genel', veri: genel, eklenen: kimlik }
  }
  const bolum = bolumler.find((b) => b.kimlik === islem.bolum)
  if (bolum === undefined) return { hata: 'BOLUM_YOK' }
  switch (islem.tur) {
    case 'bolumAdi': {
      const ad = adOku(islem.ad)
      if (ad === '') return { hata: 'AD_BOS' }
      const veri = kopya(bolum.dosya)
      veri.bilgiBolumleri[bolum.kimlik].ad = ad
      return { dosya: bolum.dosya, veri }
    }
    case 'bolumTasi': {
      const sira = tasi(gorunen, bolum.kimlik, islem.yon)
      if (sira === null) return { hata: 'TASINAMAZ' }
      const genel = siraylaGenel(sira)
      return genel === null ? { hata: 'GENEL_YOK' } : { dosya: 'genel', veri: genel }
    }
    case 'bolumSil': {
      if ([...bolum.alanlar, ...bolum.tablolar].some((x) => korunanMi(bolum.kimlik, x.kimlik))) return { hata: 'KORUNAN' }
      const veri = kopya(bolum.dosya)
      delete veri.bilgiBolumleri[bolum.kimlik]
      return { dosya: bolum.dosya, veri }
    }
    case 'alanEkle':
    case 'alanAdi':
    case 'alanSecenekleri':
    case 'alanTasi':
    case 'alanSil':
      return alanIslemi(dosyalar, bolum, islem)
    default:
      return { hata: 'BILINMEYEN_ISLEM' }
  }
}

// F2-35b: Listeden çıkarılmış olsa da alandaki değerin seçenekleri ve birimi kullanılmaya devam edebilir (ör. aynı birimle
// yeni sayı).
function eskiSecenekleriyle(alan: ProjeBilgiAlani): ProjeBilgiAlani {
  const metinler = (v: unknown): string[] => (Array.isArray(v) ? v : [v]).filter((x): x is string => typeof x === 'string')
  const birim = (alan.deger as { birim?: unknown } | null)?.birim
  return { ...alan, secenekler: alan.secenekler && [...alan.secenekler, ...metinler(alan.deger)], birimler: alan.birimler && [...alan.birimler, ...metinler(birim)] }
}

// dosyalar: Bilgiler dosyasının adı → verisi (BILGI_DOSYALARI).
export function bilgiIslemiUygula(dosyalar: Record<string, unknown>, islem: BilgiIslemi): BilgiIslemiSonucu {
  const bolumler = bilgiBolumleriniOku(dosyalar)
  if (islem?.tur !== 'deger') return bolumIslemi(dosyalar, bolumler, islem)
  const bolum = bolumler.find((b) => b.kimlik === islem.bolum)
  if (bolum === undefined) return { hata: 'BOLUM_YOK' }
  const alan = bolum.alanlar.find((a) => a.kimlik === islem.alan)
  if (alan === undefined) return { hata: 'ALAN_YOK' }
  if (!bilgiDegeriGecerli(eskiSecenekleriyle(alan), islem.deger)) return { hata: 'GECERSIZ_DEGER' }
  const veri = dosyalar[bolum.dosya] as BilgiDosyasiVerisi
  // Proje türü eski projede dosyada yoktur; ilk değerle oluşturulur (F2-12a).
  const yeni = bolum.kimlik === 'genel' && alan.kimlik === 'proje_turu' ? projeTurunuDegistir(veri, null) : structuredClone(veri)
  yeni.bilgiBolumleri[bolum.kimlik].alanlar[alan.kimlik].deger = typeof islem.deger === 'string' && alan.tur !== 'uzun_metin' ? islem.deger.trim() : islem.deger
  return { dosya: bolum.dosya, veri: yeni }
}
