import { Fragment, useId, type CSSProperties, type ReactNode } from 'react'
import { DurumEtiketi } from './DurumEtiketi'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

// Dokümanlar sekmesinin ve "Doküman ekle" penceresinin parçaları (F2-11l). Dosya seçme, açma ve kontrol programdadır.

// Dosyanın türü, adının uzantısından: "Rapor.docx" → DOCX. Uzantısı olmayan ya da rozete sığmayan dosyada DOSYA yazar.
export function dosyaTuru(dosyaAdi: string): string {
  const uzanti = /[^.]\.([A-Za-z0-9]{1,4})$/.exec(dosyaAdi.trim())?.[1]
  return uzanti === undefined ? 'DOSYA' : uzanti.toUpperCase()
}

// tur: dosyanın adından bulunan tür yerine yazılır, ör. internet adresinde "WEB".
export function DosyaTuruRozeti({ dosyaAdi, tur }: { dosyaAdi: string; tur?: string }) {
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
      {tur ?? dosyaTuru(dosyaAdi)}
    </span>
  )
}

export interface DokumanAdiOzellikleri {
  ad: string
  onAc: () => void
  // Dosya yerinde değil: adın altında "Dosya bulunamadı" etiketi görünür.
  bulunamadi?: boolean
  // İnternet adresi (F3-27): rozette WEB, ipucunda bu adres yazar.
  adres?: string
}

// Dokümanın tür rozeti ve tıklanınca açılan adı: Dokümanlar tablosunda ve görev ayrıntısında.
export function DokumanAdi({ ad, onAc, bulunamadi = false, adres }: DokumanAdiOzellikleri) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <DosyaTuruRozeti dosyaAdi={ad} tur={adres === undefined ? undefined : 'WEB'} />
      <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 3 }}>
        <button
          type="button"
          title={adres ?? 'Dosyayı aç'}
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
  // "Dosya *" yazısı görünmez (Dosya / bağlantı penceresi, F3-27).
  adsiz?: boolean
}

// Zorunlu "Dosya" alanı. Pencere açılınca odak düğmesindedir.
export function DosyaSecimi({ dosyaAdi, onSec, adsiz = false }: DosyaSecimiOzellikleri) {
  const kimlik = useId()
  const kutu = { height: 40, boxSizing: 'border-box', padding: '0 12px', border: `1px solid ${RENKLER.dugmeCizgisi}`, borderRadius: 9, background: RENKLER.beyaz } as const
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {!adsiz && (
        <span style={ETIKET}>
          Dosya
          <span title="Zorunlu alan" style={{ color: RENKLER.baglanti }}>
            {' *'}
          </span>
        </span>
      )}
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

// Seçenek yuvarlağı; boy: çapı.
export const radyoStili = (secili: boolean, boy: number): CSSProperties => ({
  appearance: 'none',
  flex: 'none',
  width: boy,
  height: boy,
  boxSizing: 'border-box',
  margin: 0,
  borderRadius: boy / 2,
  border: secili ? `5px solid ${RENKLER.grafit}` : `1.5px solid ${RENKLER.soluk}`,
  background: RENKLER.beyaz
})

export interface SecenekKarti<K extends string> {
  kimlik: K
  ad: string
  aciklama?: string
  // O an seçilemez, ör. bilgisayardaki dosyada "Ağdaki dosyaya bağlantı".
  kapali?: boolean
  // Seçiliyken görünen ek, ör. yazı kutusu: yan yana kartlarda kartın içinde (F3-15), alt alta dizilende kartın altında
  // (F3-27).
  ek?: ReactNode
}

export interface SecenekKartlariOzellikleri<K extends string> {
  ad: string
  secenekler: readonly SecenekKarti<K>[]
  secili: K
  // Kartlar yan yana dizilir, sığmayınca alta geçer; adları ekranda yazmaz (Excel'den aktarma sorusu, F3-15).
  yanYana?: boolean
  // Alt alta dizilen kartların üstündeki ad ekranda yazmaz (F3-27).
  adGizli?: boolean
  onSec: (kimlik: K) => void
}

// Açıklamalı seçenekler, alt alta; biri seçilir (Saklama). Klavye: Tab ile girilir, oklarla seçilir.
export function SecenekKartlari<K extends string>({ ad, secenekler, secili, yanYana = false, adGizli = false, onSec }: SecenekKartlariOzellikleri<K>) {
  const grup = useId()
  return (
    <div
      role="radiogroup"
      aria-label={ad}
      style={yanYana ? { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 } : { display: 'flex', flexDirection: 'column', gap: 8 }}
    >
      {!yanYana && !adGizli && (
        <span aria-hidden="true" style={ETIKET}>
          {ad}
        </span>
      )}
      {secenekler.map((s) => {
        const seciliMi = s.kimlik === secili
        return (
          <Fragment key={s.kimlik}>
            <div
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
                  aria-describedby={s.aciklama ? `${grup}-${s.kimlik}` : undefined}
                  style={{ ...radyoStili(seciliMi, 18), margin: '1px 0 0' }}
                />
                <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3, overflowWrap: 'anywhere' }}>
                  <span style={{ fontSize: YAZI_BOYUTU.govde, fontWeight: YAZI_KALINLIGI.yariKalin, color: s.kapali ? RENKLER.soluk : RENKLER.lacivert }}>{s.ad}</span>
                  {s.aciklama && (
                    <span id={`${grup}-${s.kimlik}`} style={{ fontSize: YAZI_BOYUTU.etiket, lineHeight: 1.45, color: RENKLER.yaziIkincil }}>
                      {s.aciklama}
                    </span>
                  )}
                </span>
              </label>
              {yanYana && seciliMi && s.ek && <div style={{ padding: '0 13px 11px 39px' }}>{s.ek}</div>}
            </div>
            {!yanYana && seciliMi && s.ek && <div style={{ margin: '2px 0 4px 14px', paddingLeft: 14, borderLeft: `2px solid ${RENKLER.vurguCizgisi}` }}>{s.ek}</div>}
          </Fragment>
        )
      })}
    </div>
  )
}
