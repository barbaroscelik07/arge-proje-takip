import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { klasorListesi } from './agIslemi'
import { bakimDenetimi, type BakimAyari, type BakimModu } from './bakimModu'
import { bolumuOku } from './bolumOkuma'
import { kayitAdiCoz, VERI_SEMA_SURUMU, type Kayit } from './kayitDosyasi'
import { kayitYaz, type KayitYazmaAyarlari } from './kayitYazma'

// F1-24: Milestone tanımı (TASARIM.md "16 Milestone ve bağlı görevler"). 16 adım, 5 faz ve görev bağlantıları sistem\
// altında "milestone" bölümünde, kilitsiz yöntemle tutulur (TASARIM'daki klasör ağacında "milestone.json" diye geçer;
// uzantı .dat). 16 adım ve 5 faz sabittir; görev bağlantılarını yönetici Kontrol Paneli'nden değiştirebilir (Faz 5).

export interface MilestoneFazi {
  no: number
  ad: string
}

export interface MilestoneAdimi {
  no: number
  ad: string
  faz: number
  gorevler: number[] // bağlı görev numaraları (32 görevlik şablondaki numaralar)
}

export interface MilestoneTanimi {
  fazlar: MilestoneFazi[]
  adimlar: MilestoneAdimi[]
}

export const MILESTONE_BOLUMU = 'milestone'

export const VARSAYILAN_MILESTONE_TANIMI: MilestoneTanimi = {
  fazlar: [
    { no: 1, ad: 'Hazırlık / Tedarik' },
    { no: 2, ad: 'Geliştirme' },
    { no: 3, ad: 'Scale-up ve validasyonlar' },
    { no: 4, ad: 'Klinik çalışmalar' },
    { no: 5, ad: 'Ruhsat' }
  ],
  adimlar: [
    { no: 1, ad: 'Patent incelemesi / literatür taraması', faz: 1, gorevler: [1] },
    { no: 2, ad: 'DMF incelemesi ve etkin madde siparişi', faz: 1, gorevler: [2] },
    { no: 3, ad: 'Kolon-reaktif-standart-impürite siparişi', faz: 1, gorevler: [3] },
    { no: 4, ad: 'Referans ürün siparişi', faz: 1, gorevler: [4] },
    { no: 5, ad: 'Hammadde analizleri', faz: 2, gorevler: [5] },
    { no: 6, ad: 'Deneme üretimleri ve analizleri', faz: 2, gorevler: [6] },
    { no: 7, ad: 'Analitik metot geliştirme', faz: 2, gorevler: [7] },
    { no: 8, ad: 'Analitik metot validasyonu', faz: 3, gorevler: [10] },
    { no: 9, ad: 'Scale-up üretimi ve analizleri', faz: 3, gorevler: [8, 9] },
    { no: 10, ad: 'PV üretimleri ve analizleri', faz: 3, gorevler: [31] },
    { no: 11, ad: 'Stabilite takibi', faz: 3, gorevler: [16, 20] },
    { no: 12, ad: 'BE numunesi üretimi ve analizleri', faz: 4, gorevler: [13, 14] },
    { no: 13, ad: 'Test/referans ürün in vitro çalışmaları', faz: 4, gorevler: [32] },
    { no: 14, ad: 'BE/BY klinik çalışma süreci', faz: 4, gorevler: [15, 17] },
    { no: 15, ad: 'CTD hazırlanması ve ruhsata iletilmesi', faz: 5, gorevler: [21] },
    { no: 16, ad: 'Bakanlık başvurusu', faz: 5, gorevler: [24] }
  ]
}

export type MilestoneKurulumSonucu =
  | { durum: 'yazıldı'; ad: string } // tanımın ilk kaydı yazıldı
  | { durum: 'zaten var' } // sistem\ altında milestone bölümü var; hiçbir şey yazılmadı
  | BakimModu // F1-22: bakım açık (bakimKoku verildiyse); hiçbir şey yazılmadı

// Milestone bölümü yoksa varsayılan tanımı ilk kayıt olarak yazar. Bölümün herhangi bir dosyası varsa (bozuk olsa da)
// yazmaz; var olan tanım ve değiştirilmiş bağlantılar korunur. sistem\ klasörü var olmalıdır (F1-17).
export async function milestoneTanimiKur(kok: string, ayar: KayitYazmaAyarlari & BakimAyari & { tarih?: Date } = {}): Promise<MilestoneKurulumSonucu> {
  const bakim = await bakimDenetimi(ayar)
  if (bakim !== null) return bakim
  const sistem = join(kok, 'sistem')
  if ((await readdir(sistem)).some((ad) => kayitAdiCoz(ad)?.bolum === MILESTONE_BOLUMU)) return { durum: 'zaten var' }
  const ad = await kayitYaz(
    sistem,
    { sema: VERI_SEMA_SURUMU, bolum: MILESTONE_BOLUMU, n: 1, dayanak: [], tarih: (ayar.tarih ?? new Date()).toISOString(), veri: VARSAYILAN_MILESTONE_TANIMI, degisenAlanlar: [] },
    ayar
  )
  return { durum: 'yazıldı', ad }
}

// F2-16f: Tanımın en son geçerli kaydı, adıyla (özet, hangi tanımla üretildiğini bu adla taşır).
export interface MilestoneTanimKaydi {
  ad: string
  tanim: MilestoneTanimi
  kayit?: Kayit // tanımın kaydı (F2-52: yerel kopyası için); varsayılan tanımda yok
}

// F2-48 (KP-124, BT-042): Ortak klasörde tanım kaydı yokken kullanılan program içindeki varsayılan tanımın adı. Kontrol
// Paneli tanımı yazınca ad değişir, özetler yeniden üretilir. Varsayılan tanım değişirse adındaki sürüm artırılır.
export const VARSAYILAN_MILESTONE_ADI = 'varsayilan_v1'

// Tanım kaydı yoksa varsayılan tanım; "yok" yalnızca klasör listesi başarıyla alındığında kabul edilir (TASARIM.md "İlk
// kurulum ve yarım kalan proje" 1). Tanım okunamazsa (liste alınamıyor, geçerli kayıt yok ya da içeriği tanım biçiminde
// değil) null döner; hata vermez.
export async function milestoneTanimKaydiniOku(kok: string): Promise<MilestoneTanimKaydi | null> {
  try {
    const adlar = await klasorListesi(kok, ['sistem'], { kesin: true })
    if (adlar === null || !adlar.some((ad) => kayitAdiCoz(ad)?.bolum === MILESTONE_BOLUMU)) return { ad: VARSAYILAN_MILESTONE_ADI, tanim: structuredClone(VARSAYILAN_MILESTONE_TANIMI) }
    const { esas } = await bolumuOku<MilestoneTanimi>(join(kok, 'sistem'), MILESTONE_BOLUMU, adlar)
    const t = esas?.kayit.veri
    return esas !== null && Array.isArray(t?.fazlar) && Array.isArray(t.adimlar) && t.adimlar.every((a) => Array.isArray(a?.gorevler)) ? { ad: esas.ad, tanim: t, kayit: esas.kayit } : null
  } catch {
    return null
  }
}
