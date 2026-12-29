import { useLayoutEffect, useState, type RefObject } from 'react'

// F2-32a (TASARIM.md "Projeler tablosunda düzenleme" 6): İlerleme çubukları en az bu genişlikte çizilebiliyorsa görünür.
export const EN_AZ_CUBUK_PX = 40

// Satırlardaki çubuklar (açık özetinkiler değil) çizildikten sonra ölçülür; biri bile dar kalıyorsa false döner (bütün çubuklar birlikte gizlenir).
// Tablonun genişliği ya da satırlar değişince yeniden denenir. Ölçüm ekrana çizilmeden yapıldığı için titreme olmaz.
export function useCubuklarSigar(kutu: RefObject<HTMLElement>, satirlar: unknown): boolean {
  const [genislik, setGenislik] = useState(0)
  const [sigar, setSigar] = useState(true)
  useLayoutEffect(() => {
    if (kutu.current === null || typeof ResizeObserver === 'undefined') return
    const g = new ResizeObserver(([x]) => setGenislik(x.contentRect.width))
    g.observe(kutu.current)
    return () => g.disconnect()
  }, [kutu])
  useLayoutEffect(() => setSigar(true), [genislik, satirlar])
  useLayoutEffect(() => {
    if (!sigar || kutu.current === null || kutu.current.clientWidth === 0) return // görünmeyen tablo ölçülmez
    const cubuklar = [...kutu.current.querySelectorAll<HTMLElement>('tr:not([data-ayrinti]) [role="progressbar"]')]
    if (cubuklar.some((c) => c.offsetWidth < EN_AZ_CUBUK_PX)) setSigar(false)
  }, [kutu, sigar, genislik, satirlar])
  return sigar
}
