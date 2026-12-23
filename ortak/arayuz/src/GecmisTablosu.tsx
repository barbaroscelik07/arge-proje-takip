import { useState, type CSSProperties, type ReactNode } from 'react'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export type GecmisTuru = 'eklendi' | 'silindi' | 'cakismaCozuldu'

const TUR_ADLARI: Readonly<Record<GecmisTuru, string>> = { eklendi: 'Eklendi', silindi: 'Silindi', cakismaCozuldu: 'Çakışma çözüldü' }

export function GecmisTuruEtiketi({ tur }: { tur: GecmisTuru }) {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 999,
        background: RENKLER.pasifZemin,
        color: RENKLER.yaziSekme,
        fontSize: 11.5,
        fontWeight: YAZI_KALINLIGI.yariKalin,
        whiteSpace: 'nowrap'
      }}
    >
      {TUR_ADLARI[tur]}
    </span>
  )
}

export interface GecmisSatiri {
  kimlik: string
  saat: string // ör. "16:42"
  yer: string // ör. "Bilgiler › Genel"
  alan: string
  tur?: GecmisTuru // verilmezse sıradan değişiklik; etiketi yoktur
  // Ekranda görünecek yazılar; boş değer "—" olarak gösterilir.
  onceki: string
  yeni: string
}

export interface GecmisTablosuOzellikleri {
  // Gösterilecek sırayla. baslik: ör. "18.12.2026 Cuma".
  gunler: readonly { baslik: string; satirlar: readonly GecmisSatiri[] }[]
}

const EN_COK_HARF = 160
const EN_COK_SATIR = 3

// Uzun metnin satırda görünen başı; kısa metinde null.
function kisaHali(metin: string): string | null {
  const satirlar = metin.split('\n')
  const bas = satirlar.slice(0, EN_COK_SATIR).join('\n')
  if (bas.length <= EN_COK_HARF) return satirlar.length > EN_COK_SATIR ? `${bas}…` : null
  const kesik = bas.slice(0, EN_COK_HARF)
  const bosluk = kesik.search(/\s\S*$/) // sözcüğün ortasından kesilmesin
  return `${kesik.slice(0, bosluk > EN_COK_HARF / 2 ? bosluk : undefined).trimEnd()}…`
}

const SUTUNLAR = [['Saat', '7%'], ['Yer', '19%'], ['Alan', '24%'], ['Önceki değer', '25%'], ['Yeni değer', '25%']] as const
const HUCRE: CSSProperties = { padding: '11px 16px', borderBottom: `1px solid ${RENKLER.satirCizgisi}`, verticalAlign: 'middle', overflowWrap: 'anywhere' }
const SOLUK = { color: RENKLER.yaziIkincil } as const

function Satir({ s, sonMu }: { s: GecmisSatiri; sonMu: boolean }) {
  const [genis, setGenis] = useState(false)
  const hucre = sonMu ? { ...HUCRE, borderBottom: 'none' } : HUCRE
  const deger = (metin: string, ek?: ReactNode) => {
    if (metin === '') return <span style={SOLUK}>—</span>
    const kisa = genis ? null : kisaHali(metin)
    return (
      <>
        <span style={{ whiteSpace: 'pre-wrap' }}>{kisa ?? metin}</span>
        {ek}
        {kisa !== null && (
          <button
            type="button"
            onClick={() => setGenis(true)}
            style={{ display: 'block', padding: 0, border: 'none', background: 'transparent', font: 'inherit', fontSize: YAZI_BOYUTU.etiket, color: RENKLER.baglanti, textDecoration: 'underline', cursor: 'pointer' }}
          >
            Tamamını göster
          </button>
        )}
      </>
    )
  }
  return (
    <tr>
      <td style={{ ...hucre, ...SOLUK }}>{s.saat}</td>
      <td style={hucre}>{s.yer}</td>
      <td style={{ ...hucre, fontWeight: YAZI_KALINLIGI.orta }}>
        {s.alan}
        {s.tur && (
          <>
            {' '}
            <GecmisTuruEtiketi tur={s.tur} />
          </>
        )}
      </td>
      <td style={{ ...hucre, color: RENKLER.yaziSekme }}>{deger(s.onceki, s.tur === 'cakismaCozuldu' && <span style={SOLUK}> (seçilmeyen değer)</span>)}</td>
      <td style={hucre}>{deger(s.yeni)}</td>
    </tr>
  )
}

// Geçmiş sekmesinin tablosu (F2-11l, A4): gün başlıkları altında değişiklikler. Salt okunurdur; metni seçilip
// kopyalanabilir. Uzun metinde "Tamamını göster" satırı genişletir.
export function GecmisTablosu({ gunler }: GecmisTablosuOzellikleri) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table aria-label="Geçmiş" style={{ borderCollapse: 'separate', borderSpacing: 0, width: '100%', minWidth: 980, tableLayout: 'fixed', fontSize: YAZI_BOYUTU.tablo, color: RENKLER.lacivert }}>
        <thead>
          <tr>
            {SUTUNLAR.map(([ad, genislik]) => (
              <th
                key={ad}
                scope="col"
                style={{ width: genislik, padding: '10px 16px', borderBottom: `1px solid ${RENKLER.cizgi}`, background: RENKLER.acikZemin, fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.yaziIkincil, textAlign: 'left' }}
              >
                {ad}
              </th>
            ))}
          </tr>
        </thead>
        {gunler.map((g, i) => (
          <tbody key={g.baslik}>
            <tr>
              <th
                scope="rowgroup"
                colSpan={SUTUNLAR.length}
                style={{ padding: '9px 16px', borderBottom: `1px solid ${RENKLER.cizgi}`, background: RENKLER.acikZemin, fontSize: YAZI_BOYUTU.yardimci, fontWeight: YAZI_KALINLIGI.yariKalin, textAlign: 'left' }}
              >
                {g.baslik}
              </th>
            </tr>
            {g.satirlar.map((s, j) => (
              <Satir key={s.kimlik} s={s} sonMu={i === gunler.length - 1 && j === g.satirlar.length - 1} />
            ))}
          </tbody>
        ))}
      </table>
    </div>
  )
}
