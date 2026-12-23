import { randomBytes } from 'node:crypto'
import { bilgiBolumleriniOku, projeTurunuDegistir, type BilgiAlanTuru, type BilgiBolumuGorunumu, type BilgiDosyasiVerisi } from './bilgiBolumleri'
import { yerineKoy } from './birlestirme'
import { tabloDegeriGecerli } from './tabloAlanlari'

// F2-34: Bilgiler sekmesinde yapılan bir işlemin proje dosyalarının verisine uygulanması. Girdi değişmez; işlemin
// değiştirdiği tek dosyanın yeni verisi döner. Dosyaya yazmak çağıranın işidir (otomatik kayıt).
export type BilgiDegeri = string | number | null
export type TasimaYonu = 'yukari' | 'asagi'
export type BilgiIslemi =
  | { tur: 'deger'; bolum: string; alan: string; deger: BilgiDegeri }
  | { tur: 'bolumEkle'; ad: string }
  | { tur: 'bolumAdi'; bolum: string; ad: string }
  | { tur: 'bolumTasi'; bolum: string; yon: TasimaYonu }
  | { tur: 'bolumSil'; bolum: string }
// eklenen: eklenen bölümün kimliği.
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
}

export function kartBolumleri(dosyalar: Record<string, unknown>): KartBolumu[] {
  return bilgiBolumleriniOku(dosyalar).map((b) => ({
    ...b,
    korunan: [...b.alanlar, ...b.tablolar].some((x) => korunanMi(b.kimlik, x.kimlik)),
    doluAlan: b.alanlar.filter((a) => doluMu(a.deger)).length,
    doluSatir: b.tablolar.reduce((t, x) => t + x.satirlar.filter(({ kimlik: _, ...hucreler }) => Object.values(hucreler).some(doluMu)).length, 0)
  }))
}

// Boş değer null'dur. Zorunlu alan (ürün adı) boş bırakılamaz. Açıklama kutuları (F2-36) ve ana proje (Faz 6) burada
// değiştirilmez.
export function bilgiDegeriGecerli(alan: { tur: BilgiAlanTuru; zorunlu?: true }, deger: unknown): deger is BilgiDegeri {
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
    default:
      return typeof deger === 'string' && deger.trim() !== ''
  }
}

const adOku = (ad: unknown): string => (typeof ad === 'string' ? ad.trim() : '')

function yeniKimlik(kullanilan: readonly string[]): string {
  for (;;) {
    const k = randomBytes(4).toString('hex')
    if (!kullanilan.includes(k)) return k
  }
}

// Kimliği listede bir yer yukarı ya da aşağı taşır; taşınamıyorsa (ilk ya da son) null.
function tasi(liste: readonly string[], kimlik: string, yon: TasimaYonu): string[] | null {
  const i = liste.indexOf(kimlik)
  const j = yon === 'yukari' ? i - 1 : i + 1
  if (i < 0 || j < 0 || j >= liste.length) return null
  const sonuc = [...liste]
  ;[sonuc[i], sonuc[j]] = [sonuc[j], sonuc[i]]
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
    default:
      return { hata: 'BILINMEYEN_ISLEM' }
  }
}

// dosyalar: Bilgiler dosyasının adı → verisi (BILGI_DOSYALARI).
export function bilgiIslemiUygula(dosyalar: Record<string, unknown>, islem: BilgiIslemi): BilgiIslemiSonucu {
  const bolumler = bilgiBolumleriniOku(dosyalar)
  if (islem?.tur !== 'deger') return bolumIslemi(dosyalar, bolumler, islem)
  const bolum = bolumler.find((b) => b.kimlik === islem.bolum)
  if (bolum === undefined) return { hata: 'BOLUM_YOK' }
  const alan = bolum.alanlar.find((a) => a.kimlik === islem.alan)
  if (alan === undefined) return { hata: 'ALAN_YOK' }
  if (!bilgiDegeriGecerli(alan, islem.deger)) return { hata: 'GECERSIZ_DEGER' }
  const veri = dosyalar[bolum.dosya] as BilgiDosyasiVerisi
  // Proje türü eski projede dosyada yoktur; ilk değerle oluşturulur (F2-12a).
  const yeni = bolum.kimlik === 'genel' && alan.kimlik === 'proje_turu' ? projeTurunuDegistir(veri, null) : structuredClone(veri)
  yeni.bilgiBolumleri[bolum.kimlik].alanlar[alan.kimlik].deger = typeof islem.deger === 'string' ? islem.deger.trim() : islem.deger
  return { dosya: bolum.dosya, veri: yeni }
}
