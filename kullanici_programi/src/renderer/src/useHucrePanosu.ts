import { useEffect, useRef, type RefObject } from 'react'

// F2-30, F3-30: Tabloda seçili hücrelerin kopyalanması ve yapıştırılması (Projeler tablosu, Bilgiler tabloları).
export interface PanoSecimi {
  satirlar: number[] // tablodaki sıraları
  sutunlar: number[]
}

// Seçimi Tablo bileşeni tutar; sıralama ve filtre değişince seçilen aralık da değişebildiği için ekranda görünen seçim okunur
// (aria-selected; tutamaç ve menü hücrelerinde yoktur).
function seciliHucreler(kutu: HTMLElement): PanoSecimi {
  const secim = [...kutu.querySelectorAll<HTMLTableRowElement>('tbody tr:not([data-ayrinti])')].map((tr) => [...tr.cells].filter((h) => h.hasAttribute('aria-selected')).flatMap((h, c) => (h.getAttribute('aria-selected') === 'true' ? [c] : [])))
  return { satirlar: secim.flatMap((c, r) => (c.length > 0 ? [r] : [])), sutunlar: secim.find((c) => c.length > 0) ?? [] }
}

// Kopyalama ve yapıştırma olayı, odak bir hücredeyken hücreye değil sayfaya gelir; bu yüzden belgede dinlenir ve yalnızca
// odak tablonun bir hücresindeyse işlenir. Hücre düzenleniyorsa olay düzenleme kutusunundur.
export function useHucrePanosu(kutu: RefObject<HTMLElement>, kopyala: ((secim: PanoSecimi) => string) | undefined, yapistir: ((metin: string, secim: PanoSecimi) => void) | undefined): void {
  const panoda = useRef<(olay: ClipboardEvent) => void>(() => undefined)
  panoda.current = (olay) => {
    const odak = document.activeElement
    if (kopyala === undefined || kutu.current === null || olay.clipboardData === null || !kutu.current.contains(odak) || !odak?.matches('td, th')) return
    const secim = seciliHucreler(kutu.current)
    if (secim.satirlar.length === 0) return
    if (olay.type === 'copy') olay.clipboardData.setData('text/plain', kopyala(secim))
    else {
      const metin = olay.clipboardData.getData('text/plain')
      if (metin === '') return
      yapistir?.(metin, secim)
    }
    olay.preventDefault()
  }
  useEffect(() => {
    const dinle = (olay: ClipboardEvent): void => panoda.current(olay)
    document.addEventListener('copy', dinle)
    document.addEventListener('paste', dinle)
    return () => {
      document.removeEventListener('copy', dinle)
      document.removeEventListener('paste', dinle)
    }
  }, [])
}
