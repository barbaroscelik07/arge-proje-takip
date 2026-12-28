import type { KartGorevi } from '../../../veri/src/index.js'

// F4-05, F4-36: Görevler sayfasının takvimi (TASARIM.md "Proje Raporu" 2 ve E 4, 22). Her ay iki sütundur: 1–15 ve 16–ay
// sonu. Burada yalnızca ayların aralığı bulunur; boyamayı Excel'in koşullu biçimleri yapar (gorevler.ts), tarih değişince
// kendiliğinden yenilenir.

export const AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara']

export interface TakvimAyi { yil: number; ay: number } // ay: 1–12

const EK_AY = 6 // son tarihten sonra
const TARIHSIZ_AY = 12 // hiç tarihi olmayan projede
// Yanlış yazılmış bir yıl (ör. 2206) binlerce sütun açmasın: bugünden bu kadar uzak tarih aralığa girmez.
const EN_COK_YIL = 10

const ayNo = (iso: string): number => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1

export function takvimAylari(gorevler: readonly KartGorevi[], bugun: string, projeBaslangici: string | null): TakvimAyi[] {
  const yakin = (t: string | null): t is string => t !== null && Math.abs(Number(t.slice(0, 4)) - Number(bugun.slice(0, 4))) <= EN_COK_YIL
  const aylar = gorevler
    .filter((g) => g.durum !== 'Uygulanamaz')
    .flatMap((g) => [g.planlananBaslangic.tarih, g.planlananBitis.tarih, g.gerceklesenBaslangic, g.gerceklesenBitis,
      // Başlamış ama bitmemiş görevin çubuğu bugüne kadardır.
      g.durum !== 'Tamamlandı' && g.gerceklesenBaslangic !== null && g.gerceklesenBitis === null ? bugun : null])
    .filter(yakin)
    .map(ayNo)
  const ilk = aylar.length > 0 ? Math.min(...aylar) : ayNo(yakin(projeBaslangici) ? projeBaslangici : bugun)
  const sayi = aylar.length > 0 ? Math.max(...aylar) - ilk + 1 + EK_AY : TARIHSIZ_AY
  return Array.from({ length: sayi }, (_, i) => ({ yil: Math.floor((ilk + i) / 12), ay: ((ilk + i) % 12) + 1 }))
}
