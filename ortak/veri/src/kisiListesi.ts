import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { bolumuOku } from './bolumOkuma'
import { kayitAdiCoz } from './kayitDosyasi'

// F2-14: Kişi listesi (TASARIM.md "Kişi listesi"; KARARLAR.md 21.12.2026 16:26). Liste sistem\ altında "kisi_listesi"
// bölümüdür (kilitsiz yöntem, uzantı .dat) ve yalnızca Kontrol Paneli yazar (Faz 5); kullanıcı programı bu bölümü
// yazmaz, yalnızca okur. Bölüm yoksa programa gömülü varsayılan liste (TASARIM.md'deki başlangıç listesi) kullanılır.
// Sorumlu adı önerme ve Excel aktarımı bu listeyi kullanır.

export const KISI_ROLLERI = ['Formülasyon sorumlusu', 'Analitik sorumlusu', 'Analist'] as const
export type KisiRolu = (typeof KISI_ROLLERI)[number]

export interface Kisi {
  ad: string
  yazilislar: string[] // farklı yazılışlar
  rol: KisiRolu
}

export interface KisiListesi {
  kisiler: Kisi[]
}

export const KISI_LISTESI_BOLUMU = 'kisi_listesi'

// TASARIM.md "Kişi listesi" → Başlangıç listesi (Barbaros, 21.12.2026).
export const VARSAYILAN_KISI_LISTESI: KisiListesi = {
  kisiler: [
    { ad: 'Barbaros Çelik', yazilislar: [], rol: 'Formülasyon sorumlusu' },
    { ad: 'Ali Malkoç', yazilislar: [], rol: 'Formülasyon sorumlusu' },
    { ad: 'Abdülkadir Coşkan', yazilislar: ['Kadir Coşkan', 'Abdül Kadir Coşkan'], rol: 'Formülasyon sorumlusu' },
    { ad: 'Nalan Kandemir', yazilislar: [], rol: 'Analitik sorumlusu' },
    { ad: 'Fatih Kocaman', yazilislar: [], rol: 'Analitik sorumlusu' }
  ]
}

export function kisiListesiGecerli(v: unknown): v is KisiListesi {
  const l = v as Partial<KisiListesi> | null
  return (
    typeof l === 'object' &&
    l !== null &&
    Array.isArray(l.kisiler) &&
    l.kisiler.every((k) => typeof k?.ad === 'string' && Array.isArray(k?.yazilislar) && k.yazilislar.every((y) => typeof y === 'string') && (KISI_ROLLERI as readonly string[]).includes(k?.rol))
  )
}

export interface KisiListesiOkumasi extends KisiListesi {
  kaynak: 'sistem' | 'varsayılan' // sistem: sistem\kisi_listesi bölümü; varsayılan: programa gömülü liste
  uyari?: 'KISI_LISTESI_OKUNAMADI' // bölüm var ama geçerli kaydı yok: varsayılan liste kullanıldı
}

// Kişi listesini okur. Bölüm yoksa (ya da sistem\ klasörü yoksa) varsayılan liste döner. Bölüm var ama geçerli kaydı
// yoksa da varsayılan liste döner ve uyarı verilir. sistem\ klasörü ENOENT dışında bir hatayla okunamazsa (ör. ağ yok)
// hata fırlatılır. Hiçbir dosya yazılmaz.
export async function kisiListesiniOku(kok: string): Promise<KisiListesiOkumasi> {
  const sistem = join(kok, 'sistem')
  let adlar: string[]
  try {
    adlar = await readdir(sistem)
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { kaynak: 'varsayılan', ...structuredClone(VARSAYILAN_KISI_LISTESI) }
    throw e
  }
  if (!adlar.some((ad) => kayitAdiCoz(ad)?.bolum === KISI_LISTESI_BOLUMU)) return { kaynak: 'varsayılan', ...structuredClone(VARSAYILAN_KISI_LISTESI) }
  const veri = (await bolumuOku(sistem, KISI_LISTESI_BOLUMU)).esas?.kayit.veri
  if (!kisiListesiGecerli(veri)) return { kaynak: 'varsayılan', ...structuredClone(VARSAYILAN_KISI_LISTESI), uyari: 'KISI_LISTESI_OKUNAMADI' }
  return { kaynak: 'sistem', kisiler: structuredClone(veri.kisiler) }
}

// İsimleri karşılaştırmak için: baştaki/sondaki boşluk atılır, aradaki boşluklar teke iner, Türkçe küçük harfe
// çevrilir ve Türkçe harfler sadeleştirilir (ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u; şapkalı harfler de). Böylece "KADİR COŞKAN"
// ya da "Kadir Coskan" da aynı kişiye çıkar.
export function isimAnahtari(isim: string): string {
  return isim
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşü]/g, (h) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[h]!)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

// İsmi listede arar (adı ve farklı yazılışları). Bulunamazsa null.
export function kisiyiBul(isim: string, liste: KisiListesi): Kisi | null {
  const anahtar = isimAnahtari(isim)
  if (anahtar === '') return null
  return liste.kisiler.find((k) => [k.ad, ...k.yazilislar].some((y) => isimAnahtari(y) === anahtar)) ?? null
}

// İsimden rol: listede olan kişinin rolü; listede olmayan isim Analist. Boş isimde null (kişi yok).
export function isimdenRol(isim: string, liste: KisiListesi): KisiRolu | null {
  if (isimAnahtari(isim) === '') return null
  return kisiyiBul(isim, liste)?.rol ?? 'Analist'
}
