import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { UzunMetinGirisi } from './girisler'
import { EkleDugmesi } from './KartParcalari'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export interface MetinEklemeOzellikleri {
  // Yalnızca boş olanlar verilir, ör. { kimlik: 'patent', ad: 'Patent' }. Dolu olanları program kendi kutusunda gösterir.
  alanlar: readonly { kimlik: string; ad: string }[]
  // Dönen söz bitene kadar yazılan metin yerinde görünür; sonra alan dolmuşsa program onu alanlar'dan çıkarmış olur.
  onEkle: (kimlik: string, metin: string) => void | Promise<unknown>
  // "Proje Durumu ve Açıklamalar"daki çerçeveli kutu; verilmezse kart alanı görünüşündedir (etkin madde kartı).
  cerceveli?: boolean
}

// Boş metin kutuları yer kaplamaz (F4-23; TASARIM.md "Proje Durumu ve Açıklamalar", "Etkin madde kartı"): her biri "+ Ad"
// düğmesidir. Basınca kutu yazmaya açılır; boş bırakılırsa ya da Esc'ye basılırsa yeniden düğmeye döner.
export function MetinEkleme({ alanlar, onEkle, cerceveli = false }: MetinEklemeOzellikleri) {
  const [acik, setAcik] = useState<string | null>(null)
  const [verilen, setVerilen] = useState<Readonly<Record<string, string>>>({}) // kaydı süren metinler
  const kap = useRef<HTMLDivElement>(null)
  const odaklanacak = useRef<string | null>(null)
  useLayoutEffect(() => {
    if (acik !== null || odaklanacak.current === null) return
    const yer = [...(kap.current?.querySelectorAll<HTMLElement>('[data-ekle]') ?? [])].find((e) => e.dataset.ekle === odaklanacak.current)
    yer?.querySelector('button')?.focus()
    odaklanacak.current = null
  }, [acik])

  // Kutudan başka bir düğmeye basarak çıkılınca kutu kısalır ya da kalkar; düğme farenin altından kaymasın ve tıklama
  // kaybolmasın diye yerleşim, fare bırakılana kadar değişmez.
  const [tutulanBoy, setTutulanBoy] = useState<number | undefined>(undefined)
  const fareBasili = useRef(false)
  useEffect(() => {
    const basildi = () => void (fareBasili.current = true)
    const birakildi = () => void (fareBasili.current = false)
    const olaylar = [['pointerdown', basildi], ['pointerup', birakildi], ['pointercancel', birakildi]] as const
    for (const [ad, is] of olaylar) window.addEventListener(ad, is, true)
    return () => {
      for (const [ad, is] of olaylar) window.removeEventListener(ad, is, true)
    }
  }, [])
  const fareBirakilinca = (is: () => void) => {
    if (!fareBasili.current) return is()
    const sonra = () => {
      window.removeEventListener('pointerup', sonra)
      window.removeEventListener('pointercancel', sonra)
      setTimeout(is) // tıklama da işlensin
    }
    window.addEventListener('pointerup', sonra)
    window.addEventListener('pointercancel', sonra)
  }

  const kutular = alanlar.filter((a) => a.kimlik === acik || a.kimlik in verilen)
  const dugmeler = alanlar.filter((a) => !kutular.includes(a))
  if (alanlar.length === 0) return null

  const vazgec = (kimlik: string) => {
    // Klavyeyle bittiyse odak düğmeye döner; başka yere tıklanarak bittiyse dönmez.
    if (kap.current?.contains(document.activeElement)) odaklanacak.current = kimlik
    fareBirakilinca(() => setAcik((a) => (a === kimlik ? null : a)))
  }
  const ver = async (kimlik: string, metin: string) => {
    if (fareBasili.current) {
      setTutulanBoy(kap.current?.querySelector<HTMLElement>('[data-yaziliyor]')?.offsetHeight)
      fareBirakilinca(() => setTutulanBoy(undefined))
    }
    setAcik((a) => (a === kimlik ? null : a))
    setVerilen((v) => ({ ...v, [kimlik]: metin }))
    try {
      await onEkle(kimlik, metin)
    } finally {
      setVerilen(({ [kimlik]: _, ...kalan }) => kalan)
    }
  }

  return (
    <div ref={kap} style={{ display: 'flex', flexDirection: 'column', gap: cerceveli ? 16 : 12 }}>
      {kutular.map((a) => (
        <div
          key={a.kimlik}
          role="group"
          data-yaziliyor={a.kimlik === acik || undefined}
          aria-label={a.ad}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: cerceveli ? 8 : 4,
            boxSizing: 'border-box',
            minHeight: a.kimlik in verilen ? tutulanBoy : undefined,
            ...(cerceveli ? { border: `1px solid ${RENKLER.cizgi}`, borderRadius: 12, padding: '14px 16px' } : {})
          }}
        >
          <span aria-hidden="true" style={cerceveli ? { fontSize: 14.5, fontWeight: YAZI_KALINLIGI.yariKalin } : { fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.orta, color: RENKLER.yaziIkincil }}>
            {a.ad}
          </span>
          {a.kimlik in verilen ? (
            <span style={{ fontSize: YAZI_BOYUTU.govde, lineHeight: 1.55, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{verilen[a.kimlik]}</span>
          ) : (
            <div>
              <UzunMetinGirisi ad={a.ad} deger="" onVazgec={() => vazgec(a.kimlik)} onBitir={(m) => void ver(a.kimlik, m)} />
            </div>
          )}
        </div>
      ))}
      {dugmeler.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {dugmeler.map((a) => (
            <span key={a.kimlik} data-ekle={a.kimlik} style={{ display: 'inline-flex' }}>
              <EkleDugmesi ad={a.ad} onTikla={() => setAcik(a.kimlik)} />
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
