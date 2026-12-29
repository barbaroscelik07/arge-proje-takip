import { useEffect, useRef, useState } from 'react'
import { BOS_FILTRE, saklananFiltre, type Filtre } from './projeFiltresi'

// F4-26: Projeler listesinin filtresi. Seçim bu bilgisayarda saklanır, program yeniden açılınca durur.
export function useProjeFiltresi(): [Filtre, (f: Filtre) => void] {
  const [filtre, setFiltre] = useState(BOS_FILTRE)
  const degisti = useRef(false) // saklanan seçim gelmeden kullanıcı seçim yaptıysa onunki geçerlidir
  useEffect(() => {
    void window.arge.tercihler?.().then((t) => degisti.current || setFiltre(saklananFiltre(t.projeFiltresi)))
  }, [])
  const degistir = (f: Filtre): void => {
    degisti.current = true
    setFiltre(f)
    void window.arge.tercihYaz?.({ projeFiltresi: f }).catch(() => undefined) // saklanamadı: bu çalışmada yine geçerlidir
  }
  return [filtre, degistir]
}
