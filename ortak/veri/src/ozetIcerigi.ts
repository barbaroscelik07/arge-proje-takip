import { bilgiAlaniDegeri } from './bilgiBolumleri'
import { COP_BOLUMU, copDurumu, copTarihi } from './copKutusu'
import { projeIlerlemesi } from './ilerleme'
import { milestoneHesabi } from './milestoneHesabi'
import type { MilestoneTanimi, MilestoneTanimKaydi } from './milestoneTanimi'
import type { ProjeOkumaSonucu } from './projeOkuma'
import type { OzetUretici } from './projeOzeti'
import { etkinMaddeleriOku } from './siparis'
import type { ProjeGorevleriVerisi } from './yeniProje'

// F2-20: Özetin içeriği: Projeler tablosunun sütunları. Ürün adı, farmasötik form, durum, öncelik, Formülasyon ve
// Analitik sorumlusu ve hedef bitiş genel bölümünden (Bilgiler › Genel Proje Bilgileri ve Proje Sorumluları; F2-12),
// genel ilerleme F2-18'in, PM ilerlemesi F2-19'un işleviyle hesaplanır. Özet proje verisinden üretilir (F1-19); hangi
// şemayla üretildiği kaydın "sema" alanındadır (projeOzeti.ts).
// F2-20a: Analist ve Proje türü de genel bölümünden, etkin madde adları etkin_madde bölümünden (API adı) gelir. Bu
// dosyadaki içerik değişince OZET_SEMA_SURUMU artar.

export interface OzetIlerlemesi {
  tamamlanan: number
  uygulanabilir: number
  yuzde: number | null // uygulanabilir yoksa null ("—")
}

export interface ProjeOzeti {
  urun_adi: unknown
  farmasotik_form: unknown
  etkin_maddeler: string[] // API adları, sekmedeki sırayla; adı yazılmamış etkin madde atlanır
  durum: unknown
  oncelik: unknown
  proje_turu: unknown
  genel_ilerleme: OzetIlerlemesi
  pm_ilerlemesi: OzetIlerlemesi | null // Milestone tanımı okunamadıysa null
  formulasyon_sorumlusu: unknown
  analitik_sorumlusu: unknown
  analist: unknown
  hedef_bitis_tarihi: unknown
  copte: string | null // F3-23: çöp kutusundaysa taşındığı zaman (ISO 8601)
}

// Etkin Madde sekmesindeki API adları, sekmedeki sırayla (boş ad atlanır).
export function etkinMaddeAdlari(veri: unknown): string[] {
  return etkinMaddeleriOku(veri)
    .map((m) => m.alanListesi.find((a) => a.kimlik === 'api_adi')?.deger)
    .filter((ad): ad is string => typeof ad === 'string' && ad.trim() !== '')
    .map((ad) => ad.trim())
}

export function projeOzetiIcerigi(proje: ProjeOkumaSonucu, milestone: MilestoneTanimi | null): ProjeOzeti {
  const veriler = Object.fromEntries([...proje.bolumler].map(([bolum, b]) => [bolum, b.esas?.kayit.veri]))
  return ozetAlanlari({ ...veriler, [COP_BOLUMU]: { cop: copDurumu(proje.bolumler.get(COP_BOLUMU)) } }, milestone)
}

// F2-61: Bölümün verisinde değişen yolun (farkliAlanlar) etkilediği özet alanları.
export function etkilenenOzetAlanlari(bolum: string, yol: string): (keyof ProjeOzeti)[] {
  if (bolum === 'etkin_madde') return ['etkin_maddeler']
  if (bolum === COP_BOLUMU) return ['copte']
  if (bolum === 'gorevler') return ['genel_ilerleme', 'pm_ilerlemesi']
  const alan = bolum === 'genel' ? /^bilgiBolumleri\.(?:genel|sorumlular)\.alanlar\.(\w+)\.deger$/.exec(yol)?.[1] : undefined
  return alan !== undefined && Object.hasOwn(BOS_OZET, alan) ? [alan as keyof ProjeOzeti] : []
}

// Bölüm verilerinden özet alanları (bölüm → verisi); verilmeyen bölümün alanları boştur.
export function ozetAlanlari(veriler: Record<string, unknown>, milestone: MilestoneTanimi | null): ProjeOzeti {
  const { genel } = veriler
  const gorevler = veriler.gorevler as Partial<ProjeGorevleriVerisi> | undefined
  const ilerleme = projeIlerlemesi(gorevler)
  // PM ilerlemesi bugünün tarihine bağlı değildir (gecikme işareti özete girmez).
  const pm = milestone === null ? null : milestoneHesabi(milestone, gorevler, '')
  return {
    urun_adi: bilgiAlaniDegeri(genel, 'genel', 'urun_adi'),
    farmasotik_form: bilgiAlaniDegeri(genel, 'genel', 'farmasotik_form'),
    etkin_maddeler: etkinMaddeAdlari(veriler.etkin_madde),
    durum: bilgiAlaniDegeri(genel, 'genel', 'durum'),
    oncelik: bilgiAlaniDegeri(genel, 'genel', 'oncelik'),
    proje_turu: bilgiAlaniDegeri(genel, 'genel', 'proje_turu'),
    genel_ilerleme: { tamamlanan: ilerleme.tamamlanan, uygulanabilir: ilerleme.uygulanabilir, yuzde: ilerleme.yuzde },
    pm_ilerlemesi: pm === null ? null : { tamamlanan: pm.tamamlanan, uygulanabilir: pm.uygulanabilir, yuzde: pm.yuzde },
    formulasyon_sorumlusu: bilgiAlaniDegeri(genel, 'sorumlular', 'formulasyon_sorumlusu'),
    analitik_sorumlusu: bilgiAlaniDegeri(genel, 'sorumlular', 'analitik_sorumlusu'),
    analist: bilgiAlaniDegeri(genel, 'sorumlular', 'analist'),
    hedef_bitis_tarihi: bilgiAlaniDegeri(genel, 'genel', 'hedef_bitis_tarihi'),
    copte: copTarihi(veriler[COP_BOLUMU])
  }
}

const BOS_OZET = ozetAlanlari({}, null)

// ozetiGuncelle ve guncelOzetiOku'ya verilecek üretici. Milestone tanımı sistem\ altından okunur
// (milestoneTanimKaydiniOku); okunamadıysa null verilir. F2-16f: Üretici, kullandığı tanım kaydının adını da taşır; özet
// kaydına bu ad yazılır.
export function projeOzetiUreticisi(milestone: MilestoneTanimKaydi | null): OzetUretici {
  return Object.assign((proje: ProjeOkumaSonucu) => projeOzetiIcerigi(proje, milestone?.tanim ?? null), { milestone: milestone?.ad ?? null })
}
