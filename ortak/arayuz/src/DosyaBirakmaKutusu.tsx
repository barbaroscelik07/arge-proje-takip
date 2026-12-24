import { useState, type DragEvent } from 'react'
import { Dugme } from './Dugme'
import { YuklemeIkonu } from './ikonlar'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export interface AsamaBasligiOzellikleri {
  ad: string // ekran okuyucu için, ör. "Aktarım aşamaları"
  asamalar: readonly string[]
  // İçinde bulunulan aşamanın sırası (0'dan başlar); öncekiler bitmiş görünür.
  secili: number
}

// Aşama başlığı: 1 Dosyalar — 2 Önizleme — 3 Aktarım (F3-14). Yalnızca gösterir; geri dönmek ekrandaki düğmeyledir.
export function AsamaBasligi({ ad, asamalar, secili }: AsamaBasligiOzellikleri) {
  return (
    <ol aria-label={ad} style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
      {asamalar.map((asama, i) => {
        const daire = i === secili ? { background: RENKLER.grafit, color: RENKLER.beyaz } : { background: i < secili ? RENKLER.vurguZemini : RENKLER.cubukZemin, color: RENKLER.lacivert }
        return (
          <li
            key={asama}
            aria-current={i === secili ? 'step' : undefined}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: YAZI_BOYUTU.tablo,
              fontWeight: i === secili ? YAZI_KALINLIGI.yariKalin : YAZI_KALINLIGI.normal,
              color: i <= secili ? RENKLER.lacivert : RENKLER.yaziIkincil
            }}
          >
            {i > 0 && <span aria-hidden="true" style={{ width: 36, height: 1, marginRight: 4, background: RENKLER.kesikCizgi }} />}
            <span style={{ ...daire, width: 24, height: 24, borderRadius: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.kalin }}>
              {i + 1}
            </span>
            {asama}
          </li>
        )
      })}
    </ol>
  )
}

export interface DosyaBirakmaKutusuOzellikleri {
  ad: string // ör. "Timeline dosyaları"
  aciklama: string // ör. "Süreç takibi olan dosyalar"
  dosyaSayisi: number // 0 ise sayı satırı görünmez
  // Dosyalar okunurken düğmeler kapalıdır ve dosya bırakılamaz.
  okunuyor?: boolean
  // Bırakılan dosyalar ve klasörler. Klasör de File olarak gelir; yolunu ve türünü program bulur.
  onBirak: (dosyalar: readonly File[]) => void
  // "Dosya seç" ve "Klasör seç"; pencereyi program açar.
  onDosyaSec: () => void
  onKlasorSec: () => void
}

// Dosya ve klasör bırakma kutusu (F3-14; "Excel'den aktarma ekranları" 1).
export function DosyaBirakmaKutusu({ ad, aciklama, dosyaSayisi, okunuyor = false, onBirak, onDosyaSec, onKlasorSec }: DosyaBirakmaKutusuOzellikleri) {
  const [ustunde, setUstunde] = useState(false)
  const dosyaMi = (o: DragEvent) => o.dataTransfer.types.includes('Files') // seçili yazı ya da programın kendi öğesi değil
  const uzerinde = (o: DragEvent) => {
    if (!dosyaMi(o)) return
    o.preventDefault()
    o.dataTransfer.dropEffect = okunuyor ? 'none' : 'copy'
    setUstunde(!okunuyor)
  }
  const birak = (o: DragEvent) => {
    if (!dosyaMi(o)) return
    o.preventDefault()
    setUstunde(false)
    const dosyalar = [...o.dataTransfer.files]
    if (!okunuyor && dosyalar.length > 0) onBirak(dosyalar)
  }
  return (
    <section
      aria-label={ad}
      onDragEnter={uzerinde}
      onDragOver={uzerinde}
      onDragLeave={(o) => {
        if (!o.currentTarget.contains(o.relatedTarget as Node | null)) setUstunde(false)
      }}
      onDrop={birak}
      style={{
        padding: '22px 20px',
        border: `2px dashed ${ustunde ? RENKLER.camgobegi : RENKLER.kesikCizgi}`,
        borderRadius: 14,
        background: ustunde ? RENKLER.seciliZemin : RENKLER.beyaz,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 8,
        textAlign: 'center'
      }}
    >
      <span style={{ display: 'inline-flex', color: RENKLER.menuSecili }}>
        <YuklemeIkonu />
      </span>
      <span style={{ fontSize: YAZI_BOYUTU.bolumBasligi, fontWeight: YAZI_KALINLIGI.yariKalin }}>{ad}</span>
      <span style={{ fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>
        {ustunde ? 'Bırakın, eklensin' : 'Buraya sürükleyin'} · {aciklama}
      </span>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
        <Dugme kapali={okunuyor} onTikla={onDosyaSec}>
          Dosya seç
        </Dugme>
        <Dugme kapali={okunuyor} onTikla={onKlasorSec}>
          Klasör seç
        </Dugme>
      </div>
      <span role="status" style={{ fontSize: YAZI_BOYUTU.yardimci, fontWeight: YAZI_KALINLIGI.yariKalin }}>
        {okunuyor ? 'Dosyalar okunuyor…' : dosyaSayisi > 0 ? `${dosyaSayisi} dosya eklendi` : null}
      </span>
    </section>
  )
}
