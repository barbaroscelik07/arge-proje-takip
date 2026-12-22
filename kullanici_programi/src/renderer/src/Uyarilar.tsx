import type { Uyari } from './uyariKurallari'

// F2-23: Uyarıların listesi. Uyarı yoksa bir şey göstermez. Görünüşü ekran adımlarında tasarıma göre yapılır.
export function Uyarilar({ liste }: { liste: Uyari[] }) {
  if (liste.length === 0) return null
  return (
    <div>
      {liste.map((u) => (
        <div role="alert" key={u.kimlik} data-uyari={u.kimlik}>
          {u.metin}
        </div>
      ))}
    </div>
  )
}
