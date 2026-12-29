import { useRef, type CSSProperties, type KeyboardEvent } from 'react'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export interface Sekme {
  kimlik: string
  ad: string
  // Adın yanında yazan sayı (F6-02), ör. "Geciken 11".
  sayi?: number
}

export interface SekmelerOzellikleri {
  ad: string
  sekmeler: readonly Sekme[]
  secili: string
  onSec: (kimlik: string) => void
  // Listenin görünümlerini değiştiren kutulu düğmeler (F6-02), ör. "Bekleyen 9 | Gelen 21 | Tümü 32". Verilmezse proje
  // kartının altı çizgili sekmeleri.
  kutulu?: boolean
}

const KUTULU_SATIR: CSSProperties = { alignSelf: 'flex-start', display: 'flex', flexWrap: 'wrap', gap: 4, padding: 4, background: RENKLER.cubukZemin, borderRadius: 10 }

// Proje kartının sekme satırı (A4). Seçili sekmenin içeriğini program gösterir. Sağ/sol ok, Home ve End ile geçilir.
export function Sekmeler({ ad, sekmeler, secili, onSec, kutulu = false }: SekmelerOzellikleri) {
  const liste = useRef<HTMLDivElement>(null)
  const tus = (o: KeyboardEvent, sira: number) => {
    const son = sekmeler.length - 1
    const yeni =
      o.key === 'ArrowRight' ? (sira === son ? 0 : sira + 1)
      : o.key === 'ArrowLeft' ? (sira === 0 ? son : sira - 1)
      : o.key === 'Home' ? 0
      : o.key === 'End' ? son
      : null
    if (yeni === null) return
    o.preventDefault()
    liste.current?.querySelectorAll<HTMLElement>('[role="tab"]')[yeni]?.focus()
    onSec(sekmeler[yeni].kimlik)
  }
  return (
    <div
      ref={liste}
      role="tablist"
      aria-label={ad}
      style={kutulu ? KUTULU_SATIR : { display: 'flex', flexWrap: 'wrap', gap: 2, borderBottom: `1px solid ${RENKLER.cizgi}` }}
    >
      {sekmeler.map((s, sira) => {
        const seciliMi = s.kimlik === secili
        return (
          <button
            key={s.kimlik}
            type="button"
            role="tab"
            aria-selected={seciliMi}
            tabIndex={seciliMi ? 0 : -1}
            onClick={() => onSec(s.kimlik)}
            onKeyDown={(o) => tus(o, sira)}
            style={{
              height: 42,
              padding: '0 14px',
              border: 'none',
              borderBottom: `3px solid ${seciliMi ? RENKLER.grafit : 'transparent'}`,
              background: 'transparent',
              font: 'inherit',
              fontSize: YAZI_BOYUTU.govde,
              fontWeight: seciliMi ? YAZI_KALINLIGI.yariKalin : YAZI_KALINLIGI.normal,
              color: seciliMi ? RENKLER.grafit : RENKLER.yaziSekme,
              cursor: 'pointer',
              ...(kutulu ? { height: 32, padding: '0 15px', borderBottom: 'none', borderRadius: 8, background: seciliMi ? RENKLER.beyaz : 'transparent', fontSize: YAZI_BOYUTU.tablo } : {})
            }}
          >
            {s.sayi === undefined ? s.ad : `${s.ad} ${s.sayi}`}
          </button>
        )
      })}
    </div>
  )
}
