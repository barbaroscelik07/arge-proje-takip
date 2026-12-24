import { useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { useAcilirYer } from './acilirYer'
import { ACILIR_STILI, SECENEK_STILI } from './girisler'
import { AcKapaIkonu } from './ikonlar'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export interface SecimDugmesiOzellikleri<K extends string> {
  // Neyin seçildiği, ör. "Sekme"; düğmede "Sekme: Hepsi" yazar.
  ad: string
  secenekler: readonly { kimlik: K; ad: string }[]
  // null: henüz seçilmedi; düğmede yerTutucu görünür.
  secili: K | null
  yerTutucu?: string
  // Bulunduğu yerin genişliğindeki düğme; yalnızca seçili değer yazar. true: tablo hücresinde (F3-15). 'pencere':
  // penceredeki 40 px'lik kutularla aynı boyda (F3-25).
  hucrede?: boolean | 'pencere'
  onSec: (kimlik: K) => void
}

export const HUCREDE: CSSProperties = { width: '100%', height: 'auto', minHeight: 34, boxSizing: 'border-box', padding: '6px 10px', justifyContent: 'space-between', borderRadius: 8, textAlign: 'left', whiteSpace: 'normal', overflowWrap: 'anywhere' }

const PENCEREDE: CSSProperties = { ...HUCREDE, minHeight: 40, padding: '8px 12px', borderRadius: 9, fontSize: YAZI_BOYUTU.govde }

// Seçili değerini gösteren düğme; basınca liste açılır (Geçmiş › "Sekme: Hepsi"). Odak hep düğmededir. Klavye: Enter,
// Boşluk ya da ok açar; oklar, Home ve End gezer; Enter ya da Boşluk seçer; Esc kapatır.
export function SecimDugmesi<K extends string>({ ad, secenekler, secili, yerTutucu = '', hucrede = false, onSec }: SecimDugmesiOzellikleri<K>) {
  const [vurgu, setVurgu] = useState<number | null>(null) // üzerinde durulan seçenek; null: liste kapalı
  const dugme = useRef<HTMLButtonElement>(null)
  const kimlik = useId()
  const acik = vurgu !== null
  const yer = useAcilirYer(dugme, acik)
  const seciliSira = Math.max(0, secenekler.findIndex((s) => s.kimlik === secili))
  const deger = secenekler.find((s) => s.kimlik === secili)?.ad

  const sec = (sira: number) => {
    setVurgu(null)
    if (secenekler[sira].kimlik !== secili) onSec(secenekler[sira].kimlik)
  }
  const tus = (o: KeyboardEvent) => {
    const son = secenekler.length - 1
    const yeni =
      o.key === 'ArrowDown' ? (vurgu === null ? seciliSira : Math.min(son, vurgu + 1))
      : o.key === 'ArrowUp' ? (vurgu === null ? seciliSira : Math.max(0, vurgu - 1))
      : acik && o.key === 'Home' ? 0
      : acik && o.key === 'End' ? son
      : null
    if (yeni !== null) setVurgu(yeni)
    else if (o.key === 'Escape' && acik) setVurgu(null)
    else return
    o.preventDefault()
  }

  return (
    <>
      <button
        ref={dugme}
        type="button"
        role="combobox"
        aria-label={hucrede ? `${ad}: ${deger ?? yerTutucu}` : ad}
        aria-haspopup="listbox"
        aria-expanded={acik}
        aria-controls={acik ? kimlik : undefined}
        aria-activedescendant={acik ? `${kimlik}-${vurgu}` : undefined}
        onClick={() => (vurgu === null ? setVurgu(seciliSira) : sec(vurgu))}
        onKeyDown={tus}
        onBlur={() => setVurgu(null)}
        style={{
          height: 36,
          padding: '0 12px',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          border: `1px solid ${RENKLER.dugmeCizgisi}`,
          borderRadius: 9,
          background: RENKLER.beyaz,
          font: 'inherit',
          fontSize: YAZI_BOYUTU.yardimci,
          color: RENKLER.lacivert,
          whiteSpace: 'nowrap',
          cursor: 'pointer',
          ...(hucrede === 'pencere' ? PENCEREDE : hucrede ? HUCREDE : {}),
          ...(deger === undefined ? { color: RENKLER.yaziIkincil } : {})
        }}
      >
        {hucrede ? <span style={{ minWidth: 0 }}>{deger ?? yerTutucu}</span> : `${ad}: ${deger ?? yerTutucu}`}
        <AcKapaIkonu acik />
      </button>
      {acik && (
        <ul
          id={kimlik}
          role="listbox"
          aria-label={ad}
          onMouseDown={(o) => o.preventDefault()} // odak düğmede kalsın
          style={{ ...ACILIR_STILI, ...yer }}
        >
          {secenekler.map((s, i) => (
            <li
              key={s.kimlik}
              id={`${kimlik}-${i}`}
              role="option"
              aria-selected={s.kimlik === secili}
              // Üzerine gelme değil hareket: listenin altında duran fare klavyeyle yapılan seçimi değiştirmesin (F2-11k).
              onMouseMove={() => setVurgu(i)}
              onClick={() => sec(i)}
              style={{
                ...SECENEK_STILI,
                background: i === vurgu ? RENKLER.vurguZemini : 'transparent',
                fontWeight: s.kimlik === secili ? YAZI_KALINLIGI.yariKalin : YAZI_KALINLIGI.normal
              }}
            >
              {s.ad}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
