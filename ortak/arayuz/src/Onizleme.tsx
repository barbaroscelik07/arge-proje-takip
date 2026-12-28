import { useState, type CSSProperties, type ReactNode } from 'react'
import { BasitTablo, type BasitTabloOzellikleri } from './BasitTablo'
import { SecenekKartlari } from './Dokuman'
import { DURUM_GORUNUSLERI } from './DurumEtiketi'
import { AcKapaIkonu } from './ikonlar'
import { KUCUK_DUGME } from './IslemMenusu'
import { OneriliKutu } from './OneriliKutu'
import { AdListesi } from './SecimSatiri'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

// "Excel'den aktar" › Önizleme ekranının parçaları (F3-15). Soruları, uyarıları ve bilgileri program verir.

const KART: CSSProperties = { background: RENKLER.beyaz, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14, overflow: 'clip' }
const BAG: CSSProperties = { padding: 0, border: 'none', background: 'transparent', font: 'inherit', fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.baglanti, cursor: 'pointer' }

export interface AktarilacakProje {
  kimlik: string
  ad: string
  soruSayisi: number
  // Kullanıcı projeyi açıp sorularını gördü: etiketi sarıdan griye döner.
  bakildi: boolean
  // Programdaki proje okunamadı (F3-16d): soru etiketinin yerinde "Okunamadı" yazar.
  okunamadi?: boolean
  // Proje Raporu'nda değişen bir şey yok (F5-42): "Soru yok" yerine "Değişiklik yok" yazar.
  degisiklikYok?: boolean
}

export interface AktarilacakProjelerOzellikleri {
  projeler: readonly AktarilacakProje[]
  secili: string
  onSec: (kimlik: string) => void
}

export function AktarilacakProjeler({ projeler, secili, onSec }: AktarilacakProjelerOzellikleri) {
  return (
    <nav aria-label="Aktarılacak projeler" style={{ ...KART, flex: '0 1 270px', boxSizing: 'border-box', padding: '12px 8px' }}>
      <span style={{ display: 'block', padding: '4px 12px 8px', fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.orta, color: RENKLER.yaziIkincil }}>Projeler ({projeler.length})</span>
      <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {projeler.map((p) => {
          const seciliMi = p.kimlik === secili
          return (
            <li key={p.kimlik}>
              <button
                type="button"
                aria-current={seciliMi ? 'true' : undefined}
                onClick={() => onSec(p.kimlik)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '10px 12px',
                  border: 'none',
                  borderRadius: 9,
                  outlineOffset: -2,
                  background: seciliMi ? RENKLER.vurguZemini : 'transparent',
                  font: 'inherit',
                  fontSize: YAZI_BOYUTU.tablo,
                  fontWeight: seciliMi ? YAZI_KALINLIGI.yariKalin : YAZI_KALINLIGI.normal,
                  color: RENKLER.lacivert,
                  textAlign: 'left',
                  cursor: 'pointer'
                }}
              >
                <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{p.ad}</span>
                {p.okunamadi || p.soruSayisi > 0 ? (
                  <span style={{ ...DURUM_GORUNUSLERI[p.okunamadi ? 'basarisiz' : p.bakildi ? 'bekliyor' : 'beklemede'], flex: 'none', padding: '2px 8px', borderRadius: 999, fontSize: 11.5, fontWeight: YAZI_KALINLIGI.yariKalin, whiteSpace: 'nowrap' }}>{p.okunamadi ? 'Okunamadı' : `${p.soruSayisi} soru`}</span>
                ) : (
                  <span style={{ flex: 'none', fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.normal, color: RENKLER.yaziIkincil, whiteSpace: 'nowrap' }}>{p.degisiklikYok ? 'Değişiklik yok' : 'Soru yok'}</span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

// Başlıklı kart: "Sorular (3)", "Uyarılar (3)", "Aktarılacak bilgiler".
export function OnizlemeKarti({ ad, sayi, not, children }: { ad: string; sayi?: number; not?: string; children: ReactNode }) {
  return (
    <section aria-label={ad} style={KART}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: '14px 20px' }}>
        <h2 style={{ margin: 0, flex: 1, fontSize: YAZI_BOYUTU.bolumBasligi, fontWeight: YAZI_KALINLIGI.yariKalin }}>
          {ad}
          {sayi !== undefined && ` (${sayi})`}
        </h2>
        {not !== undefined && <span style={{ fontSize: YAZI_BOYUTU.etiket, color: RENKLER.yaziIkincil }}>{not}</span>}
      </div>
      {children}
    </section>
  )
}

export interface SoruSecenegi {
  kimlik: string
  ad: string
  aciklama?: string
  // Seçilince kartın içinde yazı kutusu açılır; öneriler altında listelenir, serbest de yazılır.
  yazi?: { ad: string; oneriler: readonly string[] }
}

export interface AktarimSorusu {
  kimlik: string
  baslik: string // ör. "Görev 5 · Hammadde analizleri"
  aciklama?: string // ör. "Bitiş tarihi dolu (27.04.2026) ama tamamlanma %90."
  // Sorunun ilgili olduğu satırlar (F5-42), ör. Excel'de olmayanlar: en çok 10 ad, sonra "ve 3 satır daha".
  satirAdlari?: readonly string[]
  secenekler: readonly SoruSecenegi[]
  // Önerilen seçenek; adının yanında "(önerilen)" yazar. Yazı kutusu boş bırakılırsa bu seçenek geçerli olur.
  onerilen: string
  yanit: SoruYaniti
}

export interface SoruYaniti {
  secenek: string
  yazi: string // yalnızca yazı kutulu seçenekte
}

export interface SoruListesiOzellikleri {
  sorular: readonly AktarimSorusu[]
  onYanit: (soru: string, yanit: SoruYaniti) => void
}

// Projenin soruları; soru yoksa görünmez.
export function SoruListesi({ sorular, onYanit }: SoruListesiOzellikleri) {
  const [acilan, setAcilan] = useState<string | null>(null) // yazı kutusunu kullanıcının az önce açtığı soru: odak kutuya geçer
  if (sorular.length === 0) return null
  return (
    <OnizlemeKarti ad="Sorular" sayi={sorular.length} not="Önerilen seçenek işaretli gelir">
      {sorular.map((soru) => (
        <div key={soru.kimlik} style={{ padding: '16px 20px', borderTop: `1px solid ${RENKLER.satirCizgisi}`, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ fontSize: YAZI_BOYUTU.govde, fontWeight: YAZI_KALINLIGI.yariKalin }}>{soru.baslik}</span>
          {soru.aciklama && <span style={{ fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.menuSecili }}>{soru.aciklama}</span>}
          {soru.satirAdlari && soru.satirAdlari.length > 0 && (
            <div style={{ margin: '-8px 0', fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.menuSecili }}>
              <AdListesi adlar={soru.satirAdlari} nesne="satır" />
            </div>
          )}
          <SecenekKartlari
            yanYana
            ad={soru.baslik}
            secili={soru.yanit.secenek}
            onSec={(secenek) => {
              setAcilan(soru.kimlik)
              onYanit(soru.kimlik, { secenek, yazi: '' })
            }}
            secenekler={soru.secenekler.map((s) => ({
              kimlik: s.kimlik,
              ad: s.kimlik === soru.onerilen ? `${s.ad} (önerilen)` : s.ad,
              aciklama: s.aciklama,
              ek: s.yazi && (
                <OneriliKutu
                  ad={s.yazi.ad}
                  oneriler={s.yazi.oneriler}
                  deger={soru.yanit.yazi}
                  odaklan={acilan === soru.kimlik}
                  onDegis={(yazi) => onYanit(soru.kimlik, { secenek: s.kimlik, yazi })}
                  onAyril={() => {
                    if (soru.yanit.yazi.trim() === '') onYanit(soru.kimlik, { secenek: soru.onerilen, yazi: '' })
                  }}
                />
              )
            }))}
          />
        </div>
      ))}
    </OnizlemeKarti>
  )
}

// Projenin uyarıları; uyarı yoksa görünmez.
export function UyariListesi({ uyarilar }: { uyarilar: readonly string[] }) {
  if (uyarilar.length === 0) return null
  return (
    <OnizlemeKarti ad="Uyarılar" sayi={uyarilar.length}>
      <ul style={{ margin: 0, padding: '14px 20px 16px 38px', borderTop: `1px solid ${RENKLER.satirCizgisi}`, display: 'flex', flexDirection: 'column', gap: 6, fontSize: YAZI_BOYUTU.tablo, lineHeight: 1.5 }}>
        {uyarilar.map((u, i) => (
          <li key={i}>{u}</li>
        ))}
      </ul>
    </OnizlemeKarti>
  )
}

// "Programda yeri olmayan bilgiler"; bilgi yoksa görünmez.
export function YeriOlmayanBilgiler({ bilgiler }: { bilgiler: readonly { ad: string; deger: string }[] }) {
  if (bilgiler.length === 0) return null
  return (
    <OnizlemeKarti ad="Programda yeri olmayan bilgiler" sayi={bilgiler.length}>
      <div style={{ padding: '14px 20px 16px', borderTop: `1px solid ${RENKLER.satirCizgisi}`, display: 'flex', flexDirection: 'column', gap: 8, fontSize: YAZI_BOYUTU.tablo, lineHeight: 1.5 }}>
        {bilgiler.map((b, i) => (
          <span key={i} style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            <b style={{ fontWeight: YAZI_KALINLIGI.yariKalin }}>{b.ad}:</b> {b.deger}
          </span>
        ))}
        <span style={{ fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>Kaybolmaz; Genel Proje Bilgileri'nde “Excel'den aktarılan notlar” alanına yazılır.</span>
      </div>
    </OnizlemeKarti>
  )
}

export interface AcilirBolumOzellikleri {
  ad: string // ör. "Tedarik"
  ozet: string // ör. "28 satır"
  acik: boolean
  onAcKapat: () => void
  children: ReactNode
}

// "Aktarılacak bilgiler" kartındaki açılıp kapanan bölüm. Satırın her yerine basılabilir.
export function AcilirBolum({ ad, ozet, acik, onAcKapat, children }: AcilirBolumOzellikleri) {
  return (
    <div style={{ borderTop: `1px solid ${RENKLER.satirCizgisi}` }}>
      <button
        type="button"
        aria-expanded={acik}
        onClick={onAcKapat}
        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '9px 20px', border: 'none', outlineOffset: -2, background: 'transparent', font: 'inherit', color: RENKLER.lacivert, textAlign: 'left', cursor: 'pointer' }}
      >
        <span aria-hidden="true" style={{ ...KUCUK_DUGME, width: 28, height: 28, color: RENKLER.lacivert }}>
          <AcKapaIkonu acik={acik} />
        </span>
        <span style={{ flex: 1, fontSize: YAZI_BOYUTU.govde, fontWeight: YAZI_KALINLIGI.orta }}>{ad}</span>
        <span style={{ fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>{ozet}</span>
      </button>
      {acik && <div style={{ margin: '0 20px 14px' }}>{children}</div>}
    </div>
  )
}

const ILK_SATIR_SAYISI = 3

// Açılır bölümdeki salt okunur tablo: ilk 3 satır, kalanı "25 satır daha göster" ile açılır.
export function OnizlemeTablosu<S>(o: BasitTabloOzellikleri<S>) {
  const [hepsi, setHepsi] = useState(false)
  const kalan = hepsi ? 0 : Math.max(0, o.satirlar.length - ILK_SATIR_SAYISI)
  return (
    <div style={{ border: `1px solid ${RENKLER.cizgi}`, borderRadius: 10, overflow: 'clip' }}>
      <BasitTablo {...o} satirlar={kalan > 0 ? o.satirlar.slice(0, ILK_SATIR_SAYISI) : o.satirlar} />
      {kalan > 0 && (
        <div style={{ padding: '10px 16px', borderTop: `1px solid ${RENKLER.satirCizgisi}` }}>
          <button type="button" onClick={() => setHepsi(true)} style={BAG}>
            {kalan} satır daha göster
          </button>
        </div>
      )}
    </div>
  )
}
