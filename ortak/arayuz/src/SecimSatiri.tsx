import type { ReactNode } from 'react'
import { Dugme } from './Dugme'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'
import type { SeritEylemi } from './UyariSeridi'

export interface SecimSatiriOzellikleri {
  ad: string // ekran okuyucu için, ör. "Seçilen projeler"
  metin: string // ör. "3 proje seçili"
  // Toplu değiştirme alanları (Durum, Öncelik); tek satır seçiliyken verilmez.
  children?: ReactNode
  // Sağdaki düğmelerin solunda duran menü: RaporAlMenusu (F4-11b).
  menu?: ReactNode
  // Sağdaki düğmeler, ör. "Çöp kutusuna taşı"; "Çöp kutusu" filtresinde "Geri yükle".
  eylemler?: readonly SeritEylemi[]
}

// Tabloda satır seçilince üstünde açılan satır (F3-16a; "Projeyi çöp kutusuna taşıma" 1, 5).
export function SecimSatiri({ ad, metin, children, menu, eylemler = [] }: SecimSatiriOzellikleri) {
  return (
    <section
      aria-label={ad}
      style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 24, padding: '16px 20px', background: RENKLER.beyaz, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14, color: RENKLER.lacivert }}
    >
      <span style={{ fontSize: YAZI_BOYUTU.govde, fontWeight: YAZI_KALINLIGI.yariKalin }}>{metin}</span>
      {children}
      {(menu || eylemler.length > 0) && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginLeft: 'auto' }}>
          {menu}
          {eylemler.map((e) => (
            <Dugme key={e.ad} onTikla={e.onSec}>
              {e.ad}
            </Dugme>
          ))}
        </div>
      )}
    </section>
  )
}

// Onay penceresindeki ve rapor sonucundaki ad listesi (F3-16a): en çok enCok ad, sonra "ve 5 proje daha". nesne: sayılan
// şey, ör. "proje".
export function AdListesi({ adlar, nesne, enCok = 10 }: { adlar: readonly string[]; nesne: string; enCok?: number }) {
  const kalan = adlar.length - enCok
  return (
    <ul style={{ margin: '8px 0', padding: '0 0 0 18px', overflowWrap: 'anywhere' }}>
      {adlar.slice(0, enCok).map((ad, i) => (
        <li key={i}>{ad}</li>
      ))}
      {kalan > 0 && (
        <li style={{ listStyle: 'none', color: RENKLER.yaziIkincil }}>
          ve {kalan} {nesne} daha
        </li>
      )}
    </ul>
  )
}
