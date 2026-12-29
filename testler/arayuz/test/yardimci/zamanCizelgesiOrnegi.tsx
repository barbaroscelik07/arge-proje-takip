import { useState } from 'react'
import { bugununGorunumu, CizelgeAraligi, ProjeGorunumleri, UstAlan, ZamanCizelgesi, type Aralik, type CizelgeSatiri, type CizelgeTarihleri } from '../../../../ortak/arayuz/src/index'

// Projeler · Zaman Çizelgesi'nin uydurma veriyle bütünü (F6-05).
export const BUGUN = '2026-12-28'
const tarihler = (planBaslangic: string | null = null, planBitis: string | null = null, gercekBaslangic: string | null = null, gercekBitis: string | null = null): CizelgeTarihleri => ({ planBaslangic, planBitis, gercekBaslangic, gercekBitis })
const gorev = (no: number, ad: string, t: CizelgeTarihleri, ek: Partial<CizelgeSatiri> = {}): CizelgeSatiri => ({ kimlik: `g${no}`, tur: 'gorev', ad: `${no} · ${ad}`, sag: 'A. Deneme', durum: 'Devam ediyor', tarihler: t, ...ek })

export const SATIRLAR: CizelgeSatiri[] = [
  { kimlik: 'a', tur: 'proje', ad: 'Ürün A 10 mg', sag: '%72', tarihler: tarihler('2026-08-01', '2027-04-28', '2026-08-01'), hedefBitis: '2027-04-30', altlar: null },
  {
    kimlik: 'b',
    tur: 'proje',
    ad: 'Ürün B 50 mg',
    sag: '%35',
    tarihler: tarihler('2026-09-20', '2027-09-14', '2026-10-05'),
    hedefBitis: '2027-09-30',
    altlar: [
      { kimlik: 'b1', tur: 'grup', ad: '1 · Patent ve kaynak araştırmaları', sag: '1 / 2', tarihler: tarihler('2026-09-20', '2027-01-04', '2026-10-05'), altlar: [] },
      {
        kimlik: 'b4',
        tur: 'grup',
        ad: '4 · Analitik geliştirme',
        sag: '1 / 4',
        tarihler: tarihler('2026-10-19', '2027-04-15', '2026-10-19'),
        altlar: [
          gorev(5, 'Hammadde analizleri', tarihler('2026-11-18', '2026-12-08', '2026-11-20'), { gecikme: 20 }),
          gorev(7, 'Analitik metot geliştirme', tarihler('2026-10-19', '2026-11-30', '2026-10-19', '2026-12-04'), { durum: 'Tamamlandı' }),
          gorev(10, 'Analitik metot validasyonu', tarihler('2027-01-11', '2027-04-15'), { durum: 'Başlamadı', sag: '' }),
          gorev(22, 'Analitik metot transferi', tarihler(), { durum: 'Başlamadı' }),
          gorev(23, 'Yalnızca bitişi girilmiş', tarihler(null, '2027-02-10'), { durum: 'Başlamadı' }),
          gorev(24, 'Aralığın dışında', tarihler('2028-05-01', '2028-06-01'), { durum: 'Başlamadı' })
        ]
      }
    ]
  },
  { kimlik: 'c', tur: 'proje', ad: 'Ürün C', sag: '%0', tarihler: tarihler(), altlar: null },
  {
    kimlik: 'ana',
    tur: 'anaProje',
    ad: 'Ürün D Film Tablet',
    sag: '%46',
    tarihler: tarihler('2026-11-01', '2027-06-01'),
    altlar: [{ kimlik: 'd10', tur: 'proje', ad: 'Ürün D 10 mg', sag: '%46', tarihler: tarihler('2026-11-01', '2027-06-01'), altlar: null }]
  }
]

export function ZamanCizelgesiOrnegi({ bildir, ilkAcik = ['b', 'b4'], ilkAralik = 12, bugun = BUGUN, karttan = false }: { bildir: (...d: unknown[]) => void; ilkAcik?: string[]; ilkAralik?: Aralik; bugun?: string; karttan?: boolean }) {
  const [acik, setAcik] = useState(ilkAcik)
  const [gorunum, setGorunum] = useState(bugununGorunumu(bugun, ilkAralik))
  return (
    <>
      <UstAlan baslik="Projeler" aciklama="Ar-Ge projelerinin güncel durumu" />
      <ProjeGorunumleri secili="cizelge" onSec={(g) => bildir('gorunum', g)}>
        <CizelgeAraligi
          gorunum={gorunum}
          bugun={bugun}
          onGorunum={(g) => {
            bildir('aralik', g.baslangic, g.aralik)
            setGorunum(g)
          }}
        />
      </ProjeGorunumleri>
      <ZamanCizelgesi
        satirlar={SATIRLAR}
        acik={acik}
        onAcKapat={(k) => setAcik(acik.includes(k) ? acik.filter((a) => a !== k) : [...acik, k])}
        gorunum={gorunum}
        bugun={bugun}
        onGorevAc={(g) => bildir('gorevAc', g)}
        onButunProjeler={karttan ? () => bildir('butun') : undefined}
      />
    </>
  )
}
