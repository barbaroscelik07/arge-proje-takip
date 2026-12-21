import type { ReactNode } from 'react'
import { BilgiIkonu, UyariIkonu } from './ikonlar'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export interface UyariSeridiOzellikleri {
  // "bilgi": A4'teki camgöbeği not. "uyari": sarı zemin ve lacivert yazı (G3). Kırmızı şerit yoktur: iki şerit alt
  // alta gelince sarı ile kırmızı yan yana gelirdi (G2).
  tur: 'bilgi' | 'uyari'
  children: ReactNode
  // Şeridin sağındaki isteğe bağlı düğme, ör. "Yeniden dene".
  eylem?: { ad: string; onSec: () => void }
}

export function UyariSeridi({ tur, children, eylem }: UyariSeridiOzellikleri) {
  const uyari = tur === 'uyari'
  return (
    <div
      role={uyari ? 'alert' : 'note'}
      style={{
        display: 'flex',
        gap: 10,
        alignItems: 'flex-start',
        padding: '12px 16px',
        borderRadius: 12,
        background: uyari ? RENKLER.sariZemin : RENKLER.vurguZemini,
        color: uyari ? RENKLER.lacivert : RENKLER.vurguYazisi,
        boxShadow: uyari ? `inset 0 0 0 1px ${RENKLER.sariCizgi}` : undefined,
        fontSize: YAZI_BOYUTU.yardimci,
        lineHeight: 1.5
      }}
    >
      {uyari ? <UyariIkonu /> : <BilgiIkonu />}
      <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
      {eylem && (
        <button
          type="button"
          onClick={eylem.onSec}
          style={{
            padding: 0,
            border: 'none',
            background: 'transparent',
            font: 'inherit',
            fontWeight: YAZI_KALINLIGI.yariKalin,
            color: 'inherit',
            textDecoration: 'underline',
            whiteSpace: 'nowrap',
            cursor: 'pointer'
          }}
        >
          {eylem.ad}
        </button>
      )}
    </div>
  )
}
