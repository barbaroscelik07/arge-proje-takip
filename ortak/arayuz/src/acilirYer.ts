import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react'

const EN_COK_YUKSEKLIK = 240
export const MENU_GENISLIGI = 170
const KENAR_PAYI = 8

// Açılan listenin ve menünün yeri. Kaydırılan bir tablonun içinde kesilmesin diye pencereye göre (fixed) yerleştirilir
// ve bağlı olduğu kutuyu izler. Altta yer yoksa üstte açılır.
//   'kutu': kutunun sol kenarına hizalanır ve en az kutu kadar geniştir (açılır liste).
//   'sol', 'sag': MENU_GENISLIGI genişliğindeki menü düğmenin o kenarına hizalanır; pencereye sığmazsa öteki kenarına.
export function useAcilirYer(kutu: RefObject<HTMLElement>, acik: boolean, hiza: 'kutu' | 'sol' | 'sag' = 'kutu'): CSSProperties {
  const [yer, setYer] = useState<CSSProperties>({ visibility: 'hidden' })
  useLayoutEffect(() => {
    if (!acik) return
    const yerlestir = () => {
      const k = kutu.current?.getBoundingClientRect()
      if (!k) return
      const altta = window.innerHeight - k.bottom
      const uste = altta < EN_COK_YUKSEKLIK && k.top > altta
      const genislik = document.documentElement.clientWidth
      const saga = hiza === 'sag' ? k.right - MENU_GENISLIGI >= KENAR_PAYI : hiza === 'sol' && k.left + MENU_GENISLIGI > genislik - KENAR_PAYI
      setYer({
        ...(hiza === 'kutu' ? { left: k.left, minWidth: k.width } : { width: MENU_GENISLIGI, ...(saga ? { right: genislik - k.right } : { left: k.left }) }),
        maxHeight: Math.min(EN_COK_YUKSEKLIK, (uste ? k.top : altta) - 12),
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
  }, [kutu, acik, hiza])
  return { position: 'fixed', zIndex: 10, boxSizing: 'border-box', overflowY: 'auto', ...yer }
}
