import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { sayiOku, sayiYaz } from './bicim'
import type { SayiBirim } from './girisler'
import { RENKLER, YAZI_BOYUTU } from './tema'
import { BOS_BIRAKILAMAZ, GIRIS_STILI, GirisHatasi, type GirisOzellikleri } from './YaziliGiris'

// Tek alanda ya da hücrede birden çok kutusu olan girişler (F2-11l). Kutular arasında Tab ile geçilir; Enter, gruptan
// çıkmak ya da son kutudan Tab bitirir; Esc vazgeçer.
interface GrupOzellikleri {
  ad: string
  hata: string | null
  bitir: () => boolean
  onVazgec: () => void
  yon: 'yatay' | 'dikey'
  children: ReactNode
}

function GirisGrubu({ ad, hata, bitir, onVazgec, yon, children }: GrupOzellikleri) {
  const tus = (o: KeyboardEvent<HTMLElement>) => {
    if (o.key === 'Escape') {
      o.preventDefault()
      onVazgec()
    } else if (o.key === 'Enter') {
      o.preventDefault()
      bitir()
    } else if (o.key === 'Tab') {
      const kutular = [...o.currentTarget.querySelectorAll('input, select')]
      const kenar = o.shiftKey ? kutular[0] : kutular[kutular.length - 1]
      if (o.target === kenar && !bitir()) o.preventDefault()
    }
  }
  return (
    <>
      <div
        role="group"
        aria-label={ad}
        onKeyDown={tus}
        onBlur={(o) => void (o.currentTarget.contains(o.relatedTarget) || bitir())}
        // Kutuların arasına ya da yanlarındaki yazıya tıklamak odağı dışarı çıkarıp girişi kapatmasın.
        onMouseDown={(o) => void ((o.target as Element).closest('input, select') || o.preventDefault())}
        style={{ display: 'flex', flexDirection: yon === 'yatay' ? 'row' : 'column', gap: 6 }}
      >
        {children}
      </div>
      <GirisHatasi metin={hata} />
    </>
  )
}

// Yan yana metin kutuları, ör. hedef PSD: parcalar ['D10', 'D50', 'D90'], deger ['≤ 5', '10–20', '≤ 45'].
export function CokluMetinGirisi({ ad, deger, parcalar, onBitir, onVazgec, ilkMetin, zorunlu }: GirisOzellikleri<readonly string[]> & { parcalar: readonly string[] }) {
  const [metinler, setMetinler] = useState(() => parcalar.map((_, i) => (i === 0 ? ilkMetin : undefined) ?? deger[i] ?? ''))
  const [hata, setHata] = useState<string | null>(null)
  const bitti = useRef(false)
  const bitir = (): boolean => {
    if (bitti.current) return true
    const yeni = metinler.map((m) => m.trim())
    if (zorunlu && yeni.every((m) => m === '')) {
      setHata(BOS_BIRAKILAMAZ)
      return false
    }
    bitti.current = true
    if (yeni.every((m, i) => m === (deger[i] ?? ''))) onVazgec()
    else onBitir(yeni)
    return true
  }
  const vazgec = () => {
    bitti.current = true
    onVazgec()
  }
  return (
    <GirisGrubu ad={ad} hata={hata} bitir={bitir} onVazgec={vazgec} yon="yatay">
      {parcalar.map((p, i) => (
        <input
          key={p}
          type="text"
          autoFocus={i === 0}
          aria-label={p}
          aria-invalid={hata !== null}
          placeholder={p}
          value={metinler[i]}
          onChange={(o) => setMetinler(metinler.map((m, j) => (j === i ? o.target.value : m)))}
          style={{ ...GIRIS_STILI, flex: 1, minWidth: 0, padding: '0 8px' }}
        />
      ))}
    </GirisGrubu>
  )
}

export interface SiparisGelen {
  siparis: SayiBirim
  gelen: SayiBirim
}

// Etkin Madde lot tablosunun "Sipariş / gelen miktar" hücresi: alt alta iki miktar. Gelen miktarın birimi seçilmediyse
// siparişinkiyle aynıdır.
export function SiparisGelenGirisi({ ad, deger, birimler, onBitir, onVazgec, ilkMetin }: GirisOzellikleri<SiparisGelen> & { birimler: readonly string[] }) {
  const [siparis, setSiparis] = useState(ilkMetin ?? sayiYaz(deger.siparis.sayi))
  const [gelen, setGelen] = useState(sayiYaz(deger.gelen.sayi))
  const [siparisBirimi, setSiparisBirimi] = useState(deger.siparis.birim || birimler[0] || '')
  const [secilenGelenBirimi, setGelenBirimi] = useState(deger.gelen.birim)
  const gelenBirimi = secilenGelenBirimi || siparisBirimi
  const [hata, setHata] = useState<{ kutu: 'siparis' | 'gelen'; metin: string } | null>(null)
  const bitti = useRef(false)
  const bitir = (): boolean => {
    if (bitti.current) return true
    const s = sayiOku(siparis)
    const g = sayiOku(gelen)
    if ('hata' in s || 'hata' in g) {
      setHata('hata' in s ? { kutu: 'siparis', metin: s.hata } : 'hata' in g ? { kutu: 'gelen', metin: g.hata } : null)
      return false
    }
    bitti.current = true
    // Sayı yokken yalnızca açılıştaki varsayılan birim yüzünden kayıt oluşmaz.
    const ayni = (eski: SayiBirim, sayi: number | null, birim: string) => sayi === eski.sayi && (birim === eski.birim || (sayi === null && eski.birim === ''))
    if (ayni(deger.siparis, s.deger, siparisBirimi) && ayni(deger.gelen, g.deger, gelenBirimi)) onVazgec()
    else onBitir({ siparis: { sayi: s.deger, birim: siparisBirimi }, gelen: { sayi: g.deger, birim: gelenBirimi } })
    return true
  }
  const vazgec = () => {
    bitti.current = true
    onVazgec()
  }
  const satir = (kutu: 'siparis' | 'gelen', etiket: string, metin: string, setMetin: (m: string) => void, birim: string, setBirim: (b: string) => void) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <span aria-hidden="true" style={{ flex: '0 0 44px', fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil }}>
        {etiket}
      </span>
      <input
        type="text"
        autoFocus={kutu === 'siparis'}
        aria-label={`${etiket} miktarı`}
        aria-invalid={hata?.kutu === kutu}
        value={metin}
        onChange={(o) => setMetin(o.target.value)}
        style={{ ...GIRIS_STILI, flex: 1, minWidth: 56 }}
      />
      <select aria-label={`${etiket} miktarı: birim`} value={birim} onChange={(o) => setBirim(o.target.value)} style={{ ...GIRIS_STILI, width: 'auto', padding: '0 6px' }}>
        {/* Kayıttaki birim listeden çıkarılmışsa da görünür ve kaybolmaz. */}
        {(birim !== '' && !birimler.includes(birim) ? [birim, ...birimler] : birimler).map((b) => (
          <option key={b}>{b}</option>
        ))}
      </select>
    </div>
  )
  return (
    <GirisGrubu ad={ad} hata={hata?.metin ?? null} bitir={bitir} onVazgec={vazgec} yon="dikey">
      {satir('siparis', 'Sipariş', siparis, setSiparis, siparisBirimi, setSiparisBirimi)}
      {satir('gelen', 'Gelen', gelen, setGelen, gelenBirimi, setGelenBirimi)}
    </GirisGrubu>
  )
}
