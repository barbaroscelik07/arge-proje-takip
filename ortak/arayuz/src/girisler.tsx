import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent } from 'react'
import { sayiOku, sayiYaz, tarihOku, tarihYaz } from './bicim'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'
import { BOS_BIRAKILAMAZ, GIRIS_STILI, GirisHatasi, YaziliGiris, type GirisOzellikleri } from './YaziliGiris'

export function UzunMetinGirisi(o: GirisOzellikleri<string>) {
  // Enter satır başı yapar; Ctrl+Enter ya da kutudan çıkmak bitirir. Metnin içindeki boşluklar ve satırlar korunur.
  return <YaziliGiris {...o} cokSatirli yaz={(m) => m} oku={(m) => ({ deger: m.trimEnd() })} bosMu={(m) => m.trim() === ''} />
}

export function SayiGirisi(o: GirisOzellikleri<number | null>) {
  return <YaziliGiris {...o} yaz={sayiYaz} oku={sayiOku} bosMu={(s) => s === null} />
}

export function TarihGirisi(o: GirisOzellikleri<string | null>) {
  return <YaziliGiris {...o} yaz={tarihYaz} oku={tarihOku} bosMu={(t) => t === null} />
}

const odakIceride = (o: FocusEvent) => o.currentTarget.contains(o.relatedTarget)

export interface SayiBirim {
  sayi: number | null
  birim: string
}

export function SayiBirimGirisi(o: GirisOzellikleri<SayiBirim> & { birimler: readonly string[] }) {
  const { ad, deger, birimler, onBitir, onVazgec, ilkMetin, zorunlu } = o
  const [metin, setMetin] = useState(ilkMetin ?? sayiYaz(deger.sayi))
  const [birim, setBirim] = useState(deger.birim || birimler[0] || '')
  const [hata, setHata] = useState<string | null>(null)
  const bitti = useRef(false)
  // Kayıttaki birim listeden çıkarılmışsa da görünür ve kaybolmaz.
  const secenekler = birim !== '' && !birimler.includes(birim) ? [birim, ...birimler] : birimler

  const bitir = (): boolean => {
    if (bitti.current) return true
    const okunan = sayiOku(metin)
    const yeniHata = 'hata' in okunan ? okunan.hata : zorunlu && okunan.deger === null ? BOS_BIRAKILAMAZ : null
    if (yeniHata !== null || 'hata' in okunan) {
      setHata(yeniHata)
      return false
    }
    bitti.current = true
    const sayiAyni = okunan.deger === deger.sayi
    // Sayı yokken yalnızca açılıştaki varsayılan birim yüzünden kayıt oluşmaz.
    if (sayiAyni && (birim === deger.birim || (okunan.deger === null && deger.birim === ''))) onVazgec()
    else onBitir({ sayi: okunan.deger, birim })
    return true
  }
  const tus = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      bitti.current = true
      onVazgec()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      bitir()
    } else if (e.key === 'Tab') {
      // Sayıdan birime ve birimden sayıya Tab ile geçilir; kutunun dışına çıkan Tab bitirir.
      const ileri = !e.shiftKey && e.target instanceof HTMLInputElement
      const geri = e.shiftKey && e.target instanceof HTMLSelectElement
      if (!ileri && !geri && !bitir()) e.preventDefault()
    }
  }
  return (
    <>
      <div style={{ display: 'flex', gap: 6 }} onKeyDown={tus} onBlur={(e) => void (odakIceride(e) || bitir())}>
        <input
          type="text"
          autoFocus
          aria-label={ad}
          aria-invalid={hata !== null}
          aria-required={zorunlu}
          value={metin}
          onChange={(e) => setMetin(e.target.value)}
          style={{ ...GIRIS_STILI, flex: 1, minWidth: 0 }}
        />
        <select
          aria-label={`${ad}: birim`}
          value={birim}
          onChange={(e) => setBirim(e.target.value)}
          style={{ ...GIRIS_STILI, width: 'auto', padding: '0 6px' }}
        >
          {secenekler.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
      </div>
      <GirisHatasi metin={hata} />
    </>
  )
}

const kucuk = (m: string) => m.trim().toLocaleLowerCase('tr-TR')

const SECENEK: CSSProperties = {
  padding: '7px 10px',
  borderRadius: 6,
  fontSize: YAZI_BOYUTU.tablo,
  cursor: 'pointer',
  whiteSpace: 'nowrap'
}

// Açılır liste. Yazdıkça süzülür; oklarla gezilir, Enter ya da tıklama seçer. "serbest": listede olmayan bir değer de
// yazılabilir (ör. sipariş durumu, sorumlu adı).
export function ListeGirisi(o: GirisOzellikleri<string> & { secenekler: readonly string[]; serbest?: boolean }) {
  const { ad, deger, secenekler, serbest = false, onBitir, onVazgec, ilkMetin, zorunlu } = o
  const [metin, setMetin] = useState(ilkMetin ?? deger)
  // Kutu açıldığında bütün seçenekler görünür; süzme kullanıcı yazmaya başlayınca başlar.
  const [yazildi, setYazildi] = useState(ilkMetin !== undefined)
  const [vurgulu, setVurgulu] = useState<number | null>(null)
  const [hata, setHata] = useState<string | null>(null)
  const [yer, setYer] = useState<CSSProperties>({ visibility: 'hidden' })
  const bitti = useRef(false)
  const kutu = useRef<HTMLInputElement>(null)
  const kimlik = useId()
  const gorunen = yazildi ? secenekler.filter((s) => kucuk(s).includes(kucuk(metin))) : secenekler
  const vurgu = vurgulu !== null && vurgulu < gorunen.length ? vurgulu : null

  // Liste, kaydırılan tablonun içinde kesilmesin diye pencereye göre yerleştirilir ve kutuyu izler. Altta yer yoksa
  // üstte açılır.
  useLayoutEffect(() => {
    const yerlestir = () => {
      const k = kutu.current?.getBoundingClientRect()
      if (!k) return
      const altta = window.innerHeight - k.bottom
      const uste = altta < 240 && k.top > altta
      setYer({
        left: k.left,
        minWidth: k.width,
        maxHeight: Math.min(240, (uste ? k.top : altta) - 12),
        ...(uste ? { bottom: window.innerHeight - k.top + 4 } : { top: k.bottom + 4 })
      })
    }
    yerlestir()
    window.addEventListener('scroll', yerlestir, true)
    window.addEventListener('resize', yerlestir)
    return () => {
      window.removeEventListener('scroll', yerlestir, true)
      window.removeEventListener('resize', yerlestir)
    }
  }, [])

  const ver = (yeni: string) => {
    bitti.current = true
    if (yeni === deger) onVazgec()
    else onBitir(yeni)
  }
  const bitir = (): boolean => {
    if (bitti.current) return true
    const yazilan = metin.trim()
    // Listedeki bir değer farklı büyük/küçük harfle yazıldıysa listedeki yazılışı kullanılır.
    const listedeki = secenekler.find((s) => kucuk(s) === kucuk(yazilan))
    if (yazilan === '' && zorunlu) setHata(BOS_BIRAKILAMAZ)
    else if (yazilan !== '' && yazilan !== deger && !serbest && listedeki === undefined) setHata('Listeden bir değer seçin.')
    else {
      ver(yazilan === deger ? deger : (listedeki ?? yazilan))
      return true
    }
    return false
  }
  const tus = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      bitti.current = true
      onVazgec()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (gorunen.length === 0) return
      const adim = e.key === 'ArrowDown' ? 1 : -1
      setVurgulu(vurgu === null ? (adim === 1 ? 0 : gorunen.length - 1) : (vurgu + adim + gorunen.length) % gorunen.length)
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      if (e.key === 'Enter') e.preventDefault()
      if (vurgu !== null) ver(gorunen[vurgu])
      else if (!bitir()) e.preventDefault()
    }
  }

  return (
    <>
      <input
        ref={kutu}
        type="text"
        role="combobox"
        autoFocus
        aria-label={ad}
        aria-expanded={gorunen.length > 0}
        aria-controls={kimlik}
        aria-autocomplete="list"
        aria-activedescendant={vurgu === null ? undefined : `${kimlik}-${vurgu}`}
        aria-invalid={hata !== null}
        aria-required={zorunlu}
        value={metin}
        onChange={(e) => {
          setMetin(e.target.value)
          setYazildi(true)
          setVurgulu(null)
        }}
        onKeyDown={tus}
        onBlur={() => void bitir()}
        style={GIRIS_STILI}
      />
      {gorunen.length > 0 && (
        <ul
          id={kimlik}
          role="listbox"
          aria-label={ad}
          onMouseDown={(e) => {
            e.preventDefault() // tıklarken kutu odağını (ve açık listeyi) yitirmesin
            e.stopPropagation()
          }}
          style={{
            position: 'fixed',
            zIndex: 10,
            boxSizing: 'border-box',
            overflowY: 'auto',
            margin: 0,
            padding: 4,
            listStyle: 'none',
            background: RENKLER.beyaz,
            color: RENKLER.lacivert,
            border: `1px solid ${RENKLER.dugmeCizgisi}`,
            borderRadius: 10,
            ...yer
          }}
        >
          {gorunen.map((s, i) => (
            <li
              key={s}
              id={`${kimlik}-${i}`}
              role="option"
              aria-selected={i === vurgu}
              onMouseEnter={() => setVurgulu(i)}
              onClick={() => ver(s)}
              style={{
                ...SECENEK,
                background: i === vurgu ? RENKLER.vurguZemini : 'transparent',
                fontWeight: s === deger ? YAZI_KALINLIGI.yariKalin : YAZI_KALINLIGI.normal
              }}
            >
              {s}
            </li>
          ))}
        </ul>
      )}
      <GirisHatasi metin={hata} />
    </>
  )
}

export function CokluSecimGirisi(o: GirisOzellikleri<readonly string[]> & { secenekler: readonly string[] }) {
  const { ad, deger, secenekler, onBitir, onVazgec, zorunlu } = o
  const [secilen, setSecilen] = useState<readonly string[]>(deger)
  const [hata, setHata] = useState<string | null>(null)
  const bitti = useRef(false)
  // Kayıttaki bir değer listeden çıkarılmışsa da görünür ve kaybolmaz.
  const hepsi = [...secenekler, ...deger.filter((d) => !secenekler.includes(d))]

  const bitir = (): boolean => {
    if (bitti.current) return true
    if (zorunlu && secilen.length === 0) {
      setHata(BOS_BIRAKILAMAZ)
      return false
    }
    bitti.current = true
    if (hepsi.every((s) => secilen.includes(s) === deger.includes(s))) onVazgec()
    else onBitir(hepsi.filter((s) => secilen.includes(s)))
    return true
  }
  const tus = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      bitti.current = true
      onVazgec()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      bitir()
    }
  }
  return (
    <>
      <div
        role="group"
        aria-label={ad}
        onKeyDown={tus}
        onBlur={(e) => void (odakIceride(e) || bitir())}
        // Seçeneğin yazısına ya da aralarına tıklamak odağı dışarı çıkarıp kutuyu kapatmasın.
        onMouseDown={(e) => void (e.target instanceof HTMLInputElement || e.preventDefault())}
        style={{ ...GIRIS_STILI, height: 'auto', padding: '6px 10px', display: 'flex', flexDirection: 'column', gap: 6 }}
      >
        {hepsi.map((s, i) => (
          <label key={s} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
            <input
              type="checkbox"
              autoFocus={i === 0}
              checked={secilen.includes(s)}
              onChange={(e) => setSecilen(e.target.checked ? [...secilen, s] : secilen.filter((x) => x !== s))}
              style={{ accentColor: RENKLER.grafit }}
            />
            {s}
          </label>
        ))}
      </div>
      <GirisHatasi metin={hata} />
    </>
  )
}
