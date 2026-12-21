import { useState, type CSSProperties, type ReactNode } from 'react'
import { AgDurumu, type AgDurumuBilgisi } from './AgDurumu'
import { SagOkIkonu, SolOkIkonu } from './ikonlar'
import { Imza } from './Imza'
import { Logo } from './Logo'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export interface MenuGirisi {
  kimlik: string
  ad: string
  ikon: ReactNode
}

export interface KenarMenuOzellikleri {
  girisler: readonly MenuGirisi[]
  secili: string
  onSec: (kimlik: string) => void
  // İmzanın üstündeki ağ durumu satırı (F2-08); verilmezse görünmez.
  agDurumu?: AgDurumuBilgisi
}

const ACIK_GENISLIK = 248
const KAPALI_GENISLIK = 72

const DUGME: CSSProperties = {
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  border: 'none',
  borderRadius: 10,
  background: 'transparent',
  color: RENKLER.menuYazisi,
  font: 'inherit',
  fontSize: YAZI_BOYUTU.govde,
  textAlign: 'left',
  cursor: 'pointer'
}

// Kenar menü (A4). Girişleri program verir. Kapalıyken dar bir şerit kalır: girişlerin yalnızca ikonu görünür (adı
// ipucunda ve ekran okuyucuda durur), imza dikey ama yine tek satırda görünür (G4). Kapalı hali tasarım sayfasında
// çizili değildir.
export function KenarMenu({ girisler, secili, onSec, agDurumu }: KenarMenuOzellikleri) {
  const [acik, setAcik] = useState(true)
  const dugmeStili = (seciliMi: boolean): CSSProperties => ({
    ...DUGME,
    justifyContent: acik ? 'flex-start' : 'center',
    // Seçili girişte soldaki 4 px'lik çizgi ve 12 px aralık, öteki girişlerdeki boşluğun yerini alır.
    padding: !acik ? '11px 0' : seciliMi ? '11px 12px' : '11px 12px 11px 28px',
    ...(seciliMi ? { background: RENKLER.menuSecili, color: RENKLER.beyaz, fontWeight: YAZI_KALINLIGI.yariKalin } : {})
  })
  const gecisAdi = acik ? 'Menüyü kapat' : 'Menüyü aç'

  return (
    <nav
      aria-label="Ana menü"
      style={{
        flex: `0 0 ${acik ? ACIK_GENISLIK : KAPALI_GENISLIK}px`,
        boxSizing: 'border-box',
        background: RENKLER.grafit,
        color: RENKLER.beyaz,
        display: 'flex',
        flexDirection: 'column',
        gap: 28,
        padding: acik ? '24px 16px' : '24px 12px'
      }}
    >
      {acik && (
        <div style={{ margin: '0 8px' }}>
          <Logo />
        </div>
      )}
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {girisler.map(({ kimlik, ad, ikon }) => {
          const seciliMi = kimlik === secili
          return (
            <li key={kimlik}>
              <button
                type="button"
                aria-current={seciliMi ? 'page' : undefined}
                aria-label={acik ? undefined : ad}
                title={acik ? undefined : ad}
                onClick={() => onSec(kimlik)}
                style={dugmeStili(seciliMi)}
              >
                {acik && seciliMi && (
                  <span style={{ width: 4, height: 20, borderRadius: 2, background: RENKLER.camgobegi }} />
                )}
                {ikon}
                {acik && ad}
              </button>
            </li>
          )
        })}
      </ul>
      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <button
          type="button"
          aria-expanded={acik}
          aria-label={acik ? undefined : gecisAdi}
          title={acik ? undefined : gecisAdi}
          onClick={() => setAcik(!acik)}
          style={dugmeStili(false)}
        >
          {acik ? <SolOkIkonu /> : <SagOkIkonu />}
          {acik && gecisAdi}
        </button>
        {agDurumu && acik && (
          <div style={{ margin: '0 8px' }}>
            <AgDurumu durum={agDurumu} />
          </div>
        )}
        <div
          style={{
            margin: acik ? '0 8px' : 0,
            borderTop: `1px solid ${RENKLER.menuCizgisi}`,
            paddingTop: 16,
            fontSize: YAZI_BOYUTU.govde,
            ...(acik ? {} : { display: 'flex', justifyContent: 'center' })
          }}
        >
          <div style={acik ? undefined : { writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
            <Imza vurgulu />
          </div>
        </div>
      </div>
    </nav>
  )
}
