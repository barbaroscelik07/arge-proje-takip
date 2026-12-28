import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import type { ArayuzProjeKarti, BilgiDosyalari, GeriAlmaSonucu, KartIslemi } from '../../kopru'
import { acikOgeler, degisiklikVerildi, verenOge } from './yarimYazi'

export interface AcikKart {
  kart: ArayuzProjeKarti | null // null: ilk okuma sürüyor
  yenidenOku: () => void
  degistir: (islem: KartIslemi) => Promise<string | undefined> // eklenen bölümün ya da alanın kimliği (F2-35)
  geriAl: () => Promise<Extract<GeriAlmaSonucu, { durum: 'alındı' }> | null> // F2-41c; null: geri alınan işlem yok
  yazilmadi: YazilmayanIslem | null // son işlem alınmadı: ekrandaki değer eski halindedir
}
export interface YazilmayanIslem {
  islem?: KartIslemi // geri almada yok
  hata?: string // veri katmanının hata kodu; köprü yanıt vermediyse yok
}

// F2-33: Açık projenin kartı: açılınca, düzenli yenilemede ve özetler değişince (surum) okunur.
// F2-34: İşlemler sırayla, her biri bir öncekinin sonucuna uygulanır. Okuma sürerken işlem yapıldıysa okunan (eski) veri
// kullanılmaz, yeniden okunur; böylece ekrandaki değer geri dönmez.
// F3-50: Kutu ya da pencere açıkken kart yenilendiyse değişiklik, açılırken görülen karta göre verilir (taban;
// kutudanDegistirme.ts): aynı alanı bu arada başkası değiştirdiyse değeri ezilmez, çakışma sorulur (cakisti).
export function useProjeKarti(kimlik: string, surum: unknown, alan: RefObject<HTMLElement>, cakisti: () => void): AcikKart {
  const [kart, setKart] = useState<ArayuzProjeKarti | null>(null)
  const [okuma, setOkuma] = useState(0)
  const [yazilmadi, setYazilmadi] = useState<YazilmayanIslem | null>(null)
  const son = useRef<ArayuzProjeKarti | null>(null)
  const sira = useRef<Promise<unknown>>(Promise.resolve())
  const islemSayisi = useRef(0)
  const tabanlar = useRef(new WeakMap<HTMLElement, BilgiDosyalari>()) // açık kutu ya da pencere → açılırken görülen veriler
  const cakisinca = useRef(cakisti)
  cakisinca.current = cakisti
  const yenidenOku = useCallback(() => setOkuma((n) => n + 1), [])
  const goster = (k: ArayuzProjeKarti): void => {
    son.current = k
    setKart(k)
  }

  useEffect(() => {
    let guncel = true // daha yeni bir okuma başladıysa geç gelen yanıt kullanılmaz
    void (async () => {
      await sira.current
      // F2-52: Kart açılırken önce hızlı okuma gösterilir (varsa yerel kopya; ağ beklenmez), ağ ardından okunur.
      if (son.current === null) {
        const ilk = await window.arge.projeKarti(kimlik, true).catch((): ArayuzProjeKarti => ({ hata: 'OKUNAMADI' }))
        if (!guncel) return
        goster(ilk)
        await sira.current
      }
      const once = islemSayisi.current
      const k = await window.arge.projeKarti(kimlik).catch((): ArayuzProjeKarti => ({ hata: 'OKUNAMADI' }))
      if (!guncel) return
      if (islemSayisi.current !== once) yenidenOku()
      else if (!('hata' in k) || son.current === null || 'hata' in son.current) {
        const once = son.current
        if (once !== null && !('hata' in once) && !('hata' in k)) {
          const acik = acikOgeler(alan.current).filter((x) => !tabanlar.current.has(x))
          if (acik.length > 0 && JSON.stringify(once.dosyalar) !== JSON.stringify(k.dosyalar)) for (const x of acik) tabanlar.current.set(x, once.dosyalar)
        }
        goster(k) // okunamazsa ekrandaki kalır
      }
    })()
    return () => {
      guncel = false
    }
  }, [kimlik, surum, okuma, yenidenOku])

  const degistir = useCallback(
    (islem: KartIslemi): Promise<string | undefined> => {
      islemSayisi.current++
      const oge = verenOge(alan.current)
      const taban = oge === null ? undefined : tabanlar.current.get(oge)
      let sonuc: 'alındı' | 'alınmadı' | 'değişmedi' = 'alınmadı'
      const bu = sira.current.then(async () => {
        const k = son.current
        if (k === null || 'hata' in k) return undefined
        const s = await window.arge.bilgiDegistir({ kimlik, dosyalar: k.dosyalar, islem, ...(taban === undefined ? {} : { taban }) }).catch(() => ({ durum: 'yazılmadı', hata: undefined }) as const)
        setYazilmadi(s.durum === 'yazılmadı' ? { islem, hata: s.hata } : null)
        if (s.durum !== 'alındı') return undefined
        sonuc = s.degismedi ? 'değişmedi' : 'alındı'
        if (s.cakisma) cakisinca.current()
        goster({ ...k, dosyalar: s.dosyalar, ...s.gorunum, ust: s.ust, ilk: undefined })
        return s.eklenen
      })
      sira.current = bu
      degisiklikVerildi(bu.then(() => sonuc))
      return bu
    },
    [kimlik]
  )
  const geriAl = useCallback((): ReturnType<AcikKart['geriAl']> => {
    islemSayisi.current++
    const bu = sira.current.then(async () => {
      const k = son.current
      if (k === null || 'hata' in k) return null
      const s = await window.arge.kartiGeriAl({ kimlik, dosyalar: k.dosyalar }).catch(() => ({ durum: 'yazılmadı' }) as const)
      setYazilmadi(s.durum === 'yazılmadı' ? {} : null)
      if (s.durum !== 'alındı') return null
      goster({ ...k, dosyalar: s.dosyalar, ...s.gorunum, ust: s.ust, ilk: undefined })
      return s
    })
    sira.current = bu
    return bu
  }, [kimlik])
  return { kart, yenidenOku, degistir, geriAl, yazilmadi }
}
