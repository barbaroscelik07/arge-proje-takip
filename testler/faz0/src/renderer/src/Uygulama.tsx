// Faz 0 test programı sade arayüzle yapılır (KARARLAR 13.12.2026); yalnızca G2 ve G4 uygulanır.
// F0-05: Sürüm numarası paket ayarlarından okunur; imza tek satırda ve büyük harfe çevrilmeden görünür.
import { version } from '../../../package.json'

export const IMZA = 'Design by Barbaros ÇELİK'

export function Uygulama(): JSX.Element {
  return (
    <div id="faz0-uygulama" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', fontFamily: 'sans-serif' }}>
      <main style={{ flex: 1 }} />
      <footer style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', fontSize: 12 }}>
        <span id="faz0-surum">Sürüm {version}</span>
        <span id="faz0-imza" style={{ whiteSpace: 'nowrap', textTransform: 'none' }}>
          {IMZA}
        </span>
      </footer>
    </div>
  )
}
