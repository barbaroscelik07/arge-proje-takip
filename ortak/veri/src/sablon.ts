import { mkdir, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { bakimDenetimi, type BakimAyari, type BakimModu } from './bakimModu'
import { bolumuOku } from './bolumOkuma'
import { kayitAdiCoz, VERI_SEMA_SURUMU } from './kayitDosyasi'
import { kayitYaz, type KayitYazmaAyarlari } from './kayitYazma'
import { VARSAYILAN_BILGI_BOLUMLERI, type SablonBilgiBolumu } from './bilgiBolumleri'

// F1-25: Varsayılan şablon v1 (TASARIM.md "32 varsayılan görev (şablon v1)" ve "9 görev grubu"). Şablonlar
// sistem\sablonlar\ altında, her sürüm ayrı bir bölüm olarak (sablon_v1, sablon_v2 …) kilitsiz yöntemle tutulur
// (TASARIM'daki klasör ağacında "sablon_v1.json" diye geçer; uzantı .dat). Yeni projeler her zaman son sürümü kullanır
// ("Şablon kuralları"). F2-12: şablon Bilgiler sekmesinin 8 bölümünü ve alanlarını da taşır (bilgiBolumleri.ts). Henüz
// gerçek veri yazılmadığı için şablon v1 yerinde değişti; şema sürümü artmadı (KARARLAR.md 21.12.2026 16:26). Öncüller
// ve varsayılan süreler şablona sonraki adımlarda eklenir.

export interface SablonGrubu {
  no: number
  ad: string
  gorevler: number[] // gruptaki görev numaraları, şablondaki sırayla
}

export interface SablonGorevi {
  no: number // sabit görev numarası (Milestone bağlantıları bu numarayı kullanır)
  ad: string
  grup: number
}

export interface Sablon {
  surum: number
  gruplar: SablonGrubu[]
  gorevler: SablonGorevi[] // grup sırasını izler
  bilgiler: SablonBilgiBolumu[] // F2-12: Bilgiler sekmesinin bölümleri, sırasıyla
}

export const SABLON_KLASORU = 'sablonlar'
const SABLON_BOLUM_KALIBI = /^sablon_v([1-9][0-9]*)$/
export const sablonBolumAdi = (surum: number): string => `sablon_v${surum}`

const GOREV_ADLARI: Record<number, string> = {
  1: 'Etkin madde patent incelemesi',
  2: 'DMF incelemesi ve Etkin madde siparişi',
  3: 'Kolon-reaktif-standart-impürite siparişi',
  4: 'Referans ürün siparişi',
  5: 'Hammadde analizleri',
  6: 'Deneme üretimleri ve analizleri',
  7: 'Analitik metot geliştirme çalışmaları',
  8: 'Scale-up üretimi',
  9: 'Scale-up üretimi analizleri',
  10: 'Analitik metot validasyon çalışmaları',
  11: 'Stabilite takibi (3-12 ay)',
  12: 'Patent değerlendirmesi',
  13: 'Pilot BE numunesi üretimi',
  14: 'Pilot BE numunesi analizleri & MB analizi',
  15: 'Pilot BE çalışması',
  16: 'Stabilite takibi başlatılması',
  17: 'Pivotal BE çalışması',
  18: 'Optimizasyon deneme üretimleri',
  19: 'Optimizasyon deneme analizleri',
  20: 'Stabilite 6. ay analizleri',
  21: 'İlgili dokümanlarının hazırlanması ve Ruhsat departmanına iletilmesi',
  22: "Analitik metot transfer çalışmaları (KKL'ye)",
  23: "İlgili dosyaların üretim, KG ve KKL'ye iletilmesi",
  24: 'Bakanlık başvurusu',
  25: 'Zımba/Blister/Dolum kalıp mevcut durumu ve sipariş durumunun takibi',
  26: 'Hammadde mevcut stok durumu ve sipariş durumunun takibi',
  27: 'Ambalaj malzemesi mevcut durumu ve sipariş durumunun takibi',
  28: 'Lansman üretimlerine eşlik edilmesi',
  29: 'Yönetim onayı / Go-No Go değerlendirmesi',
  30: 'Proje kapanışı ve son değerlendirme raporu',
  31: 'PV üretimleri ve analizleri',
  32: 'Test/referans ürün in vitro çalışmaları'
}

const GRUPLAR: SablonGrubu[] = [
  { no: 1, ad: 'Patent ve kaynak araştırmaları', gorevler: [1, 12] },
  { no: 2, ad: 'Hammadde ve malzeme tedariki', gorevler: [2, 3, 4] },
  { no: 3, ad: 'Formülasyon geliştirme', gorevler: [6, 18, 19] },
  { no: 4, ad: 'Analitik geliştirme', gorevler: [5, 7, 10, 22] },
  { no: 5, ad: 'Scale-up ve validasyon', gorevler: [8, 9, 31] },
  { no: 6, ad: 'Stabilite çalışmaları', gorevler: [16, 20, 11] },
  { no: 7, ad: 'BE/BY ve klinik çalışmalar', gorevler: [13, 14, 15, 17, 32] },
  { no: 8, ad: 'Ruhsatlandırma', gorevler: [21, 24] },
  { no: 9, ad: 'Lansman hazırlıkları ve proje kapanışı', gorevler: [23, 25, 26, 27, 28, 29, 30] }
]

export const VARSAYILAN_SABLON_V1: Sablon = {
  surum: 1,
  gruplar: GRUPLAR,
  gorevler: GRUPLAR.flatMap((g) => g.gorevler.map((no) => ({ no, ad: GOREV_ADLARI[no], grup: g.no }))),
  bilgiler: VARSAYILAN_BILGI_BOLUMLERI
}

export function sablonGecerli(v: unknown): v is Sablon {
  const s = v as Partial<Sablon> | null
  return (
    typeof s === 'object' &&
    s !== null &&
    Number.isSafeInteger(s.surum) &&
    Array.isArray(s.gruplar) &&
    Array.isArray(s.gorevler) &&
    s.gorevler.every((g) => typeof g?.no === 'number' && typeof g?.ad === 'string' && typeof g?.grup === 'number') &&
    Array.isArray(s.bilgiler) &&
    s.bilgiler.every((b) => typeof b?.kimlik === 'string' && typeof b?.ad === 'string' && typeof b?.dosya === 'string' && Array.isArray(b?.alanlar) && Array.isArray(b?.tablolar))
  )
}

export type SablonKurulumSonucu =
  | { durum: 'yazıldı'; ad: string }
  | { durum: 'zaten var' } // sablon_v1 bölümü var; hiçbir şey yazılmadı
  | BakimModu // F1-22: bakım açık (bakimKoku verildiyse); hiçbir şey yazılmadı

// sistem\sablonlar\ klasörünü (yoksa) oluşturur ve sablon_v1 bölümü yoksa varsayılan şablonu ilk kayıt olarak yazar.
// sistem\ klasörü var olmalıdır (F1-17).
export async function varsayilanSablonuKur(kok: string, ayar: KayitYazmaAyarlari & BakimAyari & { tarih?: Date } = {}): Promise<SablonKurulumSonucu> {
  const bakim = await bakimDenetimi(ayar)
  if (bakim !== null) return bakim
  const klasor = join(kok, 'sistem', SABLON_KLASORU)
  try {
    await mkdir(klasor) // recursive değil: sistem\ yoksa oluşturulmaz
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
  }
  const bolum = sablonBolumAdi(1)
  if ((await readdir(klasor)).some((ad) => kayitAdiCoz(ad)?.bolum === bolum)) return { durum: 'zaten var' }
  const ad = await kayitYaz(
    klasor,
    { sema: VERI_SEMA_SURUMU, bolum, n: 1, dayanak: [], tarih: (ayar.tarih ?? new Date()).toISOString(), veri: VARSAYILAN_SABLON_V1, degisenAlanlar: [] },
    ayar
  )
  return { durum: 'yazıldı', ad }
}

// Şablon okunamadı (en son sürüm bölümünde geçerli kayıt yok).
export class SablonOkunamadi extends Error {
  readonly code = 'SABLON_OKUNAMADI'
  constructor(readonly surum: number) {
    super(`Şablon sürümü ${surum} okunamadı`)
  }
}

// En son şablon sürümünü okur. sistem\sablonlar\ klasörü ya da şablon yoksa null. Klasör okunamazsa dosya sistemi
// hatası, en son sürümün geçerli kaydı yoksa SablonOkunamadi fırlatılır (eski bir sürüme sessizce dönülmez).
export async function sonSablonuOku(kok: string): Promise<Sablon | null> {
  const klasor = join(kok, 'sistem', SABLON_KLASORU)
  let adlar: string[]
  try {
    adlar = await readdir(klasor)
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw e
  }
  const surumler = adlar.map((ad) => SABLON_BOLUM_KALIBI.exec(kayitAdiCoz(ad)?.bolum ?? '')).filter((e) => e !== null).map((e) => Number(e![1]))
  if (surumler.length === 0) return null
  const son = Math.max(...surumler)
  const veri = (await bolumuOku(klasor, sablonBolumAdi(son))).esas?.kayit.veri
  if (!sablonGecerli(veri)) throw new SablonOkunamadi(son)
  return veri
}
