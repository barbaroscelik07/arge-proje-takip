import type { ReactNode } from 'react'
import { BilgiIkonu, UyariIkonu } from './ikonlar'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export interface SeritEylemi {
  ad: string
  onSec: () => void
}

export interface UyariSeridiOzellikleri {
  // "bilgi": A4'teki camgöbeği not. "uyari": sarı zemin ve lacivert yazı (G3). Kırmızı şerit yoktur: iki şerit alt
  // alta gelince sarı ile kırmızı yan yana gelirdi (G2).
  tur: 'bilgi' | 'uyari'
  children: ReactNode
  // Şeridin sağındaki isteğe bağlı düğme, ör. "Yeniden dene"; birden çoksa dizi (F3-16a), ör. "Geri yükle" ve
  // "Projelere dön".
  eylem?: SeritEylemi | readonly SeritEylemi[]
}

export function UyariSeridi({ tur, children, eylem }: UyariSeridiOzellikleri) {
  const uyari = tur === 'uyari'
  const eylemler: readonly SeritEylemi[] = eylem === undefined ? [] : 'ad' in eylem ? [eylem] : eylem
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
      {eylemler.map((e) => (
        <button
          key={e.ad}
          type="button"
          onClick={e.onSec}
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
          {e.ad}
        </button>
      ))}
    </div>
  )
}
