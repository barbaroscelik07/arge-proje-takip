import { useId, type ReactNode } from 'react'
import { DurumEtiketi } from './DurumEtiketi'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

// Dokümanlar sekmesinin ve "Doküman ekle" penceresinin parçaları (F2-11l). Dosya seçme, açma ve kontrol programdadır.

// Dosyanın türü, adının uzantısından: "Rapor.docx" → DOCX. Uzantısı olmayan ya da rozete sığmayan dosyada DOSYA yazar.
export function dosyaTuru(dosyaAdi: string): string {
  const uzanti = /[^.]\.([A-Za-z0-9]{1,4})$/.exec(dosyaAdi.trim())?.[1]
  return uzanti === undefined ? 'DOSYA' : uzanti.toUpperCase()
}

export function DosyaTuruRozeti({ dosyaAdi }: { dosyaAdi: string }) {
  return (
    <span
      aria-hidden="true" // tür, yanındaki dosya adında zaten okunur
      style={{
        flex: 'none',
        width: 42,
        height: 26,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 6,
        background: RENKLER.pasifZemin,
        color: RENKLER.menuSecili,
        fontSize: 10.5,
        fontWeight: YAZI_KALINLIGI.kalin
      }}
    >
      {dosyaTuru(dosyaAdi)}
    </span>
  )
}

export interface DokumanAdiOzellikleri {
  ad: string
  onAc: () => void
  // Dosya yerinde değil: adın altında "Dosya bulunamadı" etiketi görünür.
  bulunamadi?: boolean
}

// Dokümanın tür rozeti ve tıklanınca açılan adı: Dokümanlar tablosunda ve görev ayrıntısında.
export function DokumanAdi({ ad, onAc, bulunamadi = false }: DokumanAdiOzellikleri) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <DosyaTuruRozeti dosyaAdi={ad} />
      <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 3 }}>
        <button
          type="button"
          title="Dosyayı aç"
          onClick={onAc}
          style={{
            padding: 0,
            border: 'none',
            background: 'transparent',
            font: 'inherit',
            fontSize: YAZI_BOYUTU.tablo,
            fontWeight: YAZI_KALINLIGI.yariKalin,
            color: RENKLER.baglanti,
            textAlign: 'left',
            overflowWrap: 'anywhere',
            cursor: 'pointer'
          }}
        >
          {ad}
        </button>
        {bulunamadi && <DurumEtiketi alcak gorunus="beklemede" metin="Dosya bulunamadı" />}
      </div>
    </div>
  )
}

const ETIKET = { fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.orta, color: RENKLER.yaziIkincil } as const

export interface DosyaSecimiOzellikleri {
  // Seçilen dosyanın adı; seçilmediyse null.
  dosyaAdi: string | null
  // "Dosya seç" düğmesi; dosya penceresini program açar.
  onSec: () => void
}

// Zorunlu "Dosya" alanı. Pencere açılınca odak düğmesindedir.
export function DosyaSecimi({ dosyaAdi, onSec }: DosyaSecimiOzellikleri) {
  const kimlik = useId()
  const kutu = { height: 40, boxSizing: 'border-box', padding: '0 12px', border: `1px solid ${RENKLER.dugmeCizgisi}`, borderRadius: 9, background: RENKLER.beyaz } as const
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span style={ETIKET}>
        Dosya
        <span title="Zorunlu alan" style={{ color: RENKLER.baglanti }}>
          {' *'}
        </span>
      </span>
      <div style={{ display: 'flex', gap: 8 }}>
        <div style={{ ...kutu, flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', fontSize: YAZI_BOYUTU.govde }}>
          <span
            id={kimlik}
            title={dosyaAdi ?? undefined}
            style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: dosyaAdi === null ? RENKLER.yaziIkincil : RENKLER.lacivert }}
          >
            {dosyaAdi ?? 'Dosya seçilmedi'}
          </span>
        </div>
        <button
          type="button"
          data-odaklan
          aria-describedby={kimlik}
          onClick={onSec}
          style={{ ...kutu, font: 'inherit', fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.lacivert, whiteSpace: 'nowrap', cursor: 'pointer' }}
        >
          Dosya seç
        </button>
      </div>
    </div>
  )
}

export interface SecenekKarti<K extends string> {
  kimlik: K
  ad: string
  aciklama: string
  // O an seçilemez, ör. bilgisayardaki dosyada "Ağdaki dosyaya bağlantı".
  kapali?: boolean
  // Seçiliyken kartın içinde, açıklamanın altında görünen ek (F3-15), ör. yazı kutusu.
  ek?: ReactNode
}

export interface SecenekKartlariOzellikleri<K extends string> {
  ad: string
  secenekler: readonly SecenekKarti<K>[]
  secili: K
  // Kartlar yan yana dizilir, sığmayınca alta geçer; adları ekranda yazmaz (Excel'den aktarma sorusu, F3-15).
  yanYana?: boolean
  onSec: (kimlik: K) => void
}

// Açıklamalı seçenekler, alt alta; biri seçilir (Saklama). Klavye: Tab ile girilir, oklarla seçilir.
export function SecenekKartlari<K extends string>({ ad, secenekler, secili, yanYana = false, onSec }: SecenekKartlariOzellikleri<K>) {
  const grup = useId()
  return (
    <div
      role="radiogroup"
      aria-label={ad}
      style={yanYana ? { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 } : { display: 'flex', flexDirection: 'column', gap: 8 }}
    >
      {!yanYana && (
        <span aria-hidden="true" style={ETIKET}>
          {ad}
        </span>
      )}
      {secenekler.map((s) => {
        const seciliMi = s.kimlik === secili
        return (
          <div
            key={s.kimlik}
            style={{
              borderRadius: 10,
              border: seciliMi ? `2px solid ${RENKLER.camgobegi}` : `1px solid ${RENKLER.dugmeCizgisi}`,
              background: seciliMi ? RENKLER.ayrintiZemini : s.kapali ? RENKLER.acikZemin : RENKLER.beyaz
            }}
          >
            <label
              style={{
                display: 'flex',
                gap: 10,
                padding: seciliMi ? '11px 13px' : '12px 14px', // kalın çerçeve kartın boyunu değiştirmez
                cursor: s.kapali ? 'default' : 'pointer'
              }}
            >
              <input
                type="radio"
                name={grup}
                checked={seciliMi}
                disabled={s.kapali}
                onChange={() => onSec(s.kimlik)}
                aria-label={s.ad}
                aria-describedby={`${grup}-${s.kimlik}`}
                style={{
                  appearance: 'none',
                  flex: 'none',
                  width: 18,
                  height: 18,
                  boxSizing: 'border-box',
                  margin: '1px 0 0',
                  borderRadius: 9,
                  border: seciliMi ? `5px solid ${RENKLER.grafit}` : `1.5px solid ${RENKLER.soluk}`,
                  background: RENKLER.beyaz
                }}
              />
              <span style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span style={{ fontSize: YAZI_BOYUTU.govde, fontWeight: YAZI_KALINLIGI.yariKalin, color: s.kapali ? RENKLER.soluk : RENKLER.lacivert }}>{s.ad}</span>
                <span id={`${grup}-${s.kimlik}`} style={{ fontSize: YAZI_BOYUTU.etiket, lineHeight: 1.45, color: RENKLER.yaziIkincil }}>
                  {s.aciklama}
                </span>
              </span>
            </label>
            {seciliMi && s.ek && <div style={{ padding: '0 13px 11px 39px' }}>{s.ek}</div>}
          </div>
        )
      })}
    </div>
  )
}
