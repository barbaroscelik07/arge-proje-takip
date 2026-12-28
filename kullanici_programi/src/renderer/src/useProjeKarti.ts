import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import type { ArayuzProjeKarti, GeriAlmaSonucu, KartIslemi } from '../../kopru'
import { acikKutular, degisiklikVerildi, yaziAliniyor } from './yarimYazi'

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
// F3-42: Kutu açıkken kart yenilendiyse, ekran salt okunur olurken alınan yazı kullanıcının kutuyu açarken gördüğü karta göre
// verilir (taban): aynı alanı bu arada başkası değiştirdiyse değeri ezilmez, çakışma sorulur.
export function useProjeKarti(kimlik: string, surum: unknown, alan: RefObject<HTMLElement>): AcikKart {
  const [kart, setKart] = useState<ArayuzProjeKarti | null>(null)
  const [okuma, setOkuma] = useState(0)
  const [yazilmadi, setYazilmadi] = useState<YazilmayanIslem | null>(null)
  const son = useRef<ArayuzProjeKarti | null>(null)
  const sira = useRef<Promise<unknown>>(Promise.resolve())
  const islemSayisi = useRef(0)
  const taban = useRef<{ kutu: HTMLElement; kart: ArayuzProjeKarti | null } | null>(null)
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
        const kutu = acikKutular(alan.current)[0]
        if (kutu === undefined) taban.current = null
        else if (taban.current?.kutu !== kutu) taban.current = { kutu, kart: son.current }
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
      const eski = yaziAliniyor() ? taban.current?.kart : undefined
      taban.current = null
      let alindi = false
      const bu = sira.current.then(async () => {
        const k = eski ?? son.current
        if (k === null || 'hata' in k) return undefined
        const s = await window.arge.bilgiDegistir({ kimlik, dosyalar: k.dosyalar, islem }).catch(() => ({ durum: 'yazılmadı', hata: undefined }) as const)
        setYazilmadi(s.durum === 'yazılmadı' ? { islem, hata: s.hata } : null)
        if (s.durum !== 'alındı') return undefined
        alindi = true
        if (eski) yenidenOku()
        else goster({ ...k, dosyalar: s.dosyalar, ...s.gorunum, ust: s.ust, ilk: undefined })
        return s.eklenen
      })
      sira.current = bu
      degisiklikVerildi(bu.then(() => alindi))
      return bu
    },
    [kimlik, yenidenOku]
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
