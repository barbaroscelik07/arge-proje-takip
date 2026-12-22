import { Alan, Dugme, RENKLER } from '@arge/arayuz'
import { OLCUTLER, type Filtre, type Olcut } from './projeFiltresi'

// F2-27: "Filtrele" düğmesinin açtığı satır: dört çoklu seçim alanı ve "Temizle".
export function FiltreSatiri({ filtre, secenekler, onDegis, onTemizle }: { filtre: Filtre; secenekler: Record<Olcut, string[]>; onDegis: (f: Filtre) => void; onTemizle: () => void }) {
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
      <Dugme onTikla={onTemizle}>Temizle</Dugme>
    </section>
  )
}
