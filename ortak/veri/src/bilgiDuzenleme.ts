import { bilgiBolumleriniOku, projeTurunuDegistir, type BilgiAlanTuru, type BilgiDosyasiVerisi } from './bilgiBolumleri'
import { tabloDegeriGecerli } from './tabloAlanlari'

// F2-34: Bilgiler sekmesinde yapılan bir işlemin proje dosyalarının verisine uygulanması. Girdi değişmez; işlemin
// değiştirdiği tek dosyanın yeni verisi döner. Dosyaya yazmak çağıranın işidir (otomatik kayıt).
export type BilgiDegeri = string | number | null
export type BilgiIslemi = { tur: 'deger'; bolum: string; alan: string; deger: BilgiDegeri }
export type BilgiIslemiSonucu = { dosya: string; veri: BilgiDosyasiVerisi } | { hata: string }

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

// dosyalar: Bilgiler dosyasının adı → verisi (BILGI_DOSYALARI).
export function bilgiIslemiUygula(dosyalar: Record<string, unknown>, islem: BilgiIslemi): BilgiIslemiSonucu {
  const bolum = bilgiBolumleriniOku(dosyalar).find((b) => b.kimlik === islem?.bolum)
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
