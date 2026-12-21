import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react'

const EN_COK_YUKSEKLIK = 240

// Açılan listenin ve menünün yeri. Kaydırılan bir tablonun içinde kesilmesin diye pencereye göre (fixed) yerleştirilir
// ve bağlı olduğu kutuyu izler. Altta yer yoksa üstte açılır. "sag": kutunun sağ kenarına hizalanır; verilmezse sol
// kenara hizalanır ve en az kutu kadar geniş olur.
export function useAcilirYer(kutu: RefObject<HTMLElement>, acik: boolean, sag = false): CSSProperties {
  const [yer, setYer] = useState<CSSProperties>({ visibility: 'hidden' })
  useLayoutEffect(() => {
    if (!acik) return
    const yerlestir = () => {
      const k = kutu.current?.getBoundingClientRect()
      if (!k) return
      const altta = window.innerHeight - k.bottom
      const uste = altta < EN_COK_YUKSEKLIK && k.top > altta
      setYer({
        ...(sag ? { right: document.documentElement.clientWidth - k.right } : { left: k.left, minWidth: k.width }),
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
  }, [kutu, acik, sag])
  return { position: 'fixed', zIndex: 10, boxSizing: 'border-box', overflowY: 'auto', ...yer }
}
