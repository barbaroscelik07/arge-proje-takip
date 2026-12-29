import { Fragment, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { MENU_GENISLIGI, useAcilirYer } from './acilirYer'
import { ACILIR_STILI, SECENEK_STILI } from './girisler'
import { AcKapaIkonu, UcNoktaIkonu } from './ikonlar'
import { RAPORLAR, type RaporTuru } from './raporlar'
import { RENKLER, YAZI_BOYUTU } from './tema'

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
  // Seçilince aynı menüde üç rapor görünür (F4-11a); seçilen rapor "onRapor" ile bildirilir.
  raporAl: 'Rapor al',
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
  // "raporAl" işlemi varsa verilir: seçilen rapor.
  onRapor?: (rapor: RaporTuru) => void
}

interface Secenek {
  ad: string
  sag?: string // sağda gri yazı
  kapaliMi?: boolean
  ayrac?: boolean
  // Verilirse seçenek menüyü kapatmaz, yerine bu satırları gösterir.
  altlar?: readonly Secenek[]
  sec?: () => void
}

const raporSecenekleri = (onRapor?: (rapor: RaporTuru) => void): Secenek[] =>
  (Object.keys(RAPORLAR) as RaporTuru[]).map((r) => ({ ad: RAPORLAR[r].ad, sag: RAPORLAR[r].bicim, sec: () => onRapor?.(r) }))

// "⋯" menüsü (BT-024). Bölüm başlığında, alanda ve tablo satırında kullanılabilir.
export function IslemMenusu<I extends MenuIslemi = Islem>(o: IslemMenusuOzellikleri<I>) {
  const { onSec, kapali = [], kucuk = false } = o
  const islemler = o.islemler ?? (ISLEMLER as readonly MenuIslemi[] as readonly I[])
  const secenekler = islemler.map((islem): Secenek => ({
    ad: ISLEM_ADLARI[islem],
    kapaliMi: kapali.includes(islem),
    ayrac: o.silAyrac === true && islem === 'sil',
    ...(islem === 'raporAl' ? { altlar: raporSecenekleri(o.onRapor) } : { sec: () => onSec(islem) })
  }))
  if (o.ekIslem) secenekler.splice((islemler as readonly MenuIslemi[]).indexOf('yenidenAdlandir') + 1, 0, { ad: o.ekIslem.ad, sec: o.ekIslem.onSec })
  return (
    <AcilirMenu ad={o.ad} secenekler={secenekler} hiza={o.hiza ?? 'sag'}>
      {(ozellikler, acik) => (
        <button
          {...ozellikler}
          type="button"
          tabIndex={o.sekmeDisi ? -1 : 0}
          aria-label={o.ad}
          style={{ ...(kucuk ? KUCUK_DUGME : IKON_DUGMESI), ...(o.acikVurgusu && acik ? { border: `1px solid ${RENKLER.camgobegi}`, background: RENKLER.vurguZemini } : {}) }}
        >
          {o.ikon ?? <UcNoktaIkonu />}
        </button>
      )}
    </AcilirMenu>
  )
}

export interface RaporAlMenusuOzellikleri {
  onRapor: (rapor: RaporTuru) => void
  // Rapor hazırlanırken düğme soluktur.
  hazirlaniyor?: boolean
  hiza?: 'sol' | 'sag'
}

// Proje kartındaki ve seçim satırındaki "Rapor al" düğmesi; basılınca üç rapor (F4-11a, BT-103).
export function RaporAlMenusu({ onRapor, hazirlaniyor = false, hiza = 'sag' }: RaporAlMenusuOzellikleri) {
  return (
    <AcilirMenu ad="Rapor al" secenekler={raporSecenekleri(onRapor)} hiza={hiza}>
      {(ozellikler) => (
        <button
          {...ozellikler}
          type="button"
          disabled={hazirlaniyor}
          style={{ ...IKON_DUGMESI, width: 'auto', gap: 8, padding: '0 12px 0 14px', font: 'inherit', fontSize: YAZI_BOYUTU.yardimci, whiteSpace: 'nowrap', ...(hazirlaniyor ? { color: RENKLER.soluk, cursor: 'default' } : {}) }}
        >
          Rapor al
          <AcKapaIkonu acik />
        </button>
      )}
    </AcilirMenu>
  )
}

interface DugmeBaglantisi {
  ref: RefObject<HTMLButtonElement>
  'aria-haspopup': 'menu'
  'aria-expanded': boolean
  onClick: () => void
}

// Sağda biçim yazan satırlar tek satıra sığsın.
const RAPOR_MENUSU_GENISLIGI = 210

interface AcilirMenuOzellikleri {
  ad: string
  secenekler: readonly Secenek[]
  hiza: 'sol' | 'sag'
  children: (ozellikler: DugmeBaglantisi, acik: boolean) => ReactNode // menünün düğmesi
}

// Düğme ve altında açılan menü. Klavye: Enter, Boşluk ya da aşağı ok açar; oklar, Home ve End gezer; Esc kapatıp düğmeye
// döner. Alt satırlarda Esc ve sol ok önceki satırlara döner.
function AcilirMenu({ ad, secenekler, hiza, children }: AcilirMenuOzellikleri) {
  const [sira, setSira] = useState<number | null>(null) // üzerinde durulan seçenek; null: menü kapalı
  const [ust, setUst] = useState<number | null>(null) // alt satırları gösterilen seçenek
  const kap = useRef<HTMLDivElement>(null)
  const dugme = useRef<HTMLButtonElement>(null)
  const acik = sira !== null
  const gorunen = (ust === null ? undefined : secenekler[ust]?.altlar) ?? secenekler
  const yer = useAcilirYer(dugme, acik, hiza, gorunen.some((s) => s.sag) ? RAPOR_MENUSU_GENISLIGI : MENU_GENISLIGI)

  useLayoutEffect(() => {
    if (sira !== null) kap.current?.querySelectorAll<HTMLElement>('[role="menuitem"]')[sira]?.focus()
  }, [sira, ust])

  const kapan = () => {
    setSira(null)
    setUst(null)
  }
  const kapat = () => {
    kapan()
    dugme.current?.focus()
  }
  const altaGec = (i: number) => {
    setUst(i)
    setSira(0)
  }
  const geri = () => {
    setSira(ust)
    setUst(null)
  }
  const tus = (e: KeyboardEvent) => {
    if (e.key === 'Tab' || (e.key === 'Escape' && !acik)) return
    e.stopPropagation() // menü bir tablo hücresindeyse tuşlar tabloda gezinmesin
    const son = gorunen.length - 1
    const yeni =
      e.key === 'ArrowDown' ? (sira === null || sira === son ? 0 : sira + 1)
      : e.key === 'ArrowUp' ? (sira === null || sira === 0 ? son : sira - 1)
      : acik && e.key === 'Home' ? 0
      : acik && e.key === 'End' ? son
      : null
    if (yeni !== null) {
      e.preventDefault()
      setSira(yeni)
    } else if (ust !== null && (e.key === 'Escape' || e.key === 'ArrowLeft')) {
      e.preventDefault()
      geri()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      kapat()
    } else if (e.key === 'ArrowRight' && sira !== null && gorunen[sira].altlar && !gorunen[sira].kapaliMi) {
      e.preventDefault()
      altaGec(sira)
    }
  }

  return (
    <div
      ref={kap}
      onKeyDown={tus}
      onMouseDown={(e) => e.stopPropagation()}
      onBlur={(e) => {
        // Dışarı tıklamak ya da Tab ile çıkmak kapatır.
        if (acik && !e.currentTarget.contains(e.relatedTarget)) kapan()
      }}
      style={{ display: 'inline-flex' }}
    >
      {children({ ref: dugme, 'aria-haspopup': 'menu', 'aria-expanded': acik, onClick: () => (acik ? kapat() : setSira(0)) }, acik)}
      {acik && (
        <div role="menu" aria-label={(ust === null ? undefined : secenekler[ust]?.ad) ?? ad} style={{ ...ACILIR_STILI, ...yer }}>
          {gorunen.map(({ ad: secenekAdi, sag, kapaliMi = false, ayrac, altlar, sec }, i) => (
            <Fragment key={secenekAdi}>
              {ayrac && <div role="separator" style={{ height: 1, margin: '5px 6px', background: RENKLER.cizgi }} />}
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                aria-disabled={kapaliMi}
                aria-haspopup={altlar && 'menu'}
                // Üzerine gelme değil hareket: klavyeyle açılan menünün altında duran fare seçimi değiştirmesin.
                onMouseMove={() => setSira(i)}
                onClick={() => {
                  if (kapaliMi) return
                  if (altlar) return altaGec(i)
                  kapat()
                  sec?.()
                }}
                style={{
                  ...SECENEK_STILI,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 28,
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
                {sag && <span style={{ fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil }}>{sag}</span>}
                {altlar && <AcKapaIkonu acik={false} />}
              </button>
            </Fragment>
          ))}
        </div>
      )}
    </div>
  )
}
