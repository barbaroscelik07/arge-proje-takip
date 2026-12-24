import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { useAcilirYer } from './acilirYer'
import { ACILIR_STILI, kucuk, SECENEK_STILI } from './girisler'
import { RENKLER, YAZI_KALINLIGI } from './tema'
import { GIRIS_STILI } from './YaziliGiris'

// Yazının listedeki sırası: önce harfi harfine aynısı ("mM" ile "MM" ayrı birimlerdir), yoksa yalnızca büyük/küçük
// harfte ayrılanı ("KG" → "kg"). Listede yoksa -1.
export function listeSirasi(yazi: string, secenekler: readonly string[]): number {
  const ayni = secenekler.indexOf(yazi.trim())
  return ayni >= 0 ? ayni : secenekler.findIndex((s) => kucuk(s) === kucuk(yazi))
}

export interface OneriliKutuOzellikleri {
  ad: string
  deger: string
  oneriler: readonly string[]
  // Her harfte ve seçimde verilir.
  onDegis: (deger: string) => void
  onAyril?: () => void
  odaklan?: boolean
  yerTutucu?: string
  stil?: CSSProperties
}

// Serbest yazılan, altında önerileri açılan kutu (birim, sorudaki üretici adı). Oklar, açılır listedeki gibi değeri
// doğrudan değiştirir; ayrıca onaylamak gerekmez.
export function OneriliKutu({ ad, deger, oneriler, onDegis, onAyril, odaklan, yerTutucu, stil }: OneriliKutuOzellikleri) {
  const [odakta, setOdakta] = useState(false)
  const kutu = useRef<HTMLInputElement>(null)
  const liste = useRef<HTMLUListElement>(null)
  const kimlik = useId()
  const acik = odakta && oneriler.length > 0
  const yer = useAcilirYer(kutu, acik)
  const sira = deger.trim() === '' ? -1 : listeSirasi(deger, oneriler)
  useEffect(() => {
    if (acik) liste.current?.children[sira]?.scrollIntoView?.({ block: 'nearest' })
  }, [acik, sira])
  return (
    <>
      <input
        ref={kutu}
        type="text"
        role="combobox"
        autoFocus={odaklan}
        aria-label={ad}
        aria-expanded={acik}
        aria-controls={kimlik}
        aria-activedescendant={acik && sira >= 0 ? `${kimlik}-${sira}` : undefined}
        placeholder={yerTutucu}
        value={deger}
        onFocus={(o) => {
          setOdakta(true)
          o.currentTarget.select()
        }}
        onBlur={() => {
          setOdakta(false)
          onAyril?.()
        }}
        onChange={(o) => onDegis(o.target.value)}
        onKeyDown={(o) => {
          if ((o.key !== 'ArrowDown' && o.key !== 'ArrowUp') || oneriler.length === 0) return
          o.preventDefault()
          const son = oneriler.length - 1
          onDegis(oneriler[o.key === 'ArrowDown' ? Math.min(son, sira + 1) : sira < 0 ? son : Math.max(0, sira - 1)])
        }}
        style={{ ...GIRIS_STILI, padding: '0 8px', ...stil }}
      />
      {acik && (
        <ul
          ref={liste}
          id={kimlik}
          role="listbox"
          aria-label={ad}
          onMouseDown={(o) => o.preventDefault()} // odak kutuda kalsın
          style={{ ...ACILIR_STILI, ...yer }}
        >
          {oneriler.map((s, i) => (
            <li
              key={s}
              id={`${kimlik}-${i}`}
              role="option"
              aria-selected={i === sira}
              onClick={() => {
                onDegis(s)
                setOdakta(false)
              }}
              style={{
                ...SECENEK_STILI,
                background: i === sira ? RENKLER.vurguZemini : 'transparent',
                fontWeight: i === sira ? YAZI_KALINLIGI.yariKalin : YAZI_KALINLIGI.normal
              }}
            >
              {s}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
