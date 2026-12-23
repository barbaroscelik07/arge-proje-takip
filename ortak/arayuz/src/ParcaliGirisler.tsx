import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useAcilirYer } from './acilirYer'
import { sayiOku, sayiYaz } from './bicim'
import { ACILIR_STILI, kucuk, SECENEK_STILI } from './girisler'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'
import { BOS_BIRAKILAMAZ, GIRIS_STILI, GirisHatasi, type GirisOzellikleri } from './YaziliGiris'

// Tek alanda ya da hücrede birden çok kutusu olan girişler. Kutular arasında Tab ile geçilir; Enter, gruptan çıkmak ya
// da son kutudan Tab bitirir; Esc vazgeçer.
interface GrupOzellikleri {
  ad?: string // verilmezse kutuların kendi adları yeterlidir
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
        role={ad === undefined ? undefined : 'group'}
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

export interface SayiBirim {
  sayi: number | null
  birim: string
}

interface BirimOzellikleri {
  birimler: readonly string[]
  // Listede olmayan birim de yazılabilir (F2-11m); verilmezse birim yalnızca listeden seçilir.
  serbestBirim?: boolean
}

// Birimin listedeki sırası: önce harfi harfine aynısı ("mM" ile "MM" ayrı birimlerdir), yoksa yalnızca büyük/küçük
// harfte ayrılanı ("KG" → "kg"). Listede yoksa -1.
function birimSirasi(birim: string, birimler: readonly string[]): number {
  const ayni = birimler.indexOf(birim.trim())
  return ayni >= 0 ? ayni : birimler.findIndex((b) => kucuk(b) === kucuk(birim))
}

function BirimKutusu({ ad, birim, onDegis, birimler, serbestBirim = false }: BirimOzellikleri & { ad: string; birim: string; onDegis: (birim: string) => void }) {
  const [acik, setAcik] = useState(false)
  const kutu = useRef<HTMLInputElement>(null)
  const liste = useRef<HTMLUListElement>(null)
  const kimlik = useId()
  const yer = useAcilirYer(kutu, acik)
  const sira = birimSirasi(birim, birimler)
  useEffect(() => {
    if (acik) liste.current?.children[sira]?.scrollIntoView?.({ block: 'nearest' })
  }, [acik, sira])

  if (!serbestBirim) {
    return (
      <select aria-label={ad} value={birim} onChange={(o) => onDegis(o.target.value)} style={{ ...GIRIS_STILI, width: 'auto', padding: '0 6px' }}>
        {/* Kayıttaki birim listeden çıkarılmışsa da görünür ve kaybolmaz. */}
        {(birim !== '' && !birimler.includes(birim) ? [birim, ...birimler] : birimler).map((b) => (
          <option key={b}>{b}</option>
        ))}
      </select>
    )
  }
  return (
    <>
      <input
        ref={kutu}
        type="text"
        role="combobox"
        aria-label={ad}
        aria-expanded={acik}
        aria-controls={kimlik}
        aria-activedescendant={acik && sira >= 0 ? `${kimlik}-${sira}` : undefined}
        value={birim}
        onFocus={(o) => {
          setAcik(true)
          o.currentTarget.select()
        }}
        onBlur={() => setAcik(false)}
        onChange={(o) => onDegis(o.target.value)}
        onKeyDown={(o) => {
          if (o.key !== 'ArrowDown' && o.key !== 'ArrowUp') return
          o.preventDefault()
          // Oklar, açılır listedeki gibi değeri doğrudan değiştirir; ayrıca onaylamak gerekmez.
          const son = birimler.length - 1
          onDegis(birimler[o.key === 'ArrowDown' ? Math.min(son, sira + 1) : sira < 0 ? son : Math.max(0, sira - 1)] ?? birim)
        }}
        style={{ ...GIRIS_STILI, width: 72, flex: 'none', padding: '0 8px' }}
      />
      {acik && (
        <ul ref={liste} id={kimlik} role="listbox" aria-label={ad} style={{ ...ACILIR_STILI, ...yer }}>
          {birimler.map((b, i) => (
            <li
              key={b}
              id={`${kimlik}-${i}`}
              role="option"
              aria-selected={i === sira}
              onClick={() => {
                onDegis(b)
                setAcik(false)
              }}
              style={{
                ...SECENEK_STILI,
                background: i === sira ? RENKLER.vurguZemini : 'transparent',
                fontWeight: i === sira ? YAZI_KALINLIGI.yariKalin : YAZI_KALINLIGI.normal
              }}
            >
              {b}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

// Girilen miktarı okur. Listeden seçilen birim olduğu gibi verilir; serbest yazılanın listedeki yazılışı alınır ve sayı
// varken boş olamaz. Kullanıcı bir şey değiştirmediyse kayıttaki değer olduğu gibi kalır.
function miktarOku(eski: SayiBirim, metin: string, birim: string, { birimler, serbestBirim }: BirimOzellikleri): { deger: SayiBirim } | { hata: string } {
  const sayi = sayiOku(metin)
  if ('hata' in sayi) return sayi
  if (sayi.deger === eski.sayi && birim === eski.birim) return { deger: eski }
  if (!serbestBirim) return { deger: { sayi: sayi.deger, birim } }
  const yazilis = birimler[birimSirasi(birim, birimler)] ?? birim.trim()
  if (sayi.deger !== null && yazilis === '') return { hata: 'Birimi yazın ya da listeden seçin.' }
  return { deger: { sayi: sayi.deger, birim: yazilis } }
}

// Sayı yokken yalnızca açılıştaki varsayılan birim yüzünden kayıt oluşmaz.
const miktarAyni = (eski: SayiBirim, yeni: SayiBirim) => yeni.sayi === eski.sayi && (yeni.birim === eski.birim || (yeni.sayi === null && eski.birim === ''))

export function SayiBirimGirisi(o: GirisOzellikleri<SayiBirim> & BirimOzellikleri) {
  const { ad, deger, birimler, serbestBirim, onBitir, onVazgec, ilkMetin, zorunlu } = o
  const [metin, setMetin] = useState(ilkMetin ?? sayiYaz(deger.sayi))
  const [birim, setBirim] = useState(deger.birim || birimler[0] || '')
  const [hata, setHata] = useState<string | null>(null)
  const bitti = useRef(false)
  const bitir = (): boolean => {
    if (bitti.current) return true
    const okunan = miktarOku(deger, metin, birim, o)
    const yeniHata = 'hata' in okunan ? okunan.hata : zorunlu && okunan.deger.sayi === null ? BOS_BIRAKILAMAZ : null
    if (yeniHata !== null || 'hata' in okunan) {
      setHata(yeniHata)
      return false
    }
    bitti.current = true
    if (miktarAyni(deger, okunan.deger)) onVazgec()
    else onBitir(okunan.deger)
    return true
  }
  const vazgec = () => {
    bitti.current = true
    onVazgec()
  }
  return (
    <GirisGrubu hata={hata} bitir={bitir} onVazgec={vazgec} yon="yatay">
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
      <BirimKutusu ad={`${ad}: birim`} birim={birim} onDegis={setBirim} birimler={birimler} serbestBirim={serbestBirim} />
    </GirisGrubu>
  )
}

// Alt alta duran kutuların satırı: solda kutunun adı.
function KutuSatiri({ etiket, genislik, children }: { etiket: string; genislik: number; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <span aria-hidden="true" style={{ flex: `0 0 ${genislik}px`, fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil }}>
        {etiket}
      </span>
      {children}
    </div>
  )
}

export interface SiparisGelen {
  siparis: SayiBirim
  gelen: SayiBirim
}

// Etkin Madde lot tablosunun "Sipariş / gelen miktar" hücresi (F2-11l): alt alta iki miktar. Gelen miktarın birimi
// seçilmediyse siparişinkiyle aynıdır.
export function SiparisGelenGirisi(o: GirisOzellikleri<SiparisGelen> & BirimOzellikleri) {
  const { ad, deger, birimler, serbestBirim, onBitir, onVazgec, ilkMetin } = o
  const [siparis, setSiparis] = useState(ilkMetin ?? sayiYaz(deger.siparis.sayi))
  const [gelen, setGelen] = useState(sayiYaz(deger.gelen.sayi))
  const [siparisBirimi, setSiparisBirimi] = useState(deger.siparis.birim || birimler[0] || '')
  const [secilenGelenBirimi, setGelenBirimi] = useState<string | null>(deger.gelen.birim || null)
  const gelenBirimi = secilenGelenBirimi ?? siparisBirimi
  const [hata, setHata] = useState<{ kutu: 'siparis' | 'gelen'; metin: string } | null>(null)
  const bitti = useRef(false)
  const bitir = (): boolean => {
    if (bitti.current) return true
    const s = miktarOku(deger.siparis, siparis, siparisBirimi, o)
    const g = miktarOku(deger.gelen, gelen, gelenBirimi, o)
    if ('hata' in s) setHata({ kutu: 'siparis', metin: s.hata })
    else if ('hata' in g) setHata({ kutu: 'gelen', metin: g.hata })
    else {
      bitti.current = true
      if (miktarAyni(deger.siparis, s.deger) && miktarAyni(deger.gelen, g.deger)) onVazgec()
      else onBitir({ siparis: s.deger, gelen: g.deger })
      return true
    }
    return false
  }
  const vazgec = () => {
    bitti.current = true
    onVazgec()
  }
  const satir = (kutu: 'siparis' | 'gelen', etiket: string, metin: string, setMetin: (m: string) => void, birim: string, setBirim: (b: string) => void) => (
    <KutuSatiri etiket={etiket} genislik={44}>
      <input
        type="text"
        autoFocus={kutu === 'siparis'}
        aria-label={`${etiket} miktarı`}
        aria-invalid={hata?.kutu === kutu}
        value={metin}
        onChange={(e) => setMetin(e.target.value)}
        style={{ ...GIRIS_STILI, flex: 1, minWidth: 56 }}
      />
      <BirimKutusu ad={`${etiket} miktarı: birim`} birim={birim} onDegis={setBirim} birimler={birimler} serbestBirim={serbestBirim} />
    </KutuSatiri>
  )
  return (
    <GirisGrubu ad={ad} hata={hata?.metin ?? null} bitir={bitir} onVazgec={vazgec} yon="dikey">
      {satir('siparis', 'Sipariş', siparis, setSiparis, siparisBirimi, setSiparisBirimi)}
      {satir('gelen', 'Gelen', gelen, setGelen, gelenBirimi, setGelenBirimi)}
    </GirisGrubu>
  )
}

// Yan yana metin kutuları (F2-11l), ör. hedef PSD: parcalar ['D10', 'D50', 'D90'], deger ['≤ 5', '10–20', '≤ 45'].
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

export interface VarYokBelge {
  durum: 'Var' | 'Yok' | null // null: seçilmemiş
  belge_no: string
  versiyon: string
}

// DMF ve CEP hücresi (F2-11m): Var/Yok, belge no ve istenirse versiyon. Belge bilgisi yalnızca "Var" iken görünür;
// "Yok" seçilince silinmez, verilen değerde durur ve yeniden "Var" seçilince geri gelir.
export function VarYokBelgeGirisi({ ad, deger, versiyonlu = false, onBitir, onVazgec, ilkMetin }: GirisOzellikleri<VarYokBelge> & { versiyonlu?: boolean }) {
  const [durum, setDurum] = useState<VarYokBelge['durum']>(() => {
    const harf = kucuk(ilkMetin ?? '') // hücrenin üzerinde "v" ya da "y" yazmak seçer
    return harf === 'v' ? 'Var' : harf === 'y' ? 'Yok' : deger.durum
  })
  const [belgeNo, setBelgeNo] = useState(deger.belge_no)
  const [versiyon, setVersiyon] = useState(deger.versiyon)
  const bitti = useRef(false)
  const bitir = (): boolean => {
    if (bitti.current) return true
    bitti.current = true
    const yeni = { durum, belge_no: belgeNo.trim(), versiyon: versiyon.trim() }
    if (yeni.durum === deger.durum && yeni.belge_no === deger.belge_no && yeni.versiyon === deger.versiyon) onVazgec()
    else onBitir(yeni)
    return true
  }
  const vazgec = () => {
    bitti.current = true
    onVazgec()
  }
  const kutu = (etiket: string, metin: string, setMetin: (m: string) => void) => (
    <KutuSatiri etiket={etiket} genislik={54}>
      <input type="text" aria-label={`${ad}: ${etiket}`} value={metin} onChange={(o) => setMetin(o.target.value)} style={{ ...GIRIS_STILI, flex: 1, minWidth: 90 }} />
    </KutuSatiri>
  )
  return (
    <GirisGrubu ad={ad} hata={null} bitir={bitir} onVazgec={vazgec} yon="dikey">
      <select autoFocus aria-label={`${ad}: Var / Yok`} value={durum ?? ''} onChange={(o) => setDurum((o.target.value || null) as VarYokBelge['durum'])} style={{ ...GIRIS_STILI, padding: '0 6px' }}>
        <option value="">—</option>
        <option>Var</option>
        <option>Yok</option>
      </select>
      {durum === 'Var' && kutu('Belge no', belgeNo, setBelgeNo)}
      {durum === 'Var' && versiyonlu && kutu('Versiyon', versiyon, setVersiyon)}
    </GirisGrubu>
  )
}
