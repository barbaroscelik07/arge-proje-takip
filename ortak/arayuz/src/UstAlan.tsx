import type { ReactNode } from 'react'
import { Dugme } from './Dugme'
import { AramaIkonu, FiltreIkonu } from './ikonlar'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export interface UstAlanOzellikleri {
  baslik: string
  aciklama?: string
  // Sağdaki öğeler: arama kutusu, filtre düğmesi ve ekranın kendi düğmeleri.
  children?: ReactNode
}

// Ekranın üst alanı (A4): solda başlık ve açıklama, sağda arama, filtre ve düğmeler.
export function UstAlan({ baslik, aciklama, children }: UstAlanOzellikleri) {
  return (
    <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
      <div style={{ flex: '1 1 240px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <h1 style={{ margin: 0, fontSize: YAZI_BOYUTU.sayfaBasligi, fontWeight: YAZI_KALINLIGI.kalin, color: RENKLER.lacivert }}>
          {baslik}
        </h1>
        {aciklama !== undefined && (
          <p style={{ margin: 0, fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>{aciklama}</p>
        )}
      </div>
      {children}
    </header>
  )
}

export interface AramaKutusuOzellikleri {
  metin: string
  onDegis: (metin: string) => void
  // Neyin aranabildiğini söyleyen soluk yazı, ör. "Proje, etkin madde veya sorumlu ara".
  ipucu: string
  // Ekran okuyucunun okuyacağı ad; verilmezse "Ara".
  ad?: string
  // Tablonun üstündeki 36 px'lik ikonsuz kutu (Geçmiş); verilmezse sayfanın üst alanındaki 42 px'lik kutu.
  kucuk?: boolean
}

export function AramaKutusu({ metin, onDegis, ipucu, ad = 'Ara', kucuk = false }: AramaKutusuOzellikleri) {
  return (
    <label
      style={{
        flex: kucuk ? '0 1 240px' : '0 1 340px',
        height: kucuk ? 36 : 42,
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '0 12px',
        background: RENKLER.beyaz,
        border: `1px solid ${RENKLER.dugmeCizgisi}`,
        borderRadius: kucuk ? 9 : 10,
        color: RENKLER.yaziIkincil
      }}
    >
      {!kucuk && <AramaIkonu />}
      <input
        type="search"
        aria-label={ad}
        placeholder={ipucu}
        value={metin}
        onChange={(o) => onDegis(o.target.value)}
        style={{
          flex: 1,
          minWidth: 0,
          border: 'none',
          background: 'transparent',
          font: 'inherit',
          fontSize: kucuk ? YAZI_BOYUTU.yardimci : YAZI_BOYUTU.govde,
          color: RENKLER.lacivert
        }}
      />
    </label>
  )
}

// Filtre seçeneklerini program gösterir; düğme yalnızca tıklamayı bildirir.
export function FiltreDugmesi({ onTikla, acik }: { onTikla: () => void; acik?: boolean }) {
  return (
    <Dugme buyuk ikon={<FiltreIkonu />} acik={acik} onTikla={onTikla}>
      Filtrele
    </Dugme>
  )
}
