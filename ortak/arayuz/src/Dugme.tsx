import type { CSSProperties, ReactNode } from 'react'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export interface DugmeOzellikleri {
  children: ReactNode
  onTikla: () => void
  ikon?: ReactNode
  // "ana": ekranın asıl işi (ör. Yeni Proje). Verilmezse beyaz düğme.
  tur?: 'ana' | 'ikincil'
  // Sayfanın üst alanındaki 42 px'lik düğme; verilmezse 36 px.
  buyuk?: boolean
  // Düğme bir bölümü açıp kapatıyorsa bölümün açık olup olmadığı.
  acik?: boolean
  odaklan?: boolean
  // Kapalı düğme soluktur; fareyle ve klavyeyle basılamaz (F2-11g).
  kapali?: boolean
}

const KAPALI_RENKLER: Readonly<Record<'ana' | 'ikincil', CSSProperties>> = {
  ana: { background: RENKLER.pasifFaz, color: RENKLER.yaziIkincil },
  ikincil: { color: RENKLER.soluk }
}

export function Dugme({ children, onTikla, ikon, tur = 'ikincil', buyuk = false, acik, odaklan, kapali = false }: DugmeOzellikleri) {
  const renkler: CSSProperties =
    tur === 'ana'
      ? { background: RENKLER.grafit, border: 'none', color: RENKLER.beyaz, fontWeight: YAZI_KALINLIGI.yariKalin }
      : { background: RENKLER.beyaz, border: `1px solid ${RENKLER.dugmeCizgisi}`, color: RENKLER.lacivert }
  return (
    <button
      type="button"
      disabled={kapali}
      aria-expanded={acik}
      autoFocus={odaklan}
      data-odaklan={odaklan}
      onClick={onTikla}
      style={{
        height: buyuk ? 42 : 36,
        padding: tur === 'ana' && buyuk ? '0 18px' : '0 14px',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        borderRadius: buyuk ? 10 : 9,
        font: 'inherit',
        fontSize: buyuk ? YAZI_BOYUTU.govde : YAZI_BOYUTU.yardimci,
        whiteSpace: 'nowrap',
        cursor: kapali ? 'default' : 'pointer',
        ...renkler,
        ...(kapali ? KAPALI_RENKLER[tur] : {})
      }}
    >
      {ikon}
      {children}
    </button>
  )
}
