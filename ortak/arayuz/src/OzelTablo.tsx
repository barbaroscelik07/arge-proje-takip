import type { ReactNode } from 'react'
import { BuProjeyeOzel } from './Alan'
import { IslemMenusu, type Islem } from './IslemMenusu'
import { EkleDugmesi } from './KartParcalari'
import { EN_COK_SUTUN, SUTUN_SINIRI } from './SutunPencereleri'
import { RENKLER, YAZI_KALINLIGI } from './tema'

export interface SatirSutunEkleOzellikleri {
  onSatir: () => void
  onSutun: () => void
  // Hazır sütunlar dahil; sınırda "+ Sütun ekle" soluktur.
  sutunSayisi: number
}

// Tablonun altındaki "+ Satır ekle" ve "+ Sütun ekle" (F3-26). Patent, GRLS ve Birim formül tablolarında da kullanılır.
export function SatirSutunEkle({ onSatir, onSutun, sutunSayisi }: SatirSutunEkleOzellikleri) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <EkleDugmesi ad="Satır ekle" onTikla={onSatir} />
      <EkleDugmesi ad="Sütun ekle" onTikla={onSutun} kapaliNedeni={sutunSayisi >= EN_COK_SUTUN ? SUTUN_SINIRI : undefined} />
    </div>
  )
}

export interface OzelTabloOzellikleri {
  ad: string
  // Tablo menüsü: Yeniden adlandır, Yukarı taşı, Aşağı taşı, Sil. Verilmezse yoktur (ör. bakım modu).
  onIslem?: (islem: Islem) => void
  kapaliIslemler?: readonly Islem[]
  children: ReactNode // tablo; satır yokken "Henüz satır yok" yazısı
  alt?: ReactNode // ör. <SatirSutunEkle />
}

// Kullanıcının bölüme eklediği tablo (F3-26): adı, "Bu projeye özel" etiketi, menüsü ve çerçevesi.
export function OzelTablo({ ad, onIslem, kapaliIslemler, children, alt }: OzelTabloOzellikleri) {
  return (
    <section aria-label={ad} style={{ padding: '16px 20px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <h3 style={{ margin: 0, minWidth: 0, fontSize: 14.5, fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.lacivert, overflowWrap: 'anywhere' }}>{ad}</h3>
        <BuProjeyeOzel />
        {onIslem && (
          <span style={{ marginLeft: 'auto' }}>
            <IslemMenusu kucuk ad={`${ad}: tablo işlemleri`} onSec={onIslem} kapali={kapaliIslemler} />
          </span>
        )}
      </div>
      <div style={{ border: `1px solid ${RENKLER.cizgi}`, borderRadius: 10, overflow: 'clip' }}>{children}</div>
      {alt}
    </section>
  )
}
