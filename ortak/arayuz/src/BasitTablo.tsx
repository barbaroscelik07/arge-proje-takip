import { useState, type CSSProperties, type ReactNode } from 'react'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export interface BasitSutun<S> {
  kimlik: string
  baslik: string
  genislik?: string
  satirBasligi?: boolean
  hucre: (satir: S) => ReactNode
}

export interface BasitTabloOzellikleri<S> {
  ad: string
  sutunlar: readonly BasitSutun<S>[]
  satirlar: readonly S[]
  satirKimligi: (satir: S) => string
  enAzGenislik: number
  // Kartın içindeki sade görünüş (F6-01, Genel Bakış): başlığın zemini yok, hücreler dar.
  sade?: boolean
  // Satıra tıklanınca. Klavyeyle ulaşılsın diye satırın adı ayrıca düğme olmalıdır (IkiSatir "onTikla").
  onSatir?: (satir: S) => void
}

// Sade görünüşte ilk ve son hücre, kartın başlığıyla aynı hizadadır.
const sadeBosluk = (dikey: number, i: number, son: number) => `${dikey}px ${i === son ? 20 : 10}px ${dikey}px ${i === 0 ? 20 : 10}px`

// Hücresi seçilmeyen, Excel gibi gezilmeyen sıradan tablo (Excel'den aktarma ekranları). Boş hücre "—" görünür.
export function BasitTablo<S>({ ad, sutunlar, satirlar, satirKimligi, enAzGenislik, sade = false, onSatir }: BasitTabloOzellikleri<S>) {
  const [uzerinde, setUzerinde] = useState<string | null>(null)
  return (
    <div style={{ overflowX: 'auto' }}>
      <table aria-label={ad} style={{ borderCollapse: 'separate', borderSpacing: 0, width: '100%', minWidth: enAzGenislik, fontSize: YAZI_BOYUTU.tablo, color: RENKLER.lacivert }}>
        <thead>
          <tr>
            {sutunlar.map((s, i) => (
              <th
                key={s.kimlik}
                scope="col"
                style={{ width: s.genislik, padding: sade ? sadeBosluk(9, i, sutunlar.length - 1) : '10px 16px', borderBottom: `1px solid ${RENKLER.cizgi}`, background: sade ? undefined : RENKLER.acikZemin, whiteSpace: sade ? 'nowrap' : undefined, fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.yaziIkincil, textAlign: 'left' }}
              >
                {s.baslik}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {satirlar.map((satir, i) => {
            const stil: CSSProperties = { padding: '11px 16px', borderBottom: i === satirlar.length - 1 ? 'none' : `1px solid ${RENKLER.satirCizgisi}`, verticalAlign: 'middle', textAlign: 'left', overflowWrap: 'anywhere' }
            return (
              <tr
                key={satirKimligi(satir)}
                {...(onSatir && {
                  // Hücredeki düğme kendi işini yapar.
                  onClick: (o) => (o.target as Element).closest('button') === null && onSatir(satir),
                  onMouseEnter: () => setUzerinde(satirKimligi(satir)),
                  onMouseLeave: () => setUzerinde(null),
                  style: { cursor: 'pointer', background: uzerinde === satirKimligi(satir) ? RENKLER.acikZemin : undefined }
                })}
              >
                {sutunlar.map((s, j) => {
                  const hucreStili = sade ? { ...stil, padding: sadeBosluk(10, j, sutunlar.length - 1) } : stil
                  const icerik = s.hucre(satir)
                  const gorunen = icerik === '' || icerik === null || icerik === undefined ? <span style={{ color: RENKLER.yaziIkincil }}>—</span> : icerik
                  return s.satirBasligi ? (
                    <th key={s.kimlik} scope="row" style={{ ...hucreStili, fontWeight: YAZI_KALINLIGI.yariKalin }}>
                      {gorunen}
                    </th>
                  ) : (
                    <td key={s.kimlik} style={hucreStili}>
                      {gorunen}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
