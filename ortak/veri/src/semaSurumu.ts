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

// Bölüme yazılabiliyorsa null, yazılamıyorsa "güncelleme gerekiyor" sonucunu döndürür.
export function semaDenetimi(sonuc: BolumOkumaSonucu, programSemasi: number = VERI_SEMA_SURUMU): GuncellemeGerekiyor | null {
  const sema = bolumSemasi(sonuc)
  return sema > programSemasi ? { durum: 'güncelleme gerekiyor', bolum: sonuc.bolum, bolumSemasi: sema, programSemasi } : null
}
