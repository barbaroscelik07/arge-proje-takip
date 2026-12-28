import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useAcilirYer } from './acilirYer'
import { aramaAnahtari } from './AramaliSecim'
import { ACILIR_STILI, SECENEK_STILI } from './girisler'
import { AcKapaIkonu } from './ikonlar'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'
import { GIRIS_STILI } from './YaziliGiris'

// Projeler listesinin filtre satırı (F4-20; TASARIM.md "Projeler listesinde tür ve filtre" 6, 7; çizim "Filtre · seçenek
// B"). Süzmeyi, sayıları ve seçimin saklanmasını program yapar.

export interface FiltreSecenegi {
  kimlik: string
  ad: string // ör. "Jenerik", "Türü yok"
  sayi: number // öteki menülerdeki seçimlere göre; 0 olan soluk durur
}

export interface FiltreMenusuOzellikleri {
  ad: string // ör. "Tür"
  secenekler: readonly FiltreSecenegi[]
  secili: readonly string[]
  // Her işaretlemede hemen çağrılır; sıra seçeneklerdeki sıradır.
  onDegis: (secili: string[]) => void
}

const MENU_GENISLIGI = 230
const ARAMASIZ = 10 // bundan çok seçenekte arama kutusu çıkar

// Açılır filtre düğmesi: "Tür", "Tür: Jenerik" ya da "Tür: 2 seçili". Klavye: Enter, Boşluk ya da aşağı ok açar; oklar,
// Home ve End gezer; Enter (arama kutusu yoksa Boşluk da) işaretler; Esc kapatır.
export function FiltreMenusu({ ad, secenekler, secili, onDegis }: FiltreMenusuOzellikleri) {
  const [acik, setAcik] = useState(false)
  const [arama, setArama] = useState('')
  const [vurgu, setVurgu] = useState(0)
  const dugme = useRef<HTMLButtonElement>(null)
  const odak = useRef<HTMLElement | null>(null) // menüde odağı taşıyan öğe: arama kutusu, yoksa liste
  const liste = useRef<HTMLUListElement | null>(null)
  const kimlik = useId()
  const yer = useAcilirYer(dugme, acik, 'sol', MENU_GENISLIGI)
  const aramali = secenekler.length > ARAMASIZ
  const uyanlar = aramali ? secenekler.filter((s) => aramaAnahtari(s.ad).includes(aramaAnahtari(arama))) : secenekler
  const sira = Math.min(vurgu, uyanlar.length - 1)
  const etiket = secili.length === 0 ? null : ((secili.length === 1 && secenekler.find((s) => s.kimlik === secili[0])?.ad) || `${secili.length} seçili`)

  // Menünün yeri hesaplanana kadar menü gizlidir ve odak alamaz.
  const gorunur = acik && yer.visibility !== 'hidden'
  useEffect(() => {
    if (gorunur) odak.current?.focus()
  }, [gorunur])
  useEffect(() => {
    if (acik) liste.current?.children[sira]?.scrollIntoView?.({ block: 'nearest' })
  }, [acik, sira])

  const ac = () => {
    setArama('')
    setVurgu(Math.max(0, secenekler.findIndex((s) => secili.includes(s.kimlik))))
    setAcik(true)
  }
  const kapat = () => {
    setAcik(false)
    dugme.current?.focus()
  }
  const isaretle = (i: number) => {
    const { kimlik: k } = uyanlar[i]
    // Artık listede olmayan seçim de korunur; onu "Temizle" kaldırır.
    if (secili.includes(k)) onDegis(secili.filter((x) => x !== k))
    else onDegis([...secili.filter((x) => !secenekler.some((s) => s.kimlik === x)), ...secenekler.map((s) => s.kimlik).filter((x) => x === k || secili.includes(x))])
  }
  const tus = (o: KeyboardEvent) => {
    const son = uyanlar.length - 1
    if (o.key === 'ArrowDown') setVurgu(Math.min(son, sira + 1))
    else if (o.key === 'ArrowUp') setVurgu(Math.max(0, sira - 1))
    else if (!aramali && o.key === 'Home') setVurgu(0)
    else if (!aramali && o.key === 'End') setVurgu(son)
    else if (o.key === 'Enter' || (!aramali && o.key === ' ')) sira >= 0 && isaretle(sira)
    else if (o.key === 'Escape') kapat()
    else return
    o.preventDefault()
  }
  const gezinen = { 'aria-activedescendant': sira >= 0 ? `${kimlik}-${sira}` : undefined, onKeyDown: tus }

  return (
    <>
      <button
        ref={dugme}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={acik}
        onMouseDown={(o) => acik && o.preventDefault()} // açıkken basınca önce odak kaybıyla kapanıp yeniden açılmasın
        onClick={() => (acik ? kapat() : ac())}
        onKeyDown={(o) => {
          if (o.key !== 'ArrowDown' || acik) return
          o.preventDefault()
          ac()
        }}
        style={{
          height: 36,
          maxWidth: 280,
          padding: '0 12px',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          border: `1px solid ${etiket === null ? RENKLER.dugmeCizgisi : RENKLER.camgobegi}`,
          borderRadius: 9,
          background: etiket === null ? RENKLER.beyaz : RENKLER.vurguZemini,
          font: 'inherit',
          fontSize: YAZI_BOYUTU.yardimci,
          color: RENKLER.lacivert,
          whiteSpace: 'nowrap',
          cursor: 'pointer'
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {ad}
          {etiket !== null && <span style={{ fontWeight: YAZI_KALINLIGI.yariKalin }}>: {etiket}</span>}
        </span>
        <AcKapaIkonu acik />
      </button>
      {acik && (
        <div
          onBlur={(o) => void (o.currentTarget.contains(o.relatedTarget) || setAcik(false))}
          style={{ ...ACILIR_STILI, ...yer, padding: 6, display: 'flex', flexDirection: 'column', gap: 4, overflowY: 'hidden', borderRadius: 12, boxShadow: `0 10px 28px ${RENKLER.lacivert}29` }}
        >
          {aramali && (
            <input
              {...gezinen}
              ref={(e) => void (odak.current = e)}
              type="search"
              role="combobox"
              aria-label={`${ad} ara`}
              aria-expanded={uyanlar.length > 0}
              aria-controls={kimlik}
              placeholder="Ara"
              value={arama}
              onChange={(o) => {
                setArama(o.target.value)
                setVurgu(0)
              }}
              style={{ ...GIRIS_STILI, flex: 'none' }}
            />
          )}
          {uyanlar.length === 0 ? (
            <span style={{ padding: '7px 10px', fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>Aramaya uyan seçenek yok.</span>
          ) : (
            <ul
              {...(aramali ? {} : { ...gezinen, tabIndex: -1 })}
              ref={(e) => {
                liste.current = e
                if (!aramali) odak.current = e
              }}
              id={kimlik}
              role="listbox"
              aria-label={ad}
              aria-multiselectable="true"
              onMouseDown={(o) => o.preventDefault()} // odak yerinde kalsın
              style={{ margin: 0, padding: 0, listStyle: 'none', minHeight: 0, overflowY: 'auto', outline: 'none' }}
            >
              {uyanlar.map((s, i) => (
                <li
                  key={s.kimlik}
                  id={`${kimlik}-${i}`}
                  role="option"
                  aria-selected={secili.includes(s.kimlik)}
                  onMouseMove={() => setVurgu(i)}
                  onClick={() => isaretle(i)}
                  style={{ ...SECENEK_STILI, display: 'flex', alignItems: 'center', gap: 10, whiteSpace: 'normal', background: i === sira ? RENKLER.vurguZemini : 'transparent', color: s.sayi === 0 ? RENKLER.soluk : undefined }}
                >
                  <input type="checkbox" aria-hidden="true" tabIndex={-1} readOnly checked={secili.includes(s.kimlik)} style={{ flex: 'none', width: 17, height: 17, margin: 0, accentColor: RENKLER.grafit, pointerEvents: 'none' }} />
                  <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{s.ad}</span>
                  <span style={{ color: s.sayi === 0 ? undefined : RENKLER.yaziIkincil }}>{s.sayi}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  )
}

export interface FiltreCubuguOzellikleri {
  // FiltreMenusu düğmeleri.
  children: ReactNode
  sayi: string // ör. "14 proje"
  // Yalnızca bir seçim varken verilir; "Temizle" o zaman görünür.
  onTemizle?: () => void
  // En sağdaki öğe, ör. "Çöp kutusu (2)" düğmesi.
  sag?: ReactNode
}

// Tablonun üstündeki tek satır; dar pencerede alta kayar.
export function FiltreCubugu({ children, sayi, onTemizle, sag }: FiltreCubuguOzellikleri) {
  const kap = useRef<HTMLElement>(null)
  return (
    <section ref={kap} aria-label="Filtre" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      {children}
      {onTemizle && (
        <button
          type="button"
          onClick={() => {
            kap.current?.querySelector('button')?.focus() // "Temizle" kalkınca odak kaybolmasın
            onTemizle()
          }}
          style={{ height: 36, padding: '0 6px', border: 'none', background: 'transparent', font: 'inherit', fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.baglanti, textDecoration: 'underline', cursor: 'pointer' }}
        >
          Temizle
        </button>
      )}
      <span role="status" style={{ marginLeft: 'auto', fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>
        {sayi}
      </span>
      {sag}
    </section>
  )
}
