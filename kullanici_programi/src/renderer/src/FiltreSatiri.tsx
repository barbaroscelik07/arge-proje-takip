import { Alan, Dugme, RENKLER, YAZI_BOYUTU } from '@arge/arayuz'
import { OLCUTLER, type Filtre, type Olcut } from './projeFiltresi'

export interface FiltreSatiriOzellikleri {
  filtre: Filtre
  secenekler: Record<Olcut, string[]>
  onDegis: (f: Filtre) => void
  onTemizle: () => void
  copAcik: boolean // F3-24: yalnızca çöp kutusundaki projeler
  onCop: (acik: boolean) => void
}

// F2-27: "Filtrele" düğmesinin açtığı satır: dört çoklu seçim alanı, "Çöp kutusu" ve "Temizle".
export function FiltreSatiri({ filtre, secenekler, onDegis, onTemizle, copAcik, onCop }: FiltreSatiriOzellikleri) {
  return (
    <section
      aria-label="Filtre"
      style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 24, padding: '16px 20px', background: RENKLER.beyaz, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14 }}
    >
      {OLCUTLER.map((o) => (
        <div key={o} style={{ flex: '1 1 160px', minWidth: 0 }}>
          <Alan ad={o} tur="cokluSecim" deger={filtre[o]} secenekler={secenekler[o]} onDegis={(d) => onDegis({ ...filtre, [o]: d })} />
        </div>
      ))}
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 36, fontSize: YAZI_BOYUTU.govde, color: RENKLER.lacivert, cursor: 'pointer' }}>
        <input type="checkbox" checked={copAcik} onChange={(e) => onCop(e.target.checked)} style={{ width: 18, height: 18, margin: 0, accentColor: RENKLER.grafit, cursor: 'pointer' }} />
        Çöp kutusu
      </label>
      <Dugme onTikla={onTemizle}>Temizle</Dugme>
    </section>
  )
}
