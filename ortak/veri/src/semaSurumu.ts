import type { BolumOkumaSonucu } from './bolumOkuma'
import { VERI_SEMA_SURUMU } from './kayitDosyasi'

// F1-13: Şema sürümü (TASARIM.md "Ek kararlar" → Veri sürümü; "Güncelleme" 3). Bir bölümün şeması, geçerli kayıtlarındaki
// en yüksek şema sürümüdür: daha yeni bir program bölüme tek bir kayıt bile yazdıysa bölüm yeni şemalıdır. Program
// kendisinden yeni şemalı bir bölüme yazmaz (kayıt, birleştirme, geçmiş, temizlik) ve "güncelleme gerekiyor" sonucunu
// döndürür. Okuma engellenmez.

export interface GuncellemeGerekiyor {
  durum: 'güncelleme gerekiyor'
  bolum: string
  bolumSemasi: number // bölümdeki en yüksek şema sürümü
  programSemasi: number
}

export function bolumSemasi(sonuc: BolumOkumaSonucu): number {
  return Math.max(0, ...[...sonuc.kayitlar.values()].map((o) => o.kayit.sema))
}

// F1-15: Dönüşüm yedekleri. Bölümün şemasından eski her şema sürümünün en yüksek n'li kaydı, o şemadan yapılan
// dönüşümden önceki son kayıttır (yedek). Dönüşümden sonra eski şemayla yazılamadığı için (F1-13) bu kural, dönüşüm
// kaydı temizlikte silinse bile yedeği bulmaya yeter. Ayrı yedek dosyası yazılmaz. Aynı en yüksek n'de birden çok
// kayıt varsa hepsi yedek sayılır.
export function donusumYedekleri(sonuc: BolumOkumaSonucu): string[] {
  const sema = bolumSemasi(sonuc)
  const enYuksek = new Map<number, number>() // eski şema → en yüksek n
  for (const o of sonuc.kayitlar.values()) {
    if (o.kayit.sema < sema) enYuksek.set(o.kayit.sema, Math.max(enYuksek.get(o.kayit.sema) ?? 0, o.kayit.n))
  }
  return [...sonuc.kayitlar.values()]
    .filter((o) => o.kayit.sema < sema && o.kayit.n === enYuksek.get(o.kayit.sema))
    .map((o) => o.ad)
    .sort()
}

// Bölüme yazılabiliyorsa null, yazılamıyorsa "güncelleme gerekiyor" sonucunu döndürür.
export function semaDenetimi(sonuc: BolumOkumaSonucu, programSemasi: number = VERI_SEMA_SURUMU): GuncellemeGerekiyor | null {
  const sema = bolumSemasi(sonuc)
  return sema > programSemasi ? { durum: 'güncelleme gerekiyor', bolum: sonuc.bolum, bolumSemasi: sema, programSemasi } : null
}
