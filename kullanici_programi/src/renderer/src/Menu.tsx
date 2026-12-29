import { useEffect, useState, type ReactNode } from 'react'
import { AyarlarIkonu, KenarMenu, ProjelerIkonu, RaporlarIkonu, type AgDurumuBilgisi } from '@arge/arayuz'
import type { ProgramDurumu } from '../../kopru'
import { kayitDurumuMetni } from './kayitDurumu'
import type { ProjeSatiri } from './projelerListesi'

// F2-26: Kenar menü; yalnızca ekranı olan girişler vardır (F4-11: Raporlar; F4-40: Kişisel Ayarlar). Altta kayıt satırı ve ağ durumu görünür.
export type Ekran = 'projeler' | 'raporlar' | 'ayarlar'
const GIRISLER: readonly { kimlik: Ekran; ad: string; ikon: ReactNode }[] = [
  { kimlik: 'projeler', ad: 'Projeler', ikon: <ProjelerIkonu /> },
  { kimlik: 'raporlar', ad: 'Raporlar', ikon: <RaporlarIkonu /> },
  { kimlik: 'ayarlar', ad: 'Kişisel Ayarlar', ikon: <AyarlarIkonu /> }
]

// Ağ durumu satırı: son yenilemeden bu yana geçen süre. Henüz hiç yenilenmediyse satır görünmez.
export function agDurumu(durum: ProgramDurumu | null, simdi: number): AgDurumuBilgisi | undefined {
  if (durum === null) return undefined
  if (durum.baglanti !== 'hazır') return { bagli: false }
  return durum.sonYenileme === null ? undefined : { bagli: true, saniye: (simdi - Date.parse(durum.sonYenileme)) / 1000 }
}

export function Menu({ durum, satirlar, ekran, onSec }: { durum: ProgramDurumu | null; satirlar: readonly ProjeSatiri[]; ekran: Ekran; onSec: (ekran: Ekran) => void }) {
  const [simdi, setSimdi] = useState(() => Date.now())
  useEffect(() => {
    setSimdi(Date.now())
    const z = setInterval(() => setSimdi(Date.now()), 1000)
    return () => clearInterval(z)
  }, [durum])
  return <KenarMenu girisler={GIRISLER} secili={ekran} onSec={(k) => onSec(k as Ekran)} agDurumu={agDurumu(durum, simdi)} kayitDurumu={kayitDurumuMetni(durum, satirlar)} />
}
