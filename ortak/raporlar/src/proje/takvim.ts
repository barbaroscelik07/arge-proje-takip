import type { KartGorevi } from '../../../veri/src/index.js'

// F4-05: Görevler sayfasının takvimi (TASARIM.md "Proje Raporu" 2). Her ay iki sütundur: 1–15 ve 16–ay sonu.

export const AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara']

export type TakvimRengi = 'planlanan' | 'gerceklesen' | null

export interface Takvim {
  aylar: Array<{ yil: number; ay: number }> // ay: 1–12
  bugun: number | null // bugünün sütunu (0'dan); aralıkta değilse null
  boya: (g: KartGorevi) => TakvimRengi[] // sütun başına
}

// Yanlış yazılmış bir yıl (ör. 2206) binlerce sütun açmasın: bugünden bu kadar uzak tarih aralığa girmez.
const EN_COK_YIL = 10

const sutunNo = (iso: string): number => (Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1) * 2 + (Number(iso.slice(8, 10)) > 15 ? 1 : 0)

// Başlamış ama bitmemiş görev: gerçekleşen çubuğu bugüne kadardır.
const suruyor = (g: KartGorevi): boolean => g.durum !== 'Tamamlandı' && g.durum !== 'Uygulanamaz' && g.gerceklesenBaslangic !== null && g.gerceklesenBitis === null

const planlanan = (g: KartGorevi): [string, string] | null => {
  const [a, b] = [g.planlananBaslangic.tarih, g.planlananBitis.tarih]
  return a === null && b === null ? null : [a ?? b!, b ?? a!]
}
const gerceklesen = (g: KartGorevi, bugun: string): [string, string] | null => {
  const [a, b] = [g.gerceklesenBaslangic, g.gerceklesenBitis]
  if (suruyor(g)) return a! <= bugun ? [a!, bugun] : null
  return a === null && b === null ? null : [a ?? b!, b ?? a!]
}

export function takvim(gorevler: readonly KartGorevi[], bugun: string): Takvim {
  const uygulanabilir = gorevler.filter((g) => g.durum !== 'Uygulanamaz')
  const yil = Number(bugun.slice(0, 4))
  const sutunlar = uygulanabilir
    .flatMap((g) => [...(planlanan(g) ?? []), ...(gerceklesen(g, bugun) ?? [])])
    .filter((t) => Math.abs(Number(t.slice(0, 4)) - yil) <= EN_COK_YIL)
    .map(sutunNo)
  if (sutunlar.length === 0) return { aylar: [], bugun: null, boya: () => [] }
  const ilk = Math.floor(Math.min(...sutunlar) / 2) * 2
  const sayi = Math.floor(Math.max(...sutunlar) / 2) * 2 + 2 - ilk
  const b = sutunNo(bugun) - ilk
  return {
    aylar: Array.from({ length: sayi / 2 }, (_, i) => ({ yil: Math.floor((ilk / 2 + i) / 12), ay: ((ilk / 2 + i) % 12) + 1 })),
    bugun: b >= 0 && b < sayi ? b : null,
    boya: (g) => {
      const renkler: TakvimRengi[] = Array<TakvimRengi>(sayi).fill(null)
      if (g.durum === 'Uygulanamaz') return renkler
      const sur = (aralik: [string, string] | null, renk: TakvimRengi) => {
        if (aralik) for (let i = Math.max(0, sutunNo(aralik[0]) - ilk); i <= Math.min(sayi - 1, sutunNo(aralik[1]) - ilk); i++) renkler[i] = renk
      }
      sur(planlanan(g), 'planlanan')
      sur(gerceklesen(g, bugun), 'gerceklesen') // üstte
      return renkler
    }
  }
}
