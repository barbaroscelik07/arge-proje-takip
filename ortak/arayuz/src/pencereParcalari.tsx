import type { CSSProperties } from 'react'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'
import { GIRIS_STILI } from './YaziliGiris'

// Pencerelerdeki kutuların ortak görünüşü (A4 "Doküman ekle", "Tablo ekle").
export const KUTU: CSSProperties = { ...GIRIS_STILI, height: 40, padding: '0 12px', border: `1px solid ${RENKLER.dugmeCizgisi}`, borderRadius: 9, outline: undefined }
export const ETIKET: CSSProperties = { fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.orta, color: RENKLER.yaziIkincil }
export const DIKEY: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6 }

export function Yildiz() {
  return (
    <span title="Zorunlu alan" style={{ color: RENKLER.baglanti }}>
      {' *'}
    </span>
  )
}
