import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useAcilirYer } from './acilirYer'
import { ACILIR_STILI, SECENEK_STILI } from './girisler'
import { AcKapaIkonu } from './ikonlar'
import { HUCREDE } from './SecimDugmesi'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'
import { GIRIS_STILI } from './YaziliGiris'

const HARFLER: Readonly<Record<string, string>> = { ı: 'i', ş: 's', ğ: 'g', ü: 'u', ö: 'o', ç: 'c' }

// Büyük/küçük ve Türkçe harf farkı sayılmadan aramak için: "IŞIK" ile "isik" aynıdır.
export const aramaAnahtari = (m: string) => m.trim().toLocaleLowerCase('tr-TR').replace(/[ışğüöç]/g, (h) => HARFLER[h])

const LISTE_GENISLIGI = 340 // hücre dar; uzun proje adları için liste ondan geniştir

export interface AramaliSecimOzellikleri {
  // Ekran okuyucu için, ör. "Ürün A: Var olan proje".
  ad: string
  secenekler: readonly { kimlik: string; ad: string }[]
  secili: string | null
  yerTutucu: string // seçilmemişken düğmede, ör. "Proje seçin"
  aramaAdi: string // ör. "Proje ara"
  uyanYok: string // ör. "Aramaya uyan proje yok."
  onSec: (kimlik: string) => void
}

// Tablo hücresinde, aranabilir açılır liste; bir seçenek seçilir (F3-16b). Klavye: Enter, Boşluk ya da aşağı ok açar;
// yazınca aranır, oklar gezer, Enter seçer, Esc kapatır.
export function AramaliSecim({ ad, secenekler, secili, yerTutucu, aramaAdi, uyanYok, onSec }: AramaliSecimOzellikleri) {
  const [acik, setAcik] = useState(false)
  const [arama, setArama] = useState('')
  const [vurgu, setVurgu] = useState(0)
  const dugme = useRef<HTMLButtonElement>(null)
  const aramaKutusu = useRef<HTMLInputElement>(null)
  const liste = useRef<HTMLUListElement>(null)
  const kimlik = useId()
  const yer = useAcilirYer(dugme, acik, 'sag', LISTE_GENISLIGI)
  const deger = secenekler.find((s) => s.kimlik === secili)?.ad
  const uyanlar = secenekler.filter((s) => aramaAnahtari(s.ad).includes(aramaAnahtari(arama)))
  const sira = Math.min(vurgu, uyanlar.length - 1)
  // Listenin yeri hesaplanana kadar liste gizlidir ve gizli kutu odak alamaz; bu yüzden autoFocus kullanılmaz.
  const gorunur = acik && yer.visibility !== 'hidden'
  useEffect(() => {
    if (gorunur) aramaKutusu.current?.focus()
  }, [gorunur])
  useEffect(() => {
    if (acik) liste.current?.children[sira]?.scrollIntoView?.({ block: 'nearest' })
  }, [acik, sira])

  const ac = () => {
    setArama('')
    setVurgu(Math.max(0, secenekler.findIndex((s) => s.kimlik === secili)))
    setAcik(true)
  }
  const kapat = () => {
    setAcik(false)
    dugme.current?.focus()
  }
  const sec = (i: number) => {
    kapat()
    if (uyanlar[i].kimlik !== secili) onSec(uyanlar[i].kimlik)
  }
  const tus = (o: KeyboardEvent) => {
    if (o.key === 'ArrowDown') setVurgu(Math.min(uyanlar.length - 1, sira + 1))
    else if (o.key === 'ArrowUp') setVurgu(Math.max(0, sira - 1))
    else if (o.key === 'Enter') sira >= 0 && sec(sira)
    else if (o.key === 'Escape') kapat()
    else return
    o.preventDefault()
  }

  return (
    <>
      <button
        ref={dugme}
        type="button"
        aria-label={`${ad}: ${deger ?? yerTutucu}`}
        aria-haspopup="dialog"
        aria-expanded={acik}
        onMouseDown={(o) => acik && o.preventDefault()} // açıkken basınca önce odak kaybıyla kapanıp yeniden açılmasın
        onClick={() => (acik ? kapat() : ac())}
        onKeyDown={(o) => {
          if (o.key !== 'ArrowDown') return
          o.preventDefault()
          ac()
        }}
        style={{ ...HUCREDE, display: 'inline-flex', alignItems: 'center', gap: 8, border: `1px solid ${RENKLER.dugmeCizgisi}`, background: RENKLER.beyaz, font: 'inherit', fontSize: YAZI_BOYUTU.yardimci, color: deger === undefined ? RENKLER.yaziIkincil : RENKLER.lacivert, cursor: 'pointer' }}
      >
        <span style={{ minWidth: 0 }}>{deger ?? yerTutucu}</span>
        <AcKapaIkonu acik />
      </button>
      {acik && (
        <div
          role="dialog"
          aria-label={ad}
          onBlur={(o) => void (o.currentTarget.contains(o.relatedTarget) || setAcik(false))}
          style={{ ...ACILIR_STILI, ...yer, display: 'flex', flexDirection: 'column', gap: 4, overflowY: 'hidden' }}
        >
          <input
            ref={aramaKutusu}
            type="search"
            role="combobox"
            aria-label={aramaAdi}
            aria-expanded={uyanlar.length > 0}
            aria-controls={kimlik}
            aria-activedescendant={sira >= 0 ? `${kimlik}-${sira}` : undefined}
            placeholder={aramaAdi}
            value={arama}
            onChange={(o) => {
              setArama(o.target.value)
              setVurgu(0)
            }}
            onKeyDown={tus}
            style={{ ...GIRIS_STILI, flex: 'none' }}
          />
          {uyanlar.length === 0 ? (
            <span style={{ padding: '7px 10px', fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>{uyanYok}</span>
          ) : (
            <ul
              ref={liste}
              id={kimlik}
              role="listbox"
              aria-label={ad}
              onMouseDown={(o) => o.preventDefault()} // odak arama kutusunda kalsın
              style={{ margin: 0, padding: 0, listStyle: 'none', minHeight: 0, overflowY: 'auto' }}
            >
              {uyanlar.map((s, i) => (
                <li
                  key={s.kimlik}
                  id={`${kimlik}-${i}`}
                  role="option"
                  aria-selected={s.kimlik === secili}
                  onMouseMove={() => setVurgu(i)}
                  onClick={() => sec(i)}
                  style={{ ...SECENEK_STILI, whiteSpace: 'normal', overflowWrap: 'anywhere', background: i === sira ? RENKLER.vurguZemini : 'transparent', fontWeight: s.kimlik === secili ? YAZI_KALINLIGI.yariKalin : YAZI_KALINLIGI.normal }}
                >
                  {s.ad}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  )
}
