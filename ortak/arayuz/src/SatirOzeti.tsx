import { useEffect, useRef, type ReactNode } from 'react'
import { Dugme } from './Dugme'
import { YukariOkIkonu } from './ikonlar'
import { IKON_DUGMESI } from './IslemMenusu'
import { gorunenAralik, kaydirmaAlani } from './kaydirma'
import { RENKLER, YAZI_BOYUTU } from './tema'

const PAY = 12 // özetin altı ile ekranın altı arasında bırakılan yer, px

export interface SatirOzetiOzellikleri {
  ad: string // ör. ürün adı
  acAdi: string // ör. "Proje kartını aç"
  onAc: () => void
  onKapat: () => void
  children: ReactNode
}

// Listede tıklanan satırın hemen altında açılan özet (F4-21; TASARIM.md "Proje özetinin satırın altında açılması"; çizim
// "Projeler · özet satırın altında"). Tablo'nun "ozet" özelliğiyle kullanılır.
export function SatirOzeti({ ad, acAdi, onAc, onKapat, children }: SatirOzetiOzellikleri) {
  const kap = useRef<HTMLDivElement>(null)

  // Altı ekrana sığmıyorsa liste, özet görünecek kadar kayar; satırı ekrandan çıkaracak kadar kaymaz. İçerik sonradan
  // geliyorsa boyu değiştikçe yinelenir. Kullanıcı bir şey yapınca bırakılır.
  useEffect(() => {
    const oge = kap.current
    const satir = oge?.closest('tr')?.previousElementSibling
    if (!oge || !satir) return
    const goster = () => {
      const k = oge.getBoundingClientRect()
      if (k.height === 0) return // ekran gizli
      const alan = kaydirmaAlani(oge)
      const { ust, alt } = gorunenAralik(alan)
      const kayma = Math.min(k.bottom + PAY - alt, satir.getBoundingClientRect().top - ust)
      if (kayma <= 0) return
      // Yukarıda yeri tutulan boşluk varsa (Tablo) önce o kısalır: satır aynı kadar yukarı çıkar, boşluk da küçülür.
      const bosluk = satir.parentElement?.querySelector<HTMLElement>('[data-bosluk] td')
      const bosluktan = bosluk ? Math.min(kayma, bosluk.offsetHeight) : 0
      if (bosluk) bosluk.style.height = `${bosluk.offsetHeight - bosluktan}px`
      if (kayma > bosluktan) alan.scrollTop += kayma - bosluktan
    }
    goster()
    if (typeof ResizeObserver === 'undefined') return
    const izleyici = new ResizeObserver(goster)
    izleyici.observe(oge)
    const birak = () => {
      izleyici.disconnect()
      for (const olay of ['wheel', 'pointerdown', 'keydown']) window.removeEventListener(olay, birak, true)
    }
    for (const olay of ['wheel', 'pointerdown', 'keydown']) window.addEventListener(olay, birak, true)
    return birak
  }, [])

  return (
    <div
      ref={kap}
      role="region"
      aria-label={`${ad} özeti`}
      style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '16px 20px 20px', borderLeft: `4px solid ${RENKLER.camgobegi}`, fontSize: YAZI_BOYUTU.tablo, textAlign: 'left', cursor: 'auto' }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <span style={{ flex: '1 1 200px', minWidth: 0, fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil, overflowWrap: 'anywhere' }}>{ad} · özet</span>
        <Dugme tur="ana" onTikla={onAc}>
          {acAdi}
        </Dugme>
        <button type="button" aria-label="Özeti kapat" title="Özeti kapat" onClick={onKapat} style={IKON_DUGMESI}>
          <YukariOkIkonu />
        </button>
      </div>
      {children}
    </div>
  )
}
