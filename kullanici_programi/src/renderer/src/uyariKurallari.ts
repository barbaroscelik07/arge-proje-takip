import type { ProgramDurumu } from '../../kopru'
import { tarihYaz } from '@arge/arayuz'
import { BAGLANTI_UYARILARI } from './BaglantiUyarisi'

// F2-23: Uyarılar (Faz 2 dikkat notları). Her durumun kendi uyarısı vardır. Ağ klasörüne ulaşılamıyorsa sistem\
// klasörü uyarısı ayrıca gösterilmez (aynı nedenden olur). Bakım modunda program salt okunurdur: düzenleme kapalıdır.

export type UyariKimligi = 'baglanti' | 'sistem-yazilamiyor' | 'yerel-disk' | 'bakim-modu' | 'kimlik-yazilamiyor' | 'guncelleme-gerekiyor' | 'bozuk-dosya' | 'yedek'

export interface Uyari {
  kimlik: UyariKimligi
  metin: string
}

export const UYARI_METINLERI = {
  'sistem-yazilamiyor': 'Ortak klasördeki sistem klasörüne ulaşılamıyor. Değişiklikler ağa yazılmıyor, bu bilgisayarda bekliyor; veri kaybolmaz.',
  'yerel-disk': 'Bu bilgisayarın diskine yazılamıyor (disk dolu olabilir). Bekleyen kayıtlar gönderilemiyor; disk düzelince gönderim kaldığı yerden sürer.',
  'bakim-modu': 'Bakım yapılıyor. Program salt okunur; şu an değişiklik yapılamaz.',
  'kimlik-yazilamiyor': 'Ortak klasördeki sistem klasörüne yazılamıyor. Program salt okunur; yazılabilince kendiliğinden düzelir.',
  'guncelleme-gerekiyor': 'Bazı veriler programın daha yeni bir sürümüyle kaydedilmiş. Bu verilere yazılamaz; programı güncelleyin.',
  'bozuk-dosya': 'Bazı dosyalar okunamadı. Proje açıldı; okunamayan dosyaların yerine önceki geçerli kayıtlar gösteriliyor.'
} as const

export function uyarilar(d: ProgramDurumu): Uyari[] {
  const liste: Uyari[] = []
  if (d.baglanti !== 'hazır') liste.push({ kimlik: 'baglanti', metin: BAGLANTI_UYARILARI[d.baglanti] })
  else if (d.listeOkunamadi) liste.push({ kimlik: 'baglanti', metin: BAGLANTI_UYARILARI['ulaşılamıyor'] }) // F3-45
  if (d.baglanti === 'hazır' && d.bakim === 'bilinmiyor' && d.kimlikYok !== true) liste.push({ kimlik: 'sistem-yazilamiyor', metin: UYARI_METINLERI['sistem-yazilamiyor'] })
  if (d.yerelDiskHatasi !== null) liste.push({ kimlik: 'yerel-disk', metin: UYARI_METINLERI['yerel-disk'] })
  if (d.bakim === 'açık') liste.push({ kimlik: 'bakim-modu', metin: UYARI_METINLERI['bakim-modu'] })
  if (d.kimlikYok === true && d.bakim !== 'açık') liste.push({ kimlik: 'kimlik-yazilamiyor', metin: UYARI_METINLERI['kimlik-yazilamiyor'] }) // F4-16
  if (d.guncellemeGerekiyor) liste.push({ kimlik: 'guncelleme-gerekiyor', metin: UYARI_METINLERI['guncelleme-gerekiyor'] })
  if (d.bozukDosyaOlanProjeler.length > 0) liste.push({ kimlik: 'bozuk-dosya', metin: `${UYARI_METINLERI['bozuk-dosya']} (${d.bozukDosyaOlanProjeler.join(', ')})` })
  // F5-31: ağ yokken yedek listesi bilinmez. F5-38: doküman yedeğinin uyarısı aynı şerittedir.
  const yedek = [
    d.yedekUyarisi ? `${d.yedekUyarisi.gun} gündür yedek alınamadı.${d.yedekUyarisi.son === null ? '' : ` Son yedek: ${tarihYaz(d.yedekUyarisi.son)}.`}` : '',
    d.dokumanYedegiUyarisi ? `${d.dokumanYedegiUyarisi} gündür doküman yedeği alınamadı.` : ''
  ].filter(Boolean)
  if (yedek.length > 0 && d.baglanti === 'hazır') liste.push({ kimlik: 'yedek', metin: yedek.join(' ') })
  return liste
}

// F3-45: Ortak klasör okunamadığı için projelerin sayısı bilinmiyor mu (listede hiç proje yokken "Toplam proje 0" yazılmaz).
export const listeBilinmiyor = (d: ProgramDurumu | null): boolean => d?.baglanti === 'ulaşılamıyor' || d?.listeOkunamadi === true

// Bakım modunda düzenleme kapalıdır (ekranlar alanları salt okunur gösterir; kayıt da veri katmanında engellenir).
// F2-24 (MIM-53): Program kapanırken de düzenleme kapalıdır ("Kaydediliyor…"; yeni değişiklik alınmaz).
// F4-16: Ortak klasörün kimliği yazılamadığı sürece de kapalıdır.
export const duzenlemeAcik = (d: ProgramDurumu | null): boolean => d?.bakim !== 'açık' && d?.kaydediliyor !== true && d?.kimlikYok !== true
