import { useEffect, useRef, useState } from 'react'
import { Alan, RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from '@arge/arayuz'
import type { TabloAlani, TabloDegeri } from '../../kopru'
import type { ProjeSatiri } from './projelerListesi'
import { alanYazisi, DURUM_SECENEKLERI, DUZENLENEN_SUTUNLAR, hucreDegisikligi, ONCELIK_SECENEKLERI, oncelikDegeri, oncelikYazisi } from './tabloAlanlari'
import type { Islem } from './useTabloIslemleri'

// F2-31: En az iki proje seçiliyken tablonun üstünde açılan satır (filtre satırıyla aynı görünüm).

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
    const dene = (): void => {
      clearTimeout(z)
      if (!fare.current.basili) z = setTimeout(() => setAcik(istenen), Math.max(0, fare.current.zaman + CIFT_TIKLAMA_MS - Date.now()))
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

// Alanlarda seçilen projelerin ortak değeri görünür; değerler farklıysa alan boştur.
export function TopluDegistirme({ secilen, onIslem }: { secilen: readonly ProjeSatiri[]; onIslem: (i: Islem) => void }) {
  const ortak = (yazi: (s: ProjeSatiri) => string): string => (new Set(secilen.map(yazi)).size === 1 ? yazi(secilen[0]) : '')
  const alan = (ad: TabloAlani & TopluAlan, deger: string, secenekler: readonly string[], oku: (m: string) => TabloDegeri) => (
    <div style={{ flex: '0 1 220px', minWidth: 0 }}>
      <Alan ad={DUZENLENEN_SUTUNLAR[ad]} tur="liste" deger={deger} secenekler={secenekler} onDegis={(m) => m !== '' && onIslem(topluIslem(secilen, ad, oku(m)))} />
    </div>
  )
  return (
    <section
      aria-label="Toplu değiştirme"
      style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 24, padding: '16px 20px', background: RENKLER.beyaz, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14 }}
    >
      <span style={{ fontSize: YAZI_BOYUTU.govde, fontWeight: YAZI_KALINLIGI.yariKalin }}>{secilen.length} proje seçili</span>
      {alan('durum', ortak((s) => s.durum ?? ''), DURUM_SECENEKLERI, (m) => m)}
      {alan('oncelik', ortak((s) => (s.ozetVar ? oncelikYazisi(s.oncelik) : '')), ONCELIK_SECENEKLERI, oncelikDegeri)}
    </section>
  )
}
