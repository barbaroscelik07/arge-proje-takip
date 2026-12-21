import type { CSSProperties } from 'react'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

// Etiketin görünüşü. Hangi durumun hangi görünüşü alacağını program belirler; etiketin yazısı da programdan gelir.
export type DurumGorunusu = 'suruyor' | 'beklemede' | 'tamamlandi' | 'pasif' | 'bekliyor' | 'serbest' | 'uygulanamaz'

export const DURUM_GORUNUSLERI: Readonly<Record<DurumGorunusu, CSSProperties>> = {
  suruyor: { background: RENKLER.suruyorZemin, color: RENKLER.suruyorYazi }, // Devam ediyor, Sipariş edildi
  // Sarı etiketin yazısı laciverttir (G3). A4 ekranında yazı kahverengiydi (#5C4500).
  beklemede: { background: RENKLER.sariZemin, color: RENKLER.lacivert, boxShadow: `inset 0 0 0 1px ${RENKLER.sariCizgi}` },
  tamamlandi: { background: RENKLER.tamamZemin, color: RENKLER.tamamYazi }, // Tamamlandı, Temin edildi
  pasif: { background: RENKLER.pasifZemin, color: RENKLER.yaziPasif }, // İptal edildi
  bekliyor: { background: RENKLER.pasifZemin, color: RENKLER.yaziSekme }, // Sipariş edilecek
  serbest: { background: RENKLER.pasifZemin, color: RENKLER.yaziSekme, fontStyle: 'italic' }, // kullanıcının yazdığı durum
  uygulanamaz: { border: `1px dashed ${RENKLER.soluk}`, color: RENKLER.yaziSekme }
}

export interface DurumEtiketiOzellikleri {
  gorunus: DurumGorunusu
  metin: string
  // Görev ve sipariş satırlarındaki daha alçak etiket.
  alcak?: boolean
  // Tablonun seçili satırında: "suruyor" etiketinin zemini, seçili satırın zemininden ayrılsın diye biraz koyudur (A4).
  seciliSatirda?: boolean
}

export function DurumEtiketi({ gorunus, metin, alcak = false, seciliSatirda = false }: DurumEtiketiOzellikleri) {
  const cerceve = gorunus === 'uygulanamaz' ? 1 : 0 // çerçeveli etiket ötekilerle aynı boyda kalır
  return (
    <span
      style={{
        display: 'inline-block',
        padding: `${(alcak ? 3 : 4) - cerceve}px ${10 - cerceve}px`,
        borderRadius: 999,
        fontSize: YAZI_BOYUTU.etiket,
        fontWeight: YAZI_KALINLIGI.yariKalin,
        whiteSpace: 'nowrap',
        ...DURUM_GORUNUSLERI[gorunus],
        ...(seciliSatirda && gorunus === 'suruyor' ? { background: RENKLER.suruyorSeciliZemin } : {})
      }}
    >
      {metin}
    </span>
  )
}
