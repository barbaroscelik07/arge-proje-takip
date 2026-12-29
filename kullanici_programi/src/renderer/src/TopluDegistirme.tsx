import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Alan, SecimSatiri, type SeritEylemi } from '@arge/arayuz'
import type { TabloAlani, TabloDegeri } from '../../kopru'
import type { ProjeSatiri } from './projelerListesi'
import { alanYazisi, DURUM_SECENEKLERI, DUZENLENEN_SUTUNLAR, hucreDegisikligi, ONCELIK_SECENEKLERI, oncelikDegeri, oncelikYazisi } from './tabloAlanlari'
import type { Islem } from './useTabloIslemleri'

// F2-31, F3-24: Proje seçiliyken tablonun üstünde açılan satır. Durum ve Öncelik (alanlarla) yalnızca en az iki proje
// seçiliyken görünür; çöp kutusundaki projeler salt okunurdur, orada hiç görünmez.

const IYELIK = { durum: 'durumu', oncelik: 'önceliği' } as const
type TopluAlan = keyof typeof IYELIK

// Seçilen değerin işlemi. Zaten o değerde olan projeler sayılmaz ve yazılmaz.
export function topluIslem(secilen: readonly ProjeSatiri[], alan: TopluAlan, yeni: TabloDegeri): Islem {
  const degisiklikler = secilen.flatMap((s) => {
    const h = hucreDegisikligi(s, alan, yeni)
    return h === null ? [] : [{ kimlik: s.kimlik, hucreler: [h] }]
  })
  const yazi = alanYazisi(alan, yeni)
  return {
    degisiklikler,
    yazilmayan: secilen.filter((s) => !s.ozetVar).map((s) => ({ proje: s.ad, sutun: DUZENLENEN_SUTUNLAR[alan], deger: yazi, sebep: 'proje okunamadı' })),
    onay: { baslik: 'Seçilen projeler değiştirilsin mi?', metin: `${degisiklikler.length} projenin ${IYELIK[alan]} ${yazi} olacak.`, herZaman: true }
  }
}

// Satır açılıp kapanınca tablo kayar. Fareyle seçim sürerken kaymasın (yanlış satır seçilir) ve çift tıklamanın ikincisi
// başka hücreye denk gelmesin diye satır, fare tuşu bırakıldıktan ve son basıştan bu kadar süre geçtikten sonra değişir.
export const CIFT_TIKLAMA_MS = 500

export function useFareBekle(istenen: boolean): boolean {
  const [acik, setAcik] = useState(istenen)
  const fare = useRef({ basili: false, zaman: 0 })
  useEffect(() => {
    const basti = (): void => void (fare.current = { basili: true, zaman: Date.now() })
    const birakti = (): void => void (fare.current.basili = false)
    document.addEventListener('mousedown', basti, true)
    document.addEventListener('mouseup', birakti, true)
    return () => {
      document.removeEventListener('mousedown', basti, true)
      document.removeEventListener('mouseup', birakti, true)
    }
  }, [])
  useEffect(() => {
    if (istenen === acik) return
    let z: ReturnType<typeof setTimeout> | undefined
    // Beklerken yeniden basıldıysa bekleme son basışa göre yenilenir.
    const dene = (): void => {
      clearTimeout(z)
      if (fare.current.basili) return
      const kalan = fare.current.zaman + CIFT_TIKLAMA_MS - Date.now()
      z = setTimeout(() => (fare.current.basili || Date.now() < fare.current.zaman + CIFT_TIKLAMA_MS ? dene() : setAcik(istenen)), Math.max(0, kalan))
    }
    dene()
    document.addEventListener('mouseup', dene)
    return () => {
      clearTimeout(z)
      document.removeEventListener('mouseup', dene)
    }
  }, [istenen, acik])
  return acik
}

// F4-42: Satır açılıp kapanınca sayfa o kadar kaydırılır; tablo ve tıklanan proje ekranda yerinde kalır. Sayfa kaymayacak kadar
// kısaysa tablo yine iner.
export function useTabloYerinde(satir: RefObject<HTMLElement>, gorunur: boolean): void {
  const son = useRef(0)
  useLayoutEffect(() => {
    if (!gorunur) return
    const alti = satir.current?.nextElementSibling
    const yer = satir.current && alti ? alti.getBoundingClientRect().top - satir.current.getBoundingClientRect().top : 0
    if (yer !== son.current) document.documentElement.scrollTop += yer - son.current
    son.current = yer
  })
}

// Alanlarda seçilen projelerin ortak değeri görünür; değerler farklıysa alan boştur.
export function TopluDegistirme({ secilen, onIslem, alanlarla, menu, eylem }: { secilen: readonly ProjeSatiri[]; onIslem: (i: Islem) => void; alanlarla: boolean; menu?: ReactNode; eylem: SeritEylemi }) {
  // F3-50: Açılır liste açıkken liste yenilendiyse değişiklik, açılırken görülen değerlere göre verilir.
  const acilirken = useRef<{ kutu: Element; secilen: readonly ProjeSatiri[] } | null>(null)
  const gorulen = (): readonly ProjeSatiri[] => (acilirken.current?.kutu.isConnected ? acilirken.current.secilen : secilen)
  const ortak = (yazi: (s: ProjeSatiri) => string): string => (new Set(secilen.map(yazi)).size === 1 ? yazi(secilen[0]) : '')
  const alan = (ad: TabloAlani & TopluAlan, deger: string, secenekler: readonly string[], oku: (m: string) => TabloDegeri) => (
    <div style={{ flex: '0 1 220px', minWidth: 0 }} onFocus={(e) => void (e.target.matches('input') && acilirken.current?.kutu !== e.target && (acilirken.current = { kutu: e.target, secilen }))}>
      <Alan ad={DUZENLENEN_SUTUNLAR[ad]} tur="liste" deger={deger} secenekler={secenekler} onDegis={(m) => m !== '' && onIslem(topluIslem(gorulen(), ad, oku(m)))} />
    </div>
  )
  return (
    <SecimSatiri ad="Toplu değiştirme" metin={`${secilen.length} proje seçili`} menu={menu} eylemler={[eylem]}>
      {alanlarla && (
        <>
          {alan('durum', ortak((s) => s.durum ?? ''), DURUM_SECENEKLERI, (m) => m)}
          {alan('oncelik', ortak((s) => (s.ozetVar ? oncelikYazisi(s.oncelik) : '')), ONCELIK_SECENEKLERI, oncelikDegeri)}
        </>
      )}
    </SecimSatiri>
  )
}
