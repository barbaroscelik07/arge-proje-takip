// Öğeyi taşıyan, şu an dikey kaydırılabilen en yakın alan; yoksa sayfa.
export function kaydirmaAlani(oge: Element): Element {
  for (let e = oge.parentElement; e; e = e.parentElement) {
    if (e.scrollHeight > e.clientHeight && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e
  }
  return document.scrollingElement ?? document.documentElement
}

// Kaydırma alanının ekranda görünen üst ve alt sınırı.
export function gorunenAralik(alan: Element): { ust: number; alt: number } {
  if (alan === document.scrollingElement || alan === document.documentElement) return { ust: 0, alt: window.innerHeight }
  const k = alan.getBoundingClientRect()
  return { ust: Math.max(0, k.top), alt: Math.min(window.innerHeight, k.top + alan.clientHeight) }
}
