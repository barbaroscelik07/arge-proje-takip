import type { CSSProperties } from 'react'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

// Etiketin görünüşü. Proje ve görev durumlarının görünüşü aşağıdaki PROJE_DURUMLARI ve GOREV_DURUMU_GORUNUSLERI'nde,
// sipariş durumlarınınki SIPARIS_DURUMU_GORUNUSLERI'ndedir.
export type DurumGorunusu =
  | 'baslamadi'
  | 'suruyor'
  | 'beklemede'
  | 'yarimKaldi'
  | 'tamamlandi'
  | 'pasif'
  | 'bekliyor'
  | 'serbest'
  | 'uygulanamaz'
  | 'basarisiz'

export const DURUM_GORUNUSLERI: Readonly<Record<DurumGorunusu, CSSProperties>> = {
  baslamadi: { background: RENKLER.beyaz, border: `1px solid ${RENKLER.soluk}`, color: RENKLER.yaziPasif },
  suruyor: { background: RENKLER.suruyorZemin, color: RENKLER.suruyorYazi }, // Devam ediyor, Sipariş edildi
  // Sarı etiketin yazısı laciverttir (G3). A4 ekranında yazı kahverengiydi (#5C4500).
  beklemede: { background: RENKLER.sariZemin, color: RENKLER.lacivert, boxShadow: `inset 0 0 0 1px ${RENKLER.sariCizgi}` },
  yarimKaldi: { background: RENKLER.yarimZemin, color: RENKLER.grafit, boxShadow: `inset 0 0 0 1px ${RENKLER.soluk}` },
  tamamlandi: { background: RENKLER.tamamZemin, color: RENKLER.tamamYazi }, // Tamamlandı, Temin edildi
  pasif: { background: RENKLER.pasifZemin, color: RENKLER.yaziPasif }, // İptal edildi, İptal
  bekliyor: { background: RENKLER.pasifZemin, color: RENKLER.yaziSekme }, // Sipariş edilecek
  serbest: { background: RENKLER.pasifZemin, color: RENKLER.yaziSekme, fontStyle: 'italic' }, // kullanıcının yazdığı durum
  // Çerçevesiz açık gri (TASARIM.md "Proje kartında ekleme, silme ve menüler" 13); A4 ekranında kesik çerçeveliydi.
  uygulanamaz: { background: RENKLER.pasifZemin, color: RENKLER.yaziSekme },
  // Excel'den aktarmada "Aktarılamadı": aynı listede sarı olabildiği için kırmızı kullanılmaz (G2).
  basarisiz: { background: RENKLER.beyaz, color: RENKLER.grafit, boxShadow: `inset 0 0 0 1.5px ${RENKLER.grafit}` }
}

export interface DurumEtiketiOzellikleri {
  gorunus: DurumGorunusu
  metin: string
  // Görev ve sipariş satırlarındaki daha alçak etiket.
  alcak?: boolean
  // Tablonun seçili satırında: "suruyor" etiketinin zemini, seçili satırın zemininden ayrılsın diye biraz koyudur (A4).
  seciliSatirda?: boolean
}

export function DurumEtiketi({ gorunus, metin, alcak = false, seciliSatirda = false }: DurumEtiketiOzellikleri) {
  const cerceve = gorunus === 'baslamadi' ? 1 : 0 // çerçeveli etiket ötekilerle aynı boyda kalır
  return (
    <span
      style={{
        display: 'inline-block',
        padding: `${(alcak ? 3 : 4) - cerceve}px ${10 - cerceve}px`,
        borderRadius: 999,
        fontSize: YAZI_BOYUTU.etiket,
        fontWeight: YAZI_KALINLIGI.yariKalin,
        whiteSpace: 'nowrap',
        ...DURUM_GORUNUSLERI[gorunus],
        ...(seciliSatirda && gorunus === 'suruyor' ? { background: RENKLER.suruyorSeciliZemin } : {})
      }}
    >
      {metin}
    </span>
  )
}

// Proje durumlarının kesin listesi, ekrandaki sırasıyla (TASARIM.md "Proje durumları, öncelik ve menü").
// "soluk": projenin adı, öncelik rozeti ve ilerleme yazısı da gri gösterilir.
export const PROJE_DURUMLARI = {
  Başlamadı: { gorunus: 'baslamadi', soluk: false },
  'Devam ediyor': { gorunus: 'suruyor', soluk: false },
  Beklemede: { gorunus: 'beklemede', soluk: false },
  'Yarım kaldı': { gorunus: 'yarimKaldi', soluk: false },
  Tamamlandı: { gorunus: 'tamamlandi', soluk: false },
  'İptal edildi': { gorunus: 'pasif', soluk: true }
} as const satisfies Record<string, { gorunus: DurumGorunusu; soluk: boolean }>

export type ProjeDurumu = keyof typeof PROJE_DURUMLARI

export function ProjeDurumuEtiketi({ durum, ...o }: { durum: ProjeDurumu; alcak?: boolean; seciliSatirda?: boolean }) {
  return <DurumEtiketi {...o} gorunus={PROJE_DURUMLARI[durum].gorunus} metin={durum} />
}

// Görev durumlarının kesin listesi, ekrandaki sırasıyla (F2-11j; TASARIM.md "Proje kartında ekleme, silme ve menüler"
// 13). İlk dördü proje durumundaki karşılığıyla aynı görünür.
export const GOREV_DURUMU_GORUNUSLERI = {
  Başlamadı: PROJE_DURUMLARI['Başlamadı'].gorunus,
  'Devam ediyor': PROJE_DURUMLARI['Devam ediyor'].gorunus,
  Beklemede: PROJE_DURUMLARI['Beklemede'].gorunus,
  Tamamlandı: PROJE_DURUMLARI['Tamamlandı'].gorunus,
  Uygulanamaz: 'uygulanamaz'
} as const satisfies Record<string, DurumGorunusu>

export type GorevDurumuAdi = keyof typeof GOREV_DURUMU_GORUNUSLERI

export function GorevDurumuEtiketi({ durum, ...o }: { durum: GorevDurumuAdi; alcak?: boolean; seciliSatirda?: boolean }) {
  return <DurumEtiketi {...o} gorunus={GOREV_DURUMU_GORUNUSLERI[durum]} metin={durum} />
}

// Sipariş durumları, listedeki sırasıyla (F2-11l; TASARIM.md "Sipariş durumu"). Kullanıcının serbest yazdığı başka durum
// eğik yazıyla gösterilir.
export const SIPARIS_DURUMU_GORUNUSLERI = {
  'Sipariş edilecek': 'bekliyor',
  'Sipariş edildi': 'suruyor',
  'Temin edildi': 'tamamlandi',
  İptal: 'pasif'
} as const satisfies Record<string, DurumGorunusu>

export function SiparisDurumuEtiketi({ durum, seciliSatirda }: { durum: string; seciliSatirda?: boolean }) {
  const gorunus = Object.hasOwn(SIPARIS_DURUMU_GORUNUSLERI, durum) ? SIPARIS_DURUMU_GORUNUSLERI[durum as keyof typeof SIPARIS_DURUMU_GORUNUSLERI] : 'serbest'
  return <DurumEtiketi alcak gorunus={gorunus} metin={durum} seciliSatirda={seciliSatirda} />
}
