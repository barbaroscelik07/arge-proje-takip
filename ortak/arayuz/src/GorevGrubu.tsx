import type { ReactNode } from 'react'
import { AcKapaIkonu } from './ikonlar'
import { IlerlemeCubugu } from './IlerlemeCubugu'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export interface GorevGrubuOzellikleri {
  ad: string // ör. "4 · Analitik geliştirme"
  // Sayılar ve yüzde veri katmanından gelir; burada hesap yapılmaz (E6). yuzde: uygulanabilir görev yoksa null.
  tamamlanan: number
  uygulanabilir: number
  uygulanamaz: number
  yuzde: number | null
  acik: boolean
  onAcKapat: () => void
  // Grup açıkken başlığın altında görünür (görev tablosu).
  children: ReactNode
}

// Görevler sekmesindeki açılıp kapanan görev grubu (F2-11l, A4).
export function GorevGrubu({ ad, tamamlanan, uygulanabilir, uygulanamaz, yuzde, acik, onAcKapat, children }: GorevGrubuOzellikleri) {
  return (
    <section aria-label={ad} style={{ background: RENKLER.beyaz, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 12, overflow: 'clip' }}>
      <h3 style={{ margin: 0, fontWeight: YAZI_KALINLIGI.normal }}>
        <button
          type="button"
          aria-expanded={acik}
          onClick={onAcKapat}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '14px 18px',
            border: 'none',
            outlineOffset: -2, // odak çerçevesi kartın kenarında kesilmesin
            background: 'transparent',
            font: 'inherit',
            color: RENKLER.lacivert,
            textAlign: 'left',
            cursor: 'pointer'
          }}
        >
          <AcKapaIkonu acik={acik} />
          <span style={{ flex: 1, fontSize: 14.5, fontWeight: YAZI_KALINLIGI.yariKalin }}>{ad}</span>
          {uygulanamaz > 0 && <span style={{ fontSize: YAZI_BOYUTU.etiket, color: RENKLER.yaziIkincil }}>{uygulanamaz} uygulanamaz</span>}
          {uygulanabilir > 0 && (
            <span aria-hidden="true" style={{ width: 96 }}>
              <IlerlemeCubugu ad={ad} tur="genel" yuzde={yuzde} />
            </span>
          )}
          <b style={{ minWidth: 40, textAlign: 'right', fontSize: YAZI_BOYUTU.yardimci, fontWeight: YAZI_KALINLIGI.kalin }}>
            {uygulanabilir > 0 ? `${tamamlanan}/${uygulanabilir}` : '—'}
          </b>
        </button>
      </h3>
      {acik && <div style={{ borderTop: `1px solid ${RENKLER.cizgi}` }}>{children}</div>}
    </section>
  )
}
