import type { ProjeGorevleriVerisi } from './yeniProje'

// F2-18: Proje ilerlemesi (TASARIM.md "Hesaplar"; DENETIM E2, E7).
// - Proje ilerlemesi = tamamlanan görev / uygulanabilir görev. "Uygulanamaz" görevler hesaba girmez (E2).
// - Uygulanabilir görev yoksa ilerleme %100 değil "—" gösterilir: oran ve yüzde null döner (E7).
// - Grup başlıkları görev sayılmaz: yalnızca görevler sayılır; gruplar ayrı tutulur.
// - Grup başına tamamlanan / uygulanabilir ve uygulanamaz sayısı.
// Görev durumları (F2-17a; TASARIM.md "Proje kartında ekleme, silme ve menüler" 13). Beklemede görev, tamamlanmamış
// uygulanabilir görev sayılır. Durumu girilmemiş görev Başlamadı sayılır.

export const GOREV_DURUMLARI = ['Başlamadı', 'Devam ediyor', 'Beklemede', 'Tamamlandı', 'Uygulanamaz'] as const
export type GorevDurumu = (typeof GOREV_DURUMLARI)[number]

export interface IlerlemeSayilari {
  tamamlanan: number
  uygulanabilir: number
  uygulanamaz: number
  oran: number | null // 0–1; uygulanabilir görev yoksa null ("—")
  yuzde: number | null // en yakın tam sayıya yuvarlanır; bütün görevler tamamlanmadan 100 gösterilmez
}

export interface GrupIlerlemesi extends IlerlemeSayilari {
  kimlik: string
  no: number
  ad: string
}

export interface ProjeIlerlemesi extends IlerlemeSayilari {
  gruplar: GrupIlerlemesi[]
}

export function gorevDurumu(gorev: unknown): GorevDurumu {
  const d = (gorev as { durum?: unknown } | null)?.durum
  return (GOREV_DURUMLARI as readonly unknown[]).includes(d) ? (d as GorevDurumu) : 'Başlamadı'
}

// Tamamlanan / uygulanabilir oranı ve yüzdesi (F2-19'da Milestone'lar için de kullanılır).
export function oranVeYuzde(tamamlanan: number, uygulanabilir: number): { oran: number | null; yuzde: number | null } {
  if (uygulanabilir === 0) return { oran: null, yuzde: null }
  const yuzde = Math.round((tamamlanan * 100) / uygulanabilir) // F4-14: önce çarpılır; tam yarım (23 / 40 = %57,5) hep yukarı yuvarlanır
  return { oran: tamamlanan / uygulanabilir, yuzde: yuzde === 100 && tamamlanan < uygulanabilir ? 99 : yuzde }
}

function say(gorevler: unknown[]): IlerlemeSayilari {
  let tamamlanan = 0
  let uygulanamaz = 0
  for (const g of gorevler) {
    const d = gorevDurumu(g)
    if (d === 'Uygulanamaz') uygulanamaz++
    else if (d === 'Tamamlandı') tamamlanan++
  }
  const uygulanabilir = gorevler.length - uygulanamaz
  return { tamamlanan, uygulanabilir, uygulanamaz, ...oranVeYuzde(tamamlanan, uygulanabilir) }
}

const nesne = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {})

export function projeIlerlemesi(veri: Partial<ProjeGorevleriVerisi> | null | undefined): ProjeIlerlemesi {
  const gorevler = Object.values(nesne(veri?.gorevler))
  const gruplar = nesne(veri?.gruplar) as Record<string, { no?: unknown; ad?: unknown }>
  const sira = Array.isArray(veri?.grupSirasi) ? veri.grupSirasi.filter((k) => k in gruplar) : []
  const kimlikler = [...new Set([...sira, ...Object.keys(gruplar).sort()])]
  return {
    ...say(gorevler),
    gruplar: kimlikler
      .filter((k) => typeof gruplar[k]?.no === 'number')
      .map((k) => {
        const no = gruplar[k].no as number
        return { kimlik: k, no, ad: typeof gruplar[k].ad === 'string' ? (gruplar[k].ad as string) : '', ...say(gorevler.filter((g) => (g as { grup?: unknown })?.grup === no)) }
      })
  }
}
