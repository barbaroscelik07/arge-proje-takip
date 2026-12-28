import { useState, type ReactNode } from 'react'
import { tarihYaz } from './bicim'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

// Bütün projeleri gösteren listelerin ortak hücreleri (F6-01, F6-02).

const ALT = { fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.normal, color: RENKLER.yaziIkincil } as const

export interface IkiSatirOzellikleri {
  ust: string
  alt?: ReactNode // altındaki gri yazı, ör. proje ya da görev grubu
  // Verilirse üstteki yazı düğmedir, ör. projede o görevi açar.
  onTikla?: () => void
  // Tablodaki öteki satırların düğmeleri Tab sırasına girmesin; Tablo'nun "hucre" işlevine verdiği "etkin" ile kullanılır.
  sekmeDisi?: boolean
  // Üstteki yazı kalın değildir, ör. sıradaki görev.
  ince?: boolean
}

// Üstte ad, altında gri ikinci satır.
export function IkiSatir({ ust, alt, onTikla, sekmeDisi = false, ince = false }: IkiSatirOzellikleri) {
  const [uzerinde, setUzerinde] = useState(false)
  const kalinlik = ince ? YAZI_KALINLIGI.normal : YAZI_KALINLIGI.yariKalin
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, overflowWrap: 'anywhere' }}>
      {onTikla ? (
        <button
          type="button"
          tabIndex={sekmeDisi ? -1 : undefined}
          onClick={onTikla}
          onMouseEnter={() => setUzerinde(true)}
          onMouseLeave={() => setUzerinde(false)}
          style={{ padding: 0, border: 'none', background: 'transparent', font: 'inherit', fontWeight: kalinlik, color: 'inherit', textAlign: 'left', textDecoration: uzerinde ? 'underline' : 'none', overflowWrap: 'inherit', cursor: 'pointer' }}
        >
          {ust}
        </button>
      ) : (
        <span style={{ fontWeight: kalinlik }}>{ust}</span>
      )}
      {alt !== undefined && alt !== '' && <span style={ALT}>{alt}</span>}
    </div>
  )
}

export interface TarihHucresiOzellikleri {
  tarih: string | null // "YYYY-AA-GG"; null: "—"
  // Günü geçti: tarih kırmızıdır. Sarı durum etiketinin bitişiğindeki sütunda kullanılmaz (G2).
  gecikti?: boolean
  alt?: string // ör. "yarın", "41 gün gecikti"
}

export function TarihHucresi({ tarih, gecikti = false, alt }: TarihHucresiOzellikleri) {
  if (tarih === null) return <span style={{ color: RENKLER.yaziIkincil }}>—</span>
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
      <span style={gecikti ? { fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.gecikmeKirmizi } : undefined}>{tarihYaz(tarih)}</span>
      {alt !== undefined && <span style={ALT}>{alt}</span>}
    </div>
  )
}
