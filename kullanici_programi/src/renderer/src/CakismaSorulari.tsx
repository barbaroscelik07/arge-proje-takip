import { useCallback, useEffect, useRef, useState } from 'react'
import { CakismaPenceresi } from '@arge/arayuz'
import type { CakismaSorusu } from '../../kopru'
import { pencereYazilari, soldakiTaraf } from './cakismaYazilari'

// F2-25: Çakışma soruları. Proje açılınca (bileşen projeyle birlikte açılınca) sorular alınır; her soru için pencere
// alan alan sırayla açılır. Bütün alanlar seçilince birleşik kayıt yazılır ve sorular yeniden alınır. Kullanıcı
// "Sonra karar ver" derse (aradaki bir alanda da) hiçbir şey yazılmaz; sorular bu açılışta bir daha sorulmaz, sonraki
// açılışta baştan sorulur. Bu arada başka bir kayıt geldiyse ("soru değişti") sorular yeniden alınır.
// F2-29: projeAdi verilirse pencerede tablodaki alanlar "Ürün X · Durum" diye yazılır. onBitti: sorulacak bir şey kalmadı.
export function CakismaSorulari({ kimlik, projeAdi, sorma = false, onBitti }: { kimlik: string; projeAdi?: string; sorma?: boolean; onBitti?: () => void }) {
  const [sorular, setSorular] = useState<CakismaSorusu[]>([])
  const [alanNo, setAlanNo] = useState(0)
  const bitti = useRef(onBitti)
  bitti.current = onBitti
  const secimler = useRef<Record<string, 'esas' | 'dal'>>({})

  const getir = useCallback(() => {
    secimler.current = {}
    setAlanNo(0)
    void window.arge.cakismalar(kimlik).then((s) => {
      if (!sorma) setSorular(s)
      if (s.length === 0) bitti.current?.()
    })
  }, [kimlik, sorma])
  useEffect(getir, [getir])

  const s = sorular[0]
  if (s === undefined) return null

  const sec = async (secim: 'sizin' | 'diger'): Promise<void> => {
    const sol = soldakiTaraf(s, alanNo)
    secimler.current[s.alanlar[alanNo].alan] = secim === 'sizin' ? sol : sol === 'esas' ? 'dal' : 'esas'
    if (alanNo + 1 < s.alanlar.length) {
      setAlanNo(alanNo + 1)
      return
    }
    setSorular([]) // F2-62: seçim alındı; pencere yazılmasını (yavaş ağda saniyeler) beklemeden kapanır
    const r = await window.arge.cakismaYanitla({ kimlik, bolum: s.bolum, esas: s.esas, dal: s.dal, secimler: secimler.current })
    if (r.durum === 'birleştirildi' || r.durum === 'soru değişti') getir()
    else kapat() // bakım, yeni şema ya da yazılamadı: soru sonraki açılışta
  }

  const kapat = (): void => {
    secimler.current = {}
    setSorular([])
    bitti.current?.()
  }

  return <CakismaPenceresi key={`${s.bolum}|${s.esas}|${s.dal}|${alanNo}`} {...pencereYazilari(s, alanNo, projeAdi)} onSec={(x) => void sec(x)} onKapat={kapat} />
}
