import { UyariSeridi } from '@arge/arayuz'
import type { Uyari } from './uyariKurallari'

// F2-23: Uyarıların listesi, ekranın üstünde. Uyarı yoksa bir şey göstermez.
export function Uyarilar({ liste }: { liste: Uyari[] }) {
  if (liste.length === 0) return null
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {liste.map((u) => (
        <div key={u.kimlik} data-uyari={u.kimlik}>
          <UyariSeridi tur="uyari">{u.metin}</UyariSeridi>
        </div>
      ))}
    </div>
  )
}
