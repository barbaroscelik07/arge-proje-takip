import { ONCELIKLER, PROJE_DURUMLARI } from '@arge/arayuz'
import type { FiltreSecenekleri } from '../../kopru'
import { BELIRLENMEDI, type ProjeSatiri } from './projelerListesi'

// F2-27: Projeler tablosunun filtresi (BT-030, BT-031). Bir ölçütte birden fazla değer seçilirse biri yeter; seçim
// yapılan ölçütlerin hepsi sağlanmalıdır. Sorumlu ölçütü üç rolde de arar.
export const OLCUTLER = ['Durum', 'Öncelik', 'Tür', 'Sorumlu'] as const
export type Olcut = (typeof OLCUTLER)[number]
export type Filtre = Readonly<Record<Olcut, readonly string[]>>
export const BOS_SECENEKLER: FiltreSecenekleri = { turler: [], kisiler: [], roller: { formulasyon_sorumlusu: [], analitik_sorumlusu: [], analist: [] } }
export const BOS_FILTRE: Filtre = { Durum: [], Öncelik: [], Tür: [], Sorumlu: [] }

const sorumlular = (s: ProjeSatiri): string[] => [s.formulasyon, s.analitik, s.analist].filter((k) => k !== '')

const DEGERLER: Record<Olcut, (s: ProjeSatiri) => string[]> = {
  Durum: (s) => (s.durum === null ? [] : [s.durum]),
  Öncelik: (s) => (s.ozetVar ? [s.oncelik === null ? BELIRLENMEDI : String(s.oncelik)] : []),
  Tür: (s) => (s.tur === '' ? [] : [s.tur]),
  Sorumlu: sorumlular
}

export function filtrele(satirlar: readonly ProjeSatiri[], filtre: Filtre): ProjeSatiri[] {
  return satirlar.filter((s) => OLCUTLER.every((o) => filtre[o].length === 0 || DEGERLER[o](s).some((d) => filtre[o].includes(d))))
}

const tekil = (d: string[]): string[] => [...new Set(d)]
const alfabetik = (d: string[]): string[] => tekil(d).sort((a, b) => a.localeCompare(b, 'tr-TR'))

// F4-25: Listedeki türler, ardından projelerde kullanılan ötekiler.
export const turListesi = (satirlar: readonly ProjeSatiri[], s: FiltreSecenekleri): string[] => tekil([...s.turler, ...alfabetik(satirlar.flatMap(DEGERLER.Tür))])

// Seçenekler: Tür'de önce listedekiler, sonra projelerde yazılmış ötekiler; Sorumlu'da kişi listesi ve özetlerdeki adlar.
export function filtreListeleri(satirlar: readonly ProjeSatiri[], s: FiltreSecenekleri): Record<Olcut, string[]> {
  return {
    Durum: Object.keys(PROJE_DURUMLARI),
    Öncelik: [...ONCELIKLER.map(String), BELIRLENMEDI],
    Tür: turListesi(satirlar, s),
    Sorumlu: alfabetik([...s.kisiler, ...satirlar.flatMap(sorumlular)])
  }
}
