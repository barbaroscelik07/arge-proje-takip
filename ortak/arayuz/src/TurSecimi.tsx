import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type SyntheticEvent } from 'react'
import { useAcilirYer } from './acilirYer'
import { ACILIR_STILI, kucuk, SECENEK_STILI } from './girisler'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'
import { GIRIS_STILI } from './YaziliGiris'

export interface TurSecimiOzellikleri {
  // Ekran okuyucu için, ör. "Ürün A: Tür".
  ad: string
  tur: string // boşsa ''
  secenekler: readonly string[]
  // '' : tür boşaltıldı. Verilmezse tür yalnızca yazıdır (çöpteki ve salt okunur proje).
  onDegis?: (tur: string) => void
  // Tablodaki öteki satırların düğmeleri Tab sırasına girmesin; Tablo'nun "hucre" işlevine verdiği "etkin" ile kullanılır.
  sekmeDisi?: boolean
}

const MENU_GENISLIGI = 210
const YAZI = { fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil } as const
const durdur = (o: SyntheticEvent) => o.stopPropagation()

// Projeler listesinde ürün adının altındaki tür (F4-22; TASARIM.md "Projeler listesinde tür ve filtre" 1–4). Fare, tuş ve
// çift tıklama tabloya geçmez: satır seçilmez, özet açılıp kapanmaz. Klavye: Enter ya da Boşluk açar; oklar, Home ve End
// gezer, son seçenekten sonra "Başka tür yazın" kutusuna geçilir; Enter seçer; Esc kapatır.
export function TurSecimi({ ad, tur, secenekler, onDegis, sekmeDisi = false }: TurSecimiOzellikleri) {
  const [acik, setAcik] = useState(false)
  const [vurgu, setVurgu] = useState(0)
  const [yazilan, setYazilan] = useState('')
  const [uzerinde, setUzerinde] = useState(false)
  const dugme = useRef<HTMLButtonElement>(null)
  const liste = useRef<HTMLUListElement>(null)
  const kutu = useRef<HTMLInputElement>(null)
  const kimlik = useId()
  const yer = useAcilirYer(dugme, acik, 'sol', MENU_GENISLIGI)
  const gorunur = acik && yer.visibility !== 'hidden' // gizli menü odak alamaz
  useEffect(() => {
    if (gorunur) liste.current?.focus()
  }, [gorunur])
  useEffect(() => {
    if (acik) liste.current?.children[vurgu]?.scrollIntoView?.({ block: 'nearest' })
  }, [acik, vurgu])

  if (onDegis === undefined) return tur === '' ? null : <span style={YAZI}>{tur}</span>

  const ac = () => {
    setVurgu(Math.max(0, secenekler.indexOf(tur)))
    setYazilan('')
    setAcik(true)
  }
  const kapat = () => {
    setAcik(false)
    dugme.current?.focus()
  }
  const ver = (yeni: string) => {
    if (yeni !== tur) onDegis(yeni)
  }
  // Seçili türe yeniden basmak türü boşaltır.
  const sec = (i: number) => {
    kapat()
    ver(secenekler[i] === tur ? '' : secenekler[i])
  }
  // Listedeki bir tür yazıldıysa listedeki yazımı kullanılır.
  const yazilaniVer = () => {
    const yeni = yazilan.trim()
    if (yeni !== '') ver(secenekler.find((s) => kucuk(s) === kucuk(yeni)) ?? yeni)
  }
  const listedeTus = (o: KeyboardEvent) => {
    const son = secenekler.length - 1
    if (o.key === 'ArrowDown') vurgu >= son ? kutu.current?.focus() : setVurgu(vurgu + 1)
    else if (o.key === 'ArrowUp') setVurgu(Math.max(0, vurgu - 1))
    else if (o.key === 'Home') setVurgu(0)
    else if (o.key === 'End') setVurgu(son)
    else if (o.key === 'Enter' || o.key === ' ') sec(vurgu)
    else return
    o.preventDefault()
  }
  const kutudaTus = (o: KeyboardEvent) => {
    if (o.key === 'ArrowUp') liste.current?.focus()
    else if (o.key === 'Enter') {
      kapat()
      yazilaniVer()
    } else return
    o.preventDefault()
  }
  const menudenCikis = (o: FocusEvent) => {
    if (!acik || o.currentTarget.contains(o.relatedTarget)) return
    setAcik(false)
    if (o.relatedTarget !== dugme.current) yazilaniVer() // başka yere tıklamak yazılanı kaydeder; Esc kaydetmez
  }

  return (
    <div
      onMouseDown={durdur}
      onClick={durdur}
      onDoubleClick={durdur}
      onKeyDown={(o) => {
        if (o.key === 'Escape' && !acik) return // tablonundur: açık özeti kapatır
        o.stopPropagation()
        if (o.key !== 'Escape') return
        o.preventDefault()
        setYazilan('')
        kapat()
      }}
      style={{ alignSelf: 'flex-start', marginLeft: -7, maxWidth: 'calc(100% + 7px)' }} // yazı, ürün adıyla aynı hizada başlar
    >
      <button
        ref={dugme}
        type="button"
        aria-label={`${ad}: ${tur || 'seçilmedi'}`}
        aria-haspopup="listbox"
        aria-expanded={acik}
        tabIndex={sekmeDisi ? -1 : 0}
        onMouseEnter={() => setUzerinde(true)}
        onMouseLeave={() => setUzerinde(false)}
        onMouseDown={(o) => acik && o.preventDefault()}
        onClick={() => (acik ? kapat() : ac())}
        style={{
          ...YAZI,
          maxWidth: '100%',
          padding: '1px 6px',
          border: '1px solid transparent',
          borderRadius: 6,
          background: uzerinde || acik ? RENKLER.pasifFaz : 'transparent',
          fontFamily: 'inherit',
          textAlign: 'left',
          overflowWrap: 'anywhere',
          cursor: 'pointer',
          ...(tur === '' ? { color: RENKLER.soluk } : {})
        }}
      >
        {tur || 'Tür seçin'}
      </button>
      {acik && (
        <div onBlur={menudenCikis} style={{ ...ACILIR_STILI, ...yer, padding: 6, display: 'flex', flexDirection: 'column', gap: 6, overflowY: 'hidden', cursor: 'default', boxShadow: `0 10px 28px ${RENKLER.lacivert}29` }}>
          <ul
            ref={liste}
            id={kimlik}
            role="listbox"
            aria-label={ad}
            tabIndex={-1}
            aria-activedescendant={secenekler.length > 0 ? `${kimlik}-${vurgu}` : undefined}
            onKeyDown={listedeTus}
            style={{ margin: 0, padding: 0, listStyle: 'none', minHeight: 0, overflowY: 'auto', outline: 'none' }}
          >
            {secenekler.map((s, i) => (
              <li
                key={s}
                id={`${kimlik}-${i}`}
                role="option"
                aria-selected={s === tur}
                title={s === tur ? 'Yeniden basınca tür boşaltılır' : undefined}
                onMouseMove={() => setVurgu(i)}
                onMouseDown={(o) => o.preventDefault()}
                onClick={() => sec(i)}
                style={{ ...SECENEK_STILI, whiteSpace: 'normal', overflowWrap: 'anywhere', background: i === vurgu ? RENKLER.vurguZemini : 'transparent', fontWeight: s === tur ? YAZI_KALINLIGI.yariKalin : YAZI_KALINLIGI.normal }}
              >
                {s}
              </li>
            ))}
          </ul>
          <input
            ref={kutu}
            type="text"
            aria-label="Başka tür yazın"
            placeholder="Başka tür yazın"
            value={yazilan}
            onChange={(o) => setYazilan(o.target.value)}
            onKeyDown={kutudaTus}
            style={{ ...GIRIS_STILI, flex: 'none', border: `1px solid ${RENKLER.dugmeCizgisi}`, outline: undefined, fontSize: YAZI_BOYUTU.yardimci }}
          />
        </div>
      )}
    </div>
  )
}
