import type { HamDeger } from './sayfa.js'

// Boş sayılan değerler: boş hücre, köşeli parantezli yer tutucu, hata değeri (null olarak gelir).
export function bosMu(deger: HamDeger): boolean {
  if (deger === null) return true
  if (typeof deger === 'string') {
    const t = deger.trim()
    return t === '' || /^\[[^\]]*\]$/.test(t)
  }
  return false
}

// Tarih hücreleri: 0 ya da 00:00 gösteren tarih (Excel'de 1900 yılı başı) boş sayılır.
// Sayı 0 tek başına boş değildir (ör. tamamlanma yüzdesi %0 geçerli bir değerdir).
export function bosTarihMi(deger: HamDeger): boolean {
  if (bosMu(deger)) return true
  if (deger instanceof Date) return deger.getFullYear() < 1901
  return false
}
