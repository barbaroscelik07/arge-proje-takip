import { createContext, useContext, useId, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { zamanYaz } from './bicim'
import { Dugme } from './Dugme'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

// Programın önünde açılan pencere. Tarayıcının kendi <dialog> öğesi kullanılır: arkadaki ekran tıklanamaz, Tab
// pencerenin içinde kalır, kapanınca odak eski yerine döner. Esc, onKapat'ı çağırır.
// genislik: px, ekrandan taşmaz. stil: pencerenin iç düzeni.
function Pencere({ baslik, onKapat, genislik = 520, stil, children }: { baslik: string; onKapat: () => void; genislik?: number; stil?: CSSProperties; children: ReactNode }) {
  const pencere = useRef<HTMLDialogElement>(null)
  const baslikKimligi = useId()
  useLayoutEffect(() => {
    const p = pencere.current
    if (!p) return
    // Testlerin çalıştığı jsdom'da showModal yoktur; orada pencere yalnızca görünür yapılır.
    const gercek = typeof p.showModal === 'function'
    if (gercek) p.showModal()
    else p.setAttribute('open', '')
    // showModal odağı ilk düğmeye taşır; odak işaretli öğede olmalı: içerikteki işaretli giriş, yoksa seçim yapmayan
    // düğme (içerik düğmelerden önce gelir).
    p.querySelector<HTMLElement>('[data-odaklan]')?.focus()
    return gercek ? () => p.close() : undefined
  }, [])
  return (
    <dialog
      ref={pencere}
      aria-labelledby={baslikKimligi}
      onCancel={(o) => {
        o.preventDefault() // pencereyi program kapatır
        onKapat()
      }}
      style={{
        width: `min(${genislik}px, calc(100vw - 48px))`,
        boxSizing: 'border-box',
        padding: '22px 24px',
        border: `1px solid ${RENKLER.cizgi}`,
        borderRadius: 14,
        background: RENKLER.beyaz,
        color: RENKLER.lacivert,
        fontSize: YAZI_BOYUTU.govde,
        lineHeight: 1.5,
        ...stil
      }}
    >
      <h2 id={baslikKimligi} style={{ margin: '0 0 8px', fontSize: YAZI_BOYUTU.altBaslik, fontWeight: YAZI_KALINLIGI.kalin }}>
        {baslik}
      </h2>
      {children}
    </dialog>
  )
}

const DUGMELER = { display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 20 } as const

// Ekran salt okunur olduğu için açık pencerelerde kaydedilemiyorsa nedeni (F3-49; TASARIM.md "Ekran salt okunur olurken
// yarım kalan yazı" 3), ör. "Şu an kaydedilemez: proje çöp kutusuna taşındı." Program ekranın en dışında verir:
// <KapaliNedeni.Provider value={neden}>. null: kaydedilebilir.
export const KapaliNedeni = createContext<string | null>(null)

export interface OnayPenceresiOzellikleri {
  baslik: string
  children: ReactNode
  // Onay düğmesinin yazısı yapılacak işi söyler, ör. "Sil", "3 projeyi değiştir".
  onayAdi: string
  onOnay: () => void
  onVazgec: () => void
  // Vazgeçme düğmesinin yazısı (F3-52), ör. "Geri dön"; verilmezse "Vazgeç".
  vazgecAdi?: string
  // Onay düğmesi basılamaz (F2-11g), ör. zorunlu giriş boşken.
  onayKapali?: boolean
}

// Pencere açılınca odak "Vazgeç" düğmesindedir; yanlışlıkla basılan Enter işi yapmaz. İçerikte data-odaklan taşıyan bir
// giriş varsa odak ona gider (F2-11g), ör. <input data-odaklan />. Onay düğmesi kapalıyken KapaliNedeni varsa düğmelerin
// üstünde yazar.
export function OnayPenceresi({ baslik, children, onayAdi, onOnay, onVazgec, vazgecAdi = 'Vazgeç', onayKapali }: OnayPenceresiOzellikleri) {
  const neden = useContext(KapaliNedeni)
  return (
    <Pencere baslik={baslik} onKapat={onVazgec}>
      <div>{children}</div>
      {/* Öğe hep durur: sonradan gelen nedeni ekran okuyucu da okur. Boşken yer kaplamaz. */}
      <div role="status" style={{ fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>
        {onayKapali && neden !== null && <p style={{ margin: '16px 0 0' }}>{neden}</p>}
      </div>
      <div style={DUGMELER}>
        <Dugme odaklan onTikla={onVazgec}>
          {vazgecAdi}
        </Dugme>
        <Dugme tur="ana" kapali={onayKapali} onTikla={onOnay}>
          {onayAdi}
        </Dugme>
      </div>
    </Pencere>
  )
}

interface PencereEylemi {
  ad: string
  onSec: () => void
}

export interface BilgiPenceresiOzellikleri {
  baslik: string
  children: ReactNode
  // Tablo için geniş pencere.
  genis?: boolean
  onKapat: () => void
  // "Kapat"ın solundaki düğmeler, ör. "Kopyala".
  eylemler?: readonly PencereEylemi[]
  // Solda, ayrı duran düğme ve altındaki gri açıklama, ör. "Bir daha gösterme".
  altEylem?: PencereEylemi & { aciklama: string }
}

// Salt okunur bilgi penceresi (F4-17b). Odak "Kapat"tadır, Esc de kapatır. Uzun içerik pencerenin içinde kayar; başlık ve
// düğmeler yerinde kalır.
export function BilgiPenceresi({ baslik, children, genis = false, onKapat, eylemler = [], altEylem }: BilgiPenceresiOzellikleri) {
  return (
    <Pencere baslik={baslik} onKapat={onKapat} genislik={genis ? 880 : undefined} stil={{ display: 'flex', flexDirection: 'column', maxHeight: 'calc(100vh - 48px)', overflow: 'hidden' }}>
      {/* tabIndex: uzun içerik klavyeyle de kaydırılabilsin. */}
      <div data-icerik tabIndex={0} style={{ flex: '0 1 auto', minHeight: 0, overflowY: 'auto' }}>
        {children}
      </div>
      <div style={{ ...DUGMELER, flex: 'none', flexWrap: 'wrap', alignItems: 'flex-start' }}>
        {altEylem && (
          <div style={{ marginRight: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
            <Dugme onTikla={altEylem.onSec}>{altEylem.ad}</Dugme>
            <span style={{ fontSize: YAZI_BOYUTU.etiket, color: RENKLER.yaziIkincil }}>{altEylem.aciklama}</span>
          </div>
        )}
        {/* Anahtar sıradır: düğmenin adı değişince ("Kopyala" → "Kopyalandı") odak düğmede kalır. */}
        {eylemler.map((e, i) => (
          <Dugme key={i} onTikla={e.onSec}>
            {e.ad}
          </Dugme>
        ))}
        <Dugme odaklan onTikla={onKapat}>
          Kapat
        </Dugme>
      </div>
    </Pencere>
  )
}

export interface CakismaPenceresiOzellikleri {
  // Hangi alan olduğu, ör. "Ürün X · Hedef bitiş tarihi".
  alan: string
  // Değerlerin ekranda görünecek yazıları; boş değer "(boş)" olarak gösterilir.
  sizinDegeriniz: string
  digerDeger: string
  // İki değerin başlığı (F2-11f), ör. ['Değer 1', 'Değer 2']. Verilmezse "Sizin değeriniz" ve "Diğer değer".
  etiketler?: readonly [string, string]
  // Değerlerin kayıt zamanı (ISO 8601); verilen değerin altında "kaydedildi GG.AA.YYYY SS:DD" yazar. null: o değerde yok.
  kayitZamanlari?: readonly [string | null, string | null]
  // Alanlar sırayla soruluyorsa kaçıncı alan olduğu, ör. { no: 2, toplam: 3 } → "Alan 2 / 3".
  sira?: { no: number; toplam: number }
  // Etiketler değişse de 'sizin' birinci (soldaki), 'diger' ikinci (sağdaki) değerdir.
  onSec: (secim: 'sizin' | 'diger') => void
  // Kullanıcı seçmeden kapattı: hiçbir değer kaybolmaz, soru sonra yeniden sorulur (F2-25).
  onKapat: () => void
}

const VARSAYILAN_ETIKETLER = ['Sizin değeriniz', 'Diğer değer'] as const

export function CakismaPenceresi(o: CakismaPenceresiOzellikleri) {
  const { alan, sizinDegeriniz, digerDeger, etiketler = VARSAYILAN_ETIKETLER, kayitZamanlari, sira, onSec, onKapat } = o
  const secenek = (ad: string, deger: string, zaman: string | null | undefined, secim: 'sizin' | 'diger') => (
    <button
      type="button"
      onClick={() => onSec(secim)}
      style={{
        flex: '1 1 200px',
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        padding: '14px 16px',
        border: `1px solid ${RENKLER.dugmeCizgisi}`,
        borderRadius: 12,
        background: RENKLER.beyaz,
        font: 'inherit',
        textAlign: 'left',
        cursor: 'pointer'
      }}
    >
      <span style={{ fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.orta, color: RENKLER.yaziIkincil }}>{ad}</span>
      <span
        style={{
          maxHeight: 240,
          overflowY: 'auto',
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
          color: deger === '' ? RENKLER.yaziIkincil : RENKLER.lacivert
        }}
      >
        {deger === '' ? '(boş)' : deger}
      </span>
      {zaman && <span style={{ fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil }}>kaydedildi {zamanYaz(zaman)}</span>}
    </button>
  )
  return (
    <Pencere baslik="Hangi değer kalsın?" onKapat={onKapat}>
      {sira && (
        <p style={{ margin: '0 0 6px', fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.orta, color: RENKLER.yaziIkincil }}>
          Alan {sira.no} / {sira.toplam}
        </p>
      )}
      <p style={{ margin: 0 }}>
        <b style={{ fontWeight: YAZI_KALINLIGI.yariKalin }}>{alan}</b> alanı aynı anda iki yerde değiştirildi. Seçmediğiniz değer
        geçmişte kalır.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 16 }}>
        {secenek(etiketler[0], sizinDegeriniz, kayitZamanlari?.[0], 'sizin')}
        {secenek(etiketler[1], digerDeger, kayitZamanlari?.[1], 'diger')}
      </div>
      <div style={DUGMELER}>
        <Dugme odaklan onTikla={onKapat}>
          Sonra karar ver
        </Dugme>
      </div>
    </Pencere>
  )
}
