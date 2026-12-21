import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

// Yerinde düzenleme kutularının ortak sözleşmesi (tablo hücresi ve proje kartı alanı aynı kutuları kullanır).
//   Enter, Tab ya da kutudan çıkmak: onBitir (değer değişmediyse onVazgec). Esc: onVazgec.
//   Geçersiz değerde kutu açık kalır ve sebebini gösterir; dışarıya değer verilmez.
export interface GirisOzellikleri<D> {
  // Ekran okuyucunun okuyacağı ad (alanın ya da sütunun adı).
  ad: string
  deger: D
  onBitir: (deger: D) => void
  onVazgec: () => void
  // Kullanıcı tabloda hücrenin üzerinde yazmaya başladıysa ilk harf; eski değerin yerine geçer.
  ilkMetin?: string
  zorunlu?: boolean
}

export const BOS_BIRAKILAMAZ = 'Bu alan boş bırakılamaz.'

export const GIRIS_STILI: CSSProperties = {
  width: '100%',
  height: 34,
  boxSizing: 'border-box',
  padding: '0 10px',
  border: `2px solid ${RENKLER.camgobegi}`,
  borderRadius: 8,
  outline: 'none',
  font: 'inherit',
  fontSize: YAZI_BOYUTU.govde,
  color: RENKLER.lacivert,
  background: RENKLER.beyaz
}

// Kırmızı kullanılmaz: tabloda sarı "Beklemede" etiketinin yanındaki hücrede görünebilir (G2).
export function GirisHatasi({ metin }: { metin: string | null }) {
  if (metin === null) return null
  return (
    <span
      role="alert"
      style={{ display: 'block', marginTop: 4, fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.lacivert }}
    >
      {metin}
    </span>
  )
}

export type Okunan<D> = { deger: D } | { hata: string }

interface YaziliGirisOzellikleri<D> extends GirisOzellikleri<D> {
  yaz: (deger: D) => string
  oku: (metin: string) => Okunan<D>
  bosMu: (deger: D) => boolean
  cokSatirli?: boolean
}

// Klavyeden yazılan değerlerin (metin, sayı, tarih) ortak kutusu.
export function YaziliGiris<D>({ ad, deger, onBitir, onVazgec, ilkMetin, zorunlu, yaz, oku, bosMu, cokSatirli }: YaziliGirisOzellikleri<D>) {
  const [metin, setMetin] = useState(ilkMetin ?? yaz(deger))
  const [hata, setHata] = useState<string | null>(null)
  const bitti = useRef(false) // kutu kapanırken tarayıcının ayrıca verdiği "blur" ikinci kez bitirmesin

  const bitir = (): boolean => {
    if (bitti.current) return true
    const okunan = oku(metin)
    const yeniHata = 'hata' in okunan ? okunan.hata : zorunlu && bosMu(okunan.deger) ? BOS_BIRAKILAMAZ : null
    if (yeniHata !== null || 'hata' in okunan) {
      setHata(yeniHata)
      return false
    }
    bitti.current = true
    if (yaz(okunan.deger) === yaz(deger)) onVazgec()
    else onBitir(okunan.deger)
    return true
  }

  const tus = (o: KeyboardEvent) => {
    if (o.key === 'Escape') {
      o.preventDefault()
      bitti.current = true
      onVazgec()
    } else if ((o.key === 'Enter' && (!cokSatirli || o.ctrlKey)) || o.key === 'Tab') {
      if (o.key === 'Enter') o.preventDefault()
      if (!bitir()) o.preventDefault()
    }
  }

  const ortak = {
    'aria-label': ad,
    'aria-invalid': hata !== null,
    'aria-required': zorunlu,
    autoFocus: true,
    value: metin,
    onKeyDown: tus,
    onBlur: () => void bitir()
  }
  return (
    <>
      {cokSatirli ? (
        <textarea
          {...ortak}
          rows={4}
          onChange={(o) => setMetin(o.target.value)}
          style={{ ...GIRIS_STILI, height: 'auto', padding: '8px 10px', lineHeight: 1.55, resize: 'vertical' }}
        />
      ) : (
        <input {...ortak} type="text" onChange={(o) => setMetin(o.target.value)} style={GIRIS_STILI} />
      )}
      <GirisHatasi metin={hata} />
    </>
  )
}

const ayni = (m: string) => m
const metniOku = (m: string): Okunan<string> => ({ deger: m.trim() })
const metinBos = (m: string) => m.trim() === ''

export function MetinGirisi(o: GirisOzellikleri<string>) {
  return <YaziliGiris {...o} yaz={ayni} oku={metniOku} bosMu={metinBos} />
}
