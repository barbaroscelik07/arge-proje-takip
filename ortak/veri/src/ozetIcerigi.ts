import { projeIlerlemesi } from './ilerleme'
import { milestoneHesabi } from './milestoneHesabi'
import type { MilestoneTanimi } from './milestoneTanimi'
import type { ProjeOkumaSonucu } from './projeOkuma'
import type { OzetUretici } from './projeOzeti'
import type { ProjeGorevleriVerisi } from './yeniProje'

// F2-20: Özetin içeriği: Projeler tablosunun sütunları. Ürün adı, farmasötik form, durum, öncelik, Formülasyon ve
// Analitik sorumlusu ve hedef bitiş genel bölümünden (Bilgiler › Genel Proje Bilgileri ve Proje Sorumluları; F2-12),
// genel ilerleme F2-18'in, PM ilerlemesi F2-19'un işleviyle hesaplanır. Özet proje verisinden üretilir (F1-19); hangi
// şemayla üretildiği kaydın "sema" alanındadır (projeOzeti.ts).

export interface OzetIlerlemesi {
  tamamlanan: number
  uygulanabilir: number
  yuzde: number | null // uygulanabilir yoksa null ("—")
}

export interface ProjeOzeti {
  urun_adi: unknown
  farmasotik_form: unknown
  durum: unknown
  oncelik: unknown
  genel_ilerleme: OzetIlerlemesi
  pm_ilerlemesi: OzetIlerlemesi | null // Milestone tanımı okunamadıysa null
  formulasyon_sorumlusu: unknown
  analitik_sorumlusu: unknown
  hedef_bitis_tarihi: unknown
}

const nesne = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {})

// genel verisinde bir Bilgiler alanının değeri (yoksa null).
function alanDegeri(genel: unknown, bolum: string, alan: string): unknown {
  return nesne(nesne(nesne(nesne(nesne(genel).bilgiBolumleri)[bolum]).alanlar)[alan]).deger ?? null
}

export function projeOzetiIcerigi(proje: ProjeOkumaSonucu, milestone: MilestoneTanimi | null): ProjeOzeti {
  const genel = proje.bolumler.get('genel')?.esas?.kayit.veri
  const gorevler = proje.bolumler.get('gorevler')?.esas?.kayit.veri as Partial<ProjeGorevleriVerisi> | undefined
  const ilerleme = projeIlerlemesi(gorevler)
  // PM ilerlemesi bugünün tarihine bağlı değildir (gecikme işareti özete girmez).
  const pm = milestone === null ? null : milestoneHesabi(milestone, gorevler, '')
  return {
    urun_adi: alanDegeri(genel, 'genel', 'urun_adi'),
    farmasotik_form: alanDegeri(genel, 'genel', 'farmasotik_form'),
    durum: alanDegeri(genel, 'genel', 'durum'),
    oncelik: alanDegeri(genel, 'genel', 'oncelik'),
    genel_ilerleme: { tamamlanan: ilerleme.tamamlanan, uygulanabilir: ilerleme.uygulanabilir, yuzde: ilerleme.yuzde },
    pm_ilerlemesi: pm === null ? null : { tamamlanan: pm.tamamlanan, uygulanabilir: pm.uygulanabilir, yuzde: pm.yuzde },
    formulasyon_sorumlusu: alanDegeri(genel, 'sorumlular', 'formulasyon_sorumlusu'),
    analitik_sorumlusu: alanDegeri(genel, 'sorumlular', 'analitik_sorumlusu'),
    hedef_bitis_tarihi: alanDegeri(genel, 'genel', 'hedef_bitis_tarihi')
  }
}

// ozetiGuncelle ve guncelOzetiOku'ya verilecek üretici. Milestone tanımı sistem\ altından okunur (milestoneTanimiOku).
export function projeOzetiUreticisi(milestone: MilestoneTanimi | null): OzetUretici {
  return (proje) => projeOzetiIcerigi(proje, milestone)
}
