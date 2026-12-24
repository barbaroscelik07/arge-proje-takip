import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react'

const EN_COK_YUKSEKLIK = 240
export const MENU_GENISLIGI = 170
const KENAR_PAYI = 8

// Açılan listenin ve menünün yeri. Kaydırılan bir tablonun içinde kesilmesin diye pencereye göre (fixed) yerleştirilir
// ve bağlı olduğu kutuyu izler. Altta yer yoksa üstte açılır.
//   'kutu': kutunun sol kenarına hizalanır ve en az kutu kadar geniştir (açılır liste).
//   'sol', 'sag': genislik kadar geniş (verilmezse MENU_GENISLIGI) menü düğmenin o kenarına hizalanır; pencereye sığmazsa öteki kenarına.
export function useAcilirYer(kutu: RefObject<HTMLElement>, acik: boolean, hiza: 'kutu' | 'sol' | 'sag' = 'kutu', genislik = MENU_GENISLIGI): CSSProperties {
  const [yer, setYer] = useState<CSSProperties>({ visibility: 'hidden' })
  useLayoutEffect(() => {
    if (!acik) return
    const yerlestir = () => {
      const k = kutu.current?.getBoundingClientRect()
      if (!k) return
      const altta = window.innerHeight - k.bottom
      const uste = altta < EN_COK_YUKSEKLIK && k.top > altta
      const pencere = document.documentElement.clientWidth
      const saga = hiza === 'sag' ? k.right - genislik >= KENAR_PAYI : hiza === 'sol' && k.left + genislik > pencere - KENAR_PAYI
      setYer({
        ...(hiza === 'kutu' ? { left: k.left, minWidth: k.width } : { width: genislik, ...(saga ? { right: pencere - k.right } : { left: k.left }) }),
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
  }, [kutu, acik, hiza, genislik])
  return { position: 'fixed', zIndex: 10, boxSizing: 'border-box', overflowY: 'auto', ...yer }
}
