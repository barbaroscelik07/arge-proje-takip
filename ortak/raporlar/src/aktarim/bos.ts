import type { HamDeger } from './sayfa.js'

// "Uygulanamaz" yazısı: "U.Y.", "U.Y", "u.y".
export const uyMu = (deger: HamDeger): boolean => typeof deger === 'string' && /^U\.?\s*Y\.?$/i.test(deger.trim())

// Boş sayılan değerler: boş hücre, köşeli parantezli yer tutucu, hata değeri (null olarak gelir), "-" ve "U.Y." (BT-066).
// "U.Y."nin anlam taşıdığı iki yer kendi kuralını uygular: DMF sürümü (genel.ts) ve görev hücreleri (gorev.ts).
export function bosMu(deger: HamDeger): boolean {
  if (deger === null) return true
  if (typeof deger === 'string') {
    const t = deger.trim()
    return t === '' || /^\[[^\]]*\]$/.test(t) || /^[-–—]+$/.test(t) || uyMu(t)
  }
  return false
}

// Tarih hücreleri: 0 ya da 00:00 gösteren tarih (Excel'de 1900 yılı başı) ve 2000'den önceki tarih boş sayılır: başlangıç
// tarihi boş dosyada formüller 1900'lü yılların tarihlerini üretir (BT-066).
export const EN_ERKEN_YIL = 2000
// Sayı 0 tek başına boş değildir (ör. tamamlanma yüzdesi %0 geçerli bir değerdir).
export function bosTarihMi(deger: HamDeger): boolean {
  if (bosMu(deger)) return true
  if (deger instanceof Date) return !(deger.getFullYear() >= EN_ERKEN_YIL)
  return false
}
