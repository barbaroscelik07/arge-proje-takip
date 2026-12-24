import type { ReactNode } from 'react'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

// Proje kartı sekmelerinde birden çok yerde geçen küçük parçalar (F2-11l, A4).

// Sekmenin ilk satırı: solda özet yazısı, sağda sekmenin düğmeleri.
export function SekmeSatiri({ aciklama, children }: { aciklama: ReactNode; children?: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      <span style={{ flex: '1 1 260px', fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>{aciklama}</span>
      {children}
    </div>
  )
}

// Tabloyu taşıyan beyaz kart. alt: tablonun altındaki satır, ör. "+ Satır ekle" ya da "2025 yılını da göster".
export function TabloKarti({ children, alt }: { children: ReactNode; alt?: ReactNode }) {
  return (
    <div style={{ background: RENKLER.beyaz, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14, overflow: 'clip' }}>
      {children}
      {alt && <div style={{ padding: '10px 16px', borderTop: `1px solid ${RENKLER.satirCizgisi}` }}>{alt}</div>}
    </div>
  )
}

// Kesik çerçeveli ekleme düğmesi; "+" işaretini kendisi yazar. ad: ör. "Satır ekle", "Doküman ekle".
// kucuk: alan ya da tablo hücresindeki alçak düğme (F3-27). kapaliNedeni: verilirse düğme soluktur, basılamaz ve nedeni ipucunda yazar (F3-25), ör. sütun sınırı.
export function EkleDugmesi({ ad, onTikla, kapaliNedeni, kucuk = false }: { ad: string; onTikla: () => void; kapaliNedeni?: string; kucuk?: boolean }) {
  const kapali = kapaliNedeni !== undefined
  return (
    <button
      type="button"
      // disabled değil: klavyeyle de gelinip nedeni okunabilsin.
      aria-disabled={kapali || undefined}
      title={kapaliNedeni}
      onClick={kapali ? undefined : onTikla}
      style={{
        alignSelf: 'flex-start',
        height: kucuk ? 30 : 34,
        padding: '0 10px',
        border: `1px dashed ${RENKLER.kesikCizgi}`,
        borderRadius: 8,
        background: 'transparent',
        font: 'inherit',
        fontSize: kucuk ? YAZI_BOYUTU.etiket : YAZI_BOYUTU.yardimci,
        color: kapali ? RENKLER.soluk : RENKLER.baglanti,
        cursor: kapali ? 'default' : 'pointer'
      }}
    >
      + {ad}
    </button>
  )
}

// Boş liste. children: isteğe bağlı düğme.
export function BosHal({ baslik, aciklama, children }: { baslik: string; aciklama?: string; children?: ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
        padding: '28px 20px',
        border: `1px dashed ${RENKLER.cizgi}`,
        borderRadius: 14,
        background: RENKLER.beyaz,
        textAlign: 'center'
      }}
    >
      <span style={{ fontSize: 15, fontWeight: YAZI_KALINLIGI.yariKalin }}>{baslik}</span>
      {aciklama !== undefined && <span style={{ fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>{aciklama}</span>}
      {children}
    </div>
  )
}

// Terimlerin kısa açıklamaları yan yana (Tedarik: üç tarihin ve durumun anlamı).
export function TerimAciklamalari({ terimler }: { terimler: readonly { ad: string; aciklama: string }[] }) {
  return (
    <dl
      style={{
        margin: 0,
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '12px 24px',
        padding: '14px 18px',
        border: `1px solid ${RENKLER.cizgi}`,
        borderRadius: 12,
        background: RENKLER.beyaz,
        fontSize: YAZI_BOYUTU.etiket
      }}
    >
      {terimler.map((t) => (
        <div key={t.ad} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <dt style={{ fontWeight: YAZI_KALINLIGI.yariKalin }}>{t.ad}</dt>
          <dd style={{ margin: 0, color: RENKLER.yaziIkincil }}>{t.aciklama}</dd>
        </div>
      ))}
    </dl>
  )
}

// Görev ayrıntısında alanların altındaki çizgiyle ayrılmış bölüm (Dokümanlar).
export function AyrintiBolumu({ ad, children }: { ad: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={ad}
      style={{ marginTop: 14, paddingTop: 12, borderTop: `1px solid ${RENKLER.satirCizgisi}`, display: 'flex', flexDirection: 'column', gap: 10 }}
    >
      <span aria-hidden="true" style={{ fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.orta, color: RENKLER.yaziIkincil }}>
        {ad}
      </span>
      {children}
    </div>
  )
}
