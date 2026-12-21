import type { CSSProperties } from 'react'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

// 1 en yüksek; null "Belirlenmedi" (TASARIM.md "Proje durumları, öncelik ve menü").
export const ONCELIKLER = [1, 2, 3, 4, 5] as const
export type Oncelik = (typeof ONCELIKLER)[number] | null

export interface OncelikIsaretiOzellikleri {
  oncelik: Oncelik
  // Proje kartının üst bölümündeki "Öncelik 1" yazımı; verilmezse tablodaki gibi yalnızca değer görünür.
  uzun?: boolean
  // İptal edilmiş projede rozet gri olur (öncelik 1'de de).
  soluk?: boolean
}

// Öncelik renk taşımaz: grafit çerçeveli rozettir, yalnızca öncelik 1 dolu grafittir. Böylece sarı "Beklemede"
// etiketinin yanında da durabilir (G2).
export function OncelikIsareti({ oncelik, uzun = false, soluk = false }: OncelikIsaretiOzellikleri) {
  const deger = oncelik === null ? 'Belirlenmedi' : String(oncelik)
  const ad = oncelik === null ? 'Öncelik belirlenmedi' : `Öncelik ${oncelik}`
  const renkler: CSSProperties = soluk
    ? { border: `1.5px solid ${RENKLER.soluk}`, color: RENKLER.yaziIkincil }
    : { border: `1.5px solid ${RENKLER.grafit}`, ...(oncelik === 1 ? { background: RENKLER.grafit, color: RENKLER.beyaz } : { color: RENKLER.grafit }) }
  return (
    <span
      title={uzun ? undefined : ad}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxSizing: 'border-box',
        ...(uzun ? { padding: '3px 9px' } : { minWidth: 28, height: 24, padding: oncelik === null ? '0 8px' : 0 }),
        borderRadius: 6,
        fontSize: YAZI_BOYUTU.kucuk,
        fontWeight: YAZI_KALINLIGI.kalin,
        whiteSpace: 'nowrap',
        ...renkler
      }}
    >
      {uzun ? ad : deger}
    </span>
  )
}
