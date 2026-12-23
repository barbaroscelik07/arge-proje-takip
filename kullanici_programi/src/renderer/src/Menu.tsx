import { useEffect, useState } from 'react'
import { KenarMenu, ProjelerIkonu, type AgDurumuBilgisi } from '@arge/arayuz'
import type { ProgramDurumu } from '../../kopru'
import { kayitDurumuMetni } from './kayitDurumu'
import type { ProjeSatiri } from './projelerListesi'

// F2-26: Kenar menü. Bu fazda yalnızca Projeler girişi vardır. Altta kayıt satırı ve ağ durumu görünür.
const GIRISLER = [{ kimlik: 'projeler', ad: 'Projeler', ikon: <ProjelerIkonu /> }]

// Ağ durumu satırı: son yenilemeden bu yana geçen süre. Henüz hiç yenilenmediyse satır görünmez.
export function agDurumu(durum: ProgramDurumu | null, simdi: number): AgDurumuBilgisi | undefined {
  if (durum === null) return undefined
  if (durum.baglanti !== 'hazır') return { bagli: false }
  return durum.sonYenileme === null ? undefined : { bagli: true, saniye: (simdi - Date.parse(durum.sonYenileme)) / 1000 }
}

export function Menu({ durum, satirlar, onProjeler }: { durum: ProgramDurumu | null; satirlar: readonly ProjeSatiri[]; onProjeler: () => void }) {
  const [simdi, setSimdi] = useState(() => Date.now())
  useEffect(() => {
    setSimdi(Date.now())
    const z = setInterval(() => setSimdi(Date.now()), 1000)
    return () => clearInterval(z)
  }, [durum])
  return <KenarMenu girisler={GIRISLER} secili="projeler" onSec={onProjeler} agDurumu={agDurumu(durum, simdi)} kayitDurumu={kayitDurumuMetni(durum, satirlar)} />
}
