import { useEffect, useRef } from 'react'

// Ctrl+Z dinleyicisi (F2-32 tablo, F2-41c proje kartı). Giriş kutusunda Ctrl+Z yazılanı geri alır; açık pencere önce
// kapatılır.
export function useCtrlZ(acik: boolean, geriAl: () => void): void {
  const tus = useRef<(olay: KeyboardEvent) => void>(() => undefined)
  tus.current = (olay) => {
    if (!olay.ctrlKey || olay.shiftKey || olay.altKey || olay.key.toLowerCase() !== 'z' || olay.repeat || !acik) return
    if ((olay.target instanceof Element && olay.target.closest('input, textarea, select') !== null) || document.querySelector('dialog[open]') !== null) return
    olay.preventDefault()
    geriAl()
  }
  useEffect(() => {
    const dinle = (olay: KeyboardEvent): void => tus.current(olay)
    document.addEventListener('keydown', dinle)
    return () => document.removeEventListener('keydown', dinle)
  }, [])
}
