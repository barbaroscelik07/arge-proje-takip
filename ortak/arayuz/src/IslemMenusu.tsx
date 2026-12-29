import { Fragment, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { useAcilirYer } from './acilirYer'
import { ACILIR_STILI, SECENEK_STILI } from './girisler'
import { UcNoktaIkonu } from './ikonlar'
import { RENKLER } from './tema'

const ISLEM_ADLARI = {
  yenidenAdlandir: 'Yeniden adlandır',
  cogalt: 'Çoğalt',
  yukariTasi: 'Yukarı taşı',
  asagiTasi: 'Aşağı taşı',
  sil: 'Sil',
  // Doküman satırının menüsü (F2-11l).
  ac: 'Aç',
  baglantiyiDegistir: 'Bağlantıyı değiştir',
  listedenKaldir: 'Listeden kaldır',
  // Proje satırının ve kartının menüsü (F3-16a).
  copeTasi: 'Çöp kutusuna taşı',
  // Aynı ürünün dozları (F6-06); "Ana projeden ayır" yalnızca bağlı dozda verilir.
  dozEkle: 'Doz ekle',
  anaProjedenAyir: 'Ana projeden ayır',
  // Çöpteki projenin menüsünde yalnızca bu bulunur (F3-24a).
  geriYukle: 'Geri yükle',
  // Bölümün "+" menüsü (F3-25).
  alanEkle: 'Alan ekle',
  tabloEkle: 'Tablo ekle',
  // Kullanıcının sütununun menüsü (F3-26).
  solaTasi: 'Sola taşı',
  sagaTasi: 'Sağa taşı',
  // Dosya / bağlantı alanının menüsü (F3-27); "Aç" yukarıdadır.
  degistir: 'Değiştir',
  kaldir: 'Kaldır',
  // Projeler · Kartlar'daki kartın menüsü (F6-04).
  durumuDegistir: 'Durumu değiştir',
  onceligiDegistir: 'Önceliği değiştir'
} as const

export type MenuIslemi = keyof typeof ISLEM_ADLARI
// Bölüm ve alan menüsündeki işlemler.
export type Islem = 'yenidenAdlandir' | 'yukariTasi' | 'asagiTasi' | 'sil'
// Bölümün "+" menüsündeki işlemler.
export type EklemeIslemi = 'alanEkle' | 'tabloEkle'
// Kullanıcının eklediği sütunun menüsündeki işlemler.
export type SutunIslemi = 'yenidenAdlandir' | 'solaTasi' | 'sagaTasi' | 'sil'
// Dosya / bağlantı alanının menüsündeki işlemler.
export type DosyaIslemi = 'ac' | 'degistir' | 'kaldir'
// Kartlar'daki kartın menüsündeki işlemler; seçilince kartın içinde değer listesi açılır.
export type KartIslemi = 'durumuDegistir' | 'onceligiDegistir'
// Tablo satırının menüsündeki işlemler.
export type SatirIslemi = Exclude<MenuIslemi, EklemeIslemi | SutunIslemi | DosyaIslemi | KartIslemi> | 'sil' | 'ac'

const ISLEMLER: readonly Islem[] = ['yenidenAdlandir', 'yukariTasi', 'asagiTasi', 'sil']
export const SATIR_ISLEMLERI: readonly SatirIslemi[] = ['cogalt', 'yukariTasi', 'asagiTasi', 'sil']

export const IKON_DUGMESI: CSSProperties = {
  width: 36,
  height: 36,
  padding: 0,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: RENKLER.beyaz,
  border: `1px solid ${RENKLER.dugmeCizgisi}`,
  borderRadius: 9,
  color: RENKLER.lacivert,
  cursor: 'pointer'
}

// Tablo satırındaki ve alan adının yanındaki çerçevesiz küçük düğme.
export const KUCUK_DUGME: CSSProperties = {
  ...IKON_DUGMESI,
  width: 26,
  height: 26,
  border: 'none',
  borderRadius: 6,
  background: 'transparent',
  color: RENKLER.yaziIkincil
}

// Menüye programın eklediği seçenek (F2-11n), ör. "Seçenekleri düzenle". Yazısını program verir.
export interface EkIslem {
  ad: string
  onSec: () => void
}

export interface IslemMenusuOzellikleri<I extends MenuIslemi> {
  // Ekran okuyucunun okuyacağı ad, ör. "Genel Proje Bilgileri: bölüm işlemleri".
  ad: string
  // Görünecek seçenekler, sırasıyla. Verilmezse bölüm ve alan menüsünün dört seçeneği.
  islemler?: readonly I[]
  // Seçim yalnızca bildirilir. "sil" de silmez: program önce OnayPenceresi ile sorar.
  onSec: (islem: I) => void
  // O an yapılamayan işlemler, ör. ilk bölümde "yukariTasi". Menüde soluk görünür ve seçilemez.
  kapali?: readonly I[]
  // "Yeniden adlandır"ın altında (o yoksa en üstte) görünür; verilmezse yoktur.
  ekIslem?: EkIslem
  // Çerçevesiz 26 px'lik düğme; verilmezse bölüm başlığındaki 36 px'lik çerçeveli düğme.
  kucuk?: boolean
  // Menünün hizalanacağı düğme kenarı; verilmezse sağ. Pencereye sığmazsa öteki kenar kullanılır.
  hiza?: 'sol' | 'sag'
  // Düğme Tab sırasında değil (ör. tabloda yalnızca üzerinde durulan satırın düğmesi sıradadır).
  sekmeDisi?: boolean
  // Düğmenin simgesi; verilmezse "⋯".
  ikon?: ReactNode
  // Menü açıkken düğme vurgulanır (F3-25).
  acikVurgusu?: boolean
  // "Sil"in üstünde ince çizgi (sütun menüsü, F3-26).
  silAyrac?: boolean
}

// "⋯" menüsü (BT-024). Bölüm başlığında, alanda ve tablo satırında kullanılabilir. Klavye: Enter, Boşluk ya da aşağı ok
// açar; oklar, Home ve End gezer; Esc kapatıp düğmeye döner.
export function IslemMenusu<I extends MenuIslemi = Islem>(o: IslemMenusuOzellikleri<I>) {
  const { ad, onSec, kapali = [], kucuk = false, sekmeDisi = false, hiza = 'sag' } = o
  const islemler = o.islemler ?? (ISLEMLER as readonly MenuIslemi[] as readonly I[])
  const secenekler = islemler.map((islem) => ({ ad: ISLEM_ADLARI[islem] as string, kapaliMi: kapali.includes(islem), ayrac: o.silAyrac === true && islem === 'sil', sec: () => onSec(islem) }))
  if (o.ekIslem) secenekler.splice((islemler as readonly MenuIslemi[]).indexOf('yenidenAdlandir') + 1, 0, { ad: o.ekIslem.ad, kapaliMi: false, ayrac: false, sec: o.ekIslem.onSec })
  const [sira, setSira] = useState<number | null>(null) // üzerinde durulan seçenek; null: menü kapalı
  const kap = useRef<HTMLDivElement>(null)
  const dugme = useRef<HTMLButtonElement>(null)
  const acik = sira !== null
  const yer = useAcilirYer(dugme, acik, hiza)

  useLayoutEffect(() => {
    if (sira !== null) kap.current?.querySelectorAll<HTMLElement>('[role="menuitem"]')[sira]?.focus()
  }, [sira])

  const kapat = () => {
    setSira(null)
    dugme.current?.focus()
  }
  const tus = (e: KeyboardEvent) => {
    if (e.key === 'Tab' || (e.key === 'Escape' && !acik)) return
    e.stopPropagation() // menü bir tablo hücresindeyse tuşlar tabloda gezinmesin
    const son = secenekler.length - 1
    const yeni =
      e.key === 'ArrowDown' ? (sira === null || sira === son ? 0 : sira + 1)
      : e.key === 'ArrowUp' ? (sira === null || sira === 0 ? son : sira - 1)
      : acik && e.key === 'Home' ? 0
      : acik && e.key === 'End' ? son
      : null
    if (yeni !== null) {
      e.preventDefault()
      setSira(yeni)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      kapat()
    }
  }

  return (
    <div
      ref={kap}
      onKeyDown={tus}
      onMouseDown={(e) => e.stopPropagation()}
      onBlur={(e) => {
        // Dışarı tıklamak ya da Tab ile çıkmak kapatır.
        if (acik && !e.currentTarget.contains(e.relatedTarget)) setSira(null)
      }}
      style={{ display: 'inline-flex' }}
    >
      <button
        ref={dugme}
        type="button"
        tabIndex={sekmeDisi ? -1 : 0}
        aria-label={ad}
        aria-haspopup="menu"
        aria-expanded={acik}
        onClick={() => (acik ? kapat() : setSira(0))}
        style={{ ...(kucuk ? KUCUK_DUGME : IKON_DUGMESI), ...(o.acikVurgusu && acik ? { border: `1px solid ${RENKLER.camgobegi}`, background: RENKLER.vurguZemini } : {}) }}
      >
        {o.ikon ?? <UcNoktaIkonu />}
      </button>
      {acik && (
        <div role="menu" aria-label={ad} style={{ ...ACILIR_STILI, ...yer }}>
          {secenekler.map(({ ad: secenekAdi, kapaliMi, ayrac, sec }, i) => (
            <Fragment key={secenekAdi}>
              {ayrac && <div role="separator" style={{ height: 1, margin: '5px 6px', background: RENKLER.cizgi }} />}
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                aria-disabled={kapaliMi}
                // Üzerine gelme değil hareket: klavyeyle açılan menünün altında duran fare seçimi değiştirmesin.
                onMouseMove={() => setSira(i)}
                onClick={() => {
                  if (kapaliMi) return
                  kapat()
                  sec()
                }}
                style={{
                  ...SECENEK_STILI,
                  display: 'block',
                  width: '100%',
                  border: 'none',
                  outline: 'none',
                  fontFamily: 'inherit',
                  textAlign: 'left',
                  background: i === sira ? RENKLER.vurguZemini : 'transparent',
                  color: kapaliMi ? RENKLER.soluk : RENKLER.lacivert,
                  cursor: kapaliMi ? 'default' : 'pointer'
                }}
              >
                {secenekAdi}
              </button>
            </Fragment>
          ))}
        </div>
      )}
    </div>
  )
}
