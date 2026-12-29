import { useLayoutEffect, useState, type FocusEvent } from 'react'

// F4-29, F4-30: Boşken yer kaplamayan uzun metinler (Proje Durumu bölümünün açıklama kutuları, etkin madde kartının iki metni): dolu olan
// kendi kutusunda, boş olan altta "+ Ad" düğmesiyle görünür (MetinEkleme). Kullanıcı yazarken kart yenilenir ve başkası o metni
// doldurur ya da boşaltırsa kutu, çıkılana kadar açıldığı yerde kalır; yoksa yazı ekrandan kalkardı. Çıkınca verilen yazı, kutu
// açılırken görülen hale göre değerlendirilir (F3-50: çakışma sorulur).
// yazma: metinleri gösteren öğeye verilir; dolu kutuda tek metin, "+ Ad" düğmelerinin kutusunda boşların hepsi. Ada yalnızca bu
// metinler arasında bakılır: kullanıcının aynı adlı kendi alanı olabilir.
export function useBosMetinler<M extends { kimlik: string; ad: string }>(metinler: readonly M[], dolu: (m: M) => boolean): { dolular: M[]; boslar: M[]; yazma: (gosterilen: readonly M[]) => { onFocusCapture: (e: FocusEvent) => void } } {
  const [yazilan, setYazilan] = useState<{ kutu: Element; kimlik: string; dolu: boolean } | null>(null) // açık kutu ve açıldığı yer
  useLayoutEffect(() => {
    if (yazilan?.kutu.isConnected === false) setYazilan(null) // yazma bitti, kutu ekrandan kalktı
  })
  const doluMu = (m: M): boolean => (yazilan?.kimlik === m.kimlik ? yazilan.dolu : dolu(m))
  return {
    dolular: metinler.filter(doluMu),
    boslar: metinler.filter((m) => !doluMu(m)),
    yazma: (gosterilen) => ({
      onFocusCapture: ({ target }) => {
        const m = target instanceof HTMLTextAreaElement ? gosterilen.find((x) => x.ad === target.getAttribute('aria-label')) : undefined
        if (m !== undefined) setYazilan({ kutu: target, kimlik: m.kimlik, dolu: doluMu(m) })
      }
    })
  }
}
