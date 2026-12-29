import { useState } from 'react'
import { FiltreMenusu, Takvim, type TakvimIsi, type TakvimTuru } from '../../../../ortak/arayuz/src/index'

// Takvim'in uydurma veriyle bütünü (F6-03).
const is = (kimlik: string, tarih: string, ek: Partial<TakvimIsi> = {}): TakvimIsi => ({ kimlik, tur: 'gorev', ad: `Görev ${kimlik}`, proje: 'Ürün A', tarih, bitti: false, ...ek })

export const ISLER: TakvimIsi[] = [
  is('1', '2026-12-01', { bitti: true }),
  is('2', '2026-12-04', { ad: 'Deneme üretimleri ve analizleri çok uzun adlı görev', gecikme: 24 }),
  is('3', '2026-12-21', { tur: 'siparis', ad: 'Madde A', gecikme: 7 }),
  // 8 Aralık: yedi iş, programdan karışık sırayla
  is('k1', '2026-12-08', { bitti: true }),
  is('k2', '2026-12-08', { tur: 'hedef', ad: 'Hedef bitiş' }),
  is('k3', '2026-12-08', { gecikme: 20 }),
  is('k4', '2026-12-08', { tur: 'siparis', ad: 'Madde B', bitti: true }),
  is('k5', '2026-12-08'),
  is('k6', '2026-12-08', { gecikme: 20 }),
  is('k7', '2026-12-08', { tur: 'siparis', ad: 'Madde C' }),
  is('5', '2026-12-31', { tur: 'hedef', ad: 'Hedef bitiş' }),
  is('6', '2026-12-31', { tur: 'siparis', ad: 'Laktoz' }),
  is('7', '2027-01-01', { ad: 'Ocak işi' })
]

export function TakvimOrnegi({ bildir, ilkAy = '2026-12' }: { bildir: (ne: string, ...degerler: unknown[]) => void; ilkAy?: string }) {
  const [ay, setAy] = useState(ilkAy)
  const [turler, setTurler] = useState<TakvimTuru[]>(['gorev', 'siparis', 'hedef'])
  return (
    <Takvim
      ay={ay}
      onAy={setAy}
      bugun="2026-12-28"
      isler={ISLER}
      turler={turler}
      onTurler={(t) => {
        bildir('turler', t)
        setTurler(t)
      }}
      onAc={(i) => bildir('ac', i.kimlik)}
    >
      <FiltreMenusu ad="Proje" secenekler={[]} secili={[]} onDegis={() => {}} />
    </Takvim>
  )
}
