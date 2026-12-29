import { useLayoutEffect, useState, type FocusEvent } from 'react'

// F4-29, F4-30: Boşken yer kaplamayan uzun metinler (Proje Durumu bölümünün açıklama kutuları, etkin madde kartının iki metni): dolu olan
// kendi kutusunda, boş olan altta "+ Ad" düğmesiyle görünür (MetinEkleme). Kullanıcı yazarken kart yenilenir ve başkası o metni
// doldurur ya da boşaltırsa kutu, çıkılana kadar açıldığı yerde kalır; yoksa yazı ekrandan kalkardı. Çıkınca verilen yazı, kutu
// açılırken görülen hale göre değerlendirilir (F3-50: çakışma sorulur).
export function useBosMetinler<M extends { ad: string }>(metinler: readonly M[], dolu: (m: M) => boolean): { dolular: M[]; boslar: M[]; yazma: { onFocusCapture: (e: FocusEvent) => void } } {
  const [yazilan, setYazilan] = useState<{ kutu: Element; ad: string; dolu: boolean } | null>(null) // açık kutu ve açıldığı yer
  useLayoutEffect(() => {
    if (yazilan?.kutu.isConnected === false) setYazilan(null) // yazma bitti, kutu ekrandan kalktı
  })
  const doluMu = (m: M): boolean => (yazilan?.ad === m.ad ? yazilan.dolu : dolu(m))
  return {
    dolular: metinler.filter(doluMu),
    boslar: metinler.filter((m) => !doluMu(m)),
    // Kutuları saran öğeye verilir.
    yazma: {
      onFocusCapture: ({ target }) => {
        const m = target instanceof HTMLTextAreaElement ? metinler.find((x) => x.ad === target.getAttribute('aria-label')) : undefined
        setYazilan(m === undefined ? null : { kutu: target, ad: m.ad, dolu: doluMu(m) })
      }
    }
  }
}
