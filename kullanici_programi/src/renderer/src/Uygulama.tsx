import { useEffect, useState } from 'react'
import { Imza } from '@arge/arayuz'
import type { ArayuzBaglantiDurumu } from '../../kopru'
import { BaglantiUyarisi } from './BaglantiUyarisi'

// F2-02: Boş program penceresi. Ekranlar sonraki adımlarda eklenir; imza alanının yeri ve görünüşü F2-06'da.
// F2-04: Ağ klasörüne ulaşılamıyorsa uyarı gösterilir.
export function Uygulama() {
  const [baglanti, setBaglanti] = useState<ArayuzBaglantiDurumu | null>(null)
  useEffect(() => {
    void window.arge.baglantiDurumu().then(setBaglanti)
  }, [])
  return (
    <main>
      <BaglantiUyarisi durum={baglanti} />
      <Imza />
    </main>
  )
}
