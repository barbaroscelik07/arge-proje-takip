import type { CSSProperties, ReactNode } from 'react'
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
}

// Hücresi seçilmeyen, Excel gibi gezilmeyen sıradan tablo (Excel'den aktarma ekranları). Boş hücre "—" görünür.
export function BasitTablo<S>({ ad, sutunlar, satirlar, satirKimligi, enAzGenislik }: BasitTabloOzellikleri<S>) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table aria-label={ad} style={{ borderCollapse: 'separate', borderSpacing: 0, width: '100%', minWidth: enAzGenislik, fontSize: YAZI_BOYUTU.tablo, color: RENKLER.lacivert }}>
        <thead>
          <tr>
            {sutunlar.map((s) => (
              <th
                key={s.kimlik}
                scope="col"
                style={{ width: s.genislik, padding: '10px 16px', borderBottom: `1px solid ${RENKLER.cizgi}`, background: RENKLER.acikZemin, fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.yaziIkincil, textAlign: 'left' }}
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
              <tr key={satirKimligi(satir)}>
                {sutunlar.map((s) => {
                  const icerik = s.hucre(satir)
                  const gorunen = icerik === '' || icerik === null || icerik === undefined ? <span style={{ color: RENKLER.yaziIkincil }}>—</span> : icerik
                  return s.satirBasligi ? (
                    <th key={s.kimlik} scope="row" style={{ ...stil, fontWeight: YAZI_KALINLIGI.yariKalin }}>
                      {gorunen}
                    </th>
                  ) : (
                    <td key={s.kimlik} style={stil}>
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
