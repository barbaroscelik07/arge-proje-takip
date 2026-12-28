import { useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { OnayPenceresi, RENKLER, SATIR_ISLEMLERI, Tablo, YAZI_BOYUTU, type SatirIslemi, type TabloSutunu } from '@arge/arayuz'
import type { DokumanBagYeri, KartIslemi, TabloYeri } from '../../kopru'
import { GosterilecekSatir } from './gosterilecekYer'
import { useHucrePanosu, type PanoSecimi } from './useHucrePanosu'
import { yaziAliniyor } from './yarimYazi'

// F2-36: Proje kartındaki düzenlenebilen tablolar (Bilgiler, Etkin Madde lotları, Tedarik; TASARIM.md "Proje kartında
// ekleme, silme ve menüler" 8 ve 9). Yeni satır sona boş gelir ve ilk hücresi düzenlemeye açılır; ilk değer girilince
// kaydedilir, değer girilmeden satırdan çıkılırsa kalmaz. Satır menüsü: Çoğalt, Yukarı taşı, Aşağı taşı, Sil (onayla).
// F2-41b: satır, solundaki tutamaçtan sürüklenerek de taşınır.

export type KartIslemiYap = (islem: KartIslemi) => Promise<string | undefined>

export interface YeniSatir {
  kimlik: string | null // ekranda açık olan, henüz kaydı gelmemiş satır
  ac: () => void
  kapat: () => void
}

// Kaydın kimliğini ekran verir: kayıttan sonra da aynı satırda düzenlemeye devam edilir.
const rastgeleKimlik = (): string => [...crypto.getRandomValues(new Uint8Array(4))].map((b) => b.toString(16).padStart(2, '0')).join('')

export function useYeniSatir(): YeniSatir {
  const [kimlik, setKimlik] = useState<string | null>(null)
  return { kimlik, ac: () => setKimlik(rastgeleKimlik()), kapat: () => setKimlik(null) }
}

// F3-30: Düzenleme kutusu olmayan hücrenin (onay kutusu, dosya) değerini verir. bagla (F3-31): değer yerine, hücreye bağlanan işlem.
export type HucreyiDegistir = (satir: string, sutun: string, deger: unknown, bagla?: (bag: DokumanBagYeri) => KartIslemi) => void

export interface KartTablosuOzellikleri<S extends { kimlik: string }> {
  ad: string
  yer: TabloYeri
  sutunlar: readonly TabloSutunu<S>[] | ((degis?: HucreyiDegistir) => readonly TabloSutunu<S>[]) // salt okunur tabloda degis verilmez
  satirlar: readonly S[]
  bosSatir: (kimlik: string) => S // yeni satırın ekrandaki boş hali
  yeni: YeniSatir
  yap: KartIslemiYap
  duzenlemeAcik: boolean
  enAzGenislik: number
  silMetni: (satir: S) => ReactNode // silme onayının yazısı
  // Hücrenin değeri satirDeger yerine başka bir işlemse (ör. bağ kurma); undefined: olağan işlem.
  ozelIslem?: (satir: string, sutun: string, deger: unknown) => (() => void | Promise<string | undefined>) | undefined
  ilkHucredenSonra?: string // F2-56: yeni satırın ilk hücresi doldurulunca düzenlemeye açılacak sütun
  bosYazi: string // satır yokken
  // F3-30: Seçili hücrelerin kopyalanması ve yapıştırılması. satirlar: ekrandaki satırlar (boş satır dahil). yapistir: yazılacak hücreler.
  pano?: {
    kopyala: (secim: PanoSecimi, satirlar: readonly S[]) => string
    yapistir: (metin: string, secim: PanoSecimi, satirlar: readonly S[]) => Extract<KartIslemi, { tur: 'satirYapistir' }>['hucreler']
  }
  // Tablonun hücresinden açılan pencere: tablonun içinde durduğu için açıkken boş satır yerinde kalır. satirlar: ekrandaki satırlar.
  children?: (degis: HucreyiDegistir | undefined, satirlar: readonly S[]) => ReactNode
  pencereAcik?: boolean // F3-43: o pencere açık; ekran salt okunur olsa da boş satır pencere kapanana kadar kalır
}

export function KartTablosu<S extends { kimlik: string }>(o: KartTablosuOzellikleri<S>) {
  const { satirlar, yeni, yap, yer, duzenlemeAcik } = o
  const [silinecek, setSilinecek] = useState<string | null>(null)
  const gosterilecek = useContext(GosterilecekSatir) // F2-41c
  const kutu = useRef<HTMLDivElement>(null)
  const yazildi = useRef<string | null>(null) // ilk değeri gönderilmiş yeni satır
  const kaydiGeldi = yeni.kimlik !== null && satirlar.some((s) => s.kimlik === yeni.kimlik)
  const bosKalir = duzenlemeAcik || o.pencereAcik === true
  const bosKimlik = bosKalir && !kaydiGeldi ? yeni.kimlik : null
  const gorunen = bosKimlik === null ? satirlar : [...satirlar, o.bosSatir(bosKimlik)]
  useEffect(() => {
    if (kaydiGeldi || !bosKalir) yeni.kapat()
  }, [kaydiGeldi, bosKalir])

  // F2-56: Yeni satırın kaydı gelince (malzeme kutusu kategoriye göre değişir) sıradaki hücre açılır. Tablo, düzenlenecek
  // satırın düzenlenebilen ilk hücresini açar; bu yüzden o an yalnızca açılacak sütun düzenlenir verilir.
  const [bekleyen, setBekleyen] = useState<string | null>(null) // ilk hücresi dolan, kaydı beklenen satır
  const [acilan, setAcilan] = useState<string | null>(null)
  const bekleyenGeldi = bekleyen !== null && satirlar.some((s) => s.kimlik === bekleyen)
  useEffect(() => {
    if (!bekleyenGeldi) return
    setAcilan(bekleyen)
    setBekleyen(null)
  }, [bekleyenGeldi])
  useEffect(() => setAcilan(null), [acilan])

  const bosuBirak = (): void => {
    if (bosKimlik !== null && yazildi.current !== bosKimlik) yeni.kapat()
  }
  const duzenlendi: HucreyiDegistir = (satir, sutun, ham, bagla) => {
    const deger = ham === '' ? null : ham
    const ilk = satir === bosKimlik && yazildi.current !== satir
    if (ilk && deger === null && bagla === undefined) return
    const olagan = (tur: 'satirEkle' | 'satirDeger'): KartIslemi => (bagla !== undefined && yer.tur === 'bilgi' ? bagla({ tur, yer, satir, sutun }) : { tur, yer, satir, sutun, deger })
    const ozel = o.ozelIslem?.(satir, sutun, deger)
    if (!ilk) {
      if (ozel !== undefined) return void ozel()
      void yap(olagan('satirDeger'))
      return
    }
    yazildi.current = satir
    if (o.ilkHucredenSonra !== undefined && sutun === tumSutunlar[0].kimlik && !yaziAliniyor()) setBekleyen(satir) // F3-42: ekran salt okunur olurken sıradaki hücre açılmaz
    ilkDegerYaziliyor(ozel === undefined ? yap(olagan('satirEkle')) : Promise.resolve(ozel()))
  }
  const ilkDegerYaziliyor = (yazma: Promise<string | undefined | void>): void =>
    void yazma.then((k) => {
      if (k !== undefined) return
      yeni.kapat() // yazılamadı: uyarı kartta görünür
      setBekleyen(null)
    })
  const tumSutunlar = typeof o.sutunlar === 'function' ? o.sutunlar(duzenlemeAcik ? duzenlendi : undefined) : o.sutunlar
  const sutunlar = acilan === null ? tumSutunlar : tumSutunlar.map((s) => (s.kimlik === o.ilkHucredenSonra ? s : { ...s, duzenle: undefined }))
  const yapistir = (metin: string, secim: PanoSecimi): void => {
    const tumu = o.pano!.yapistir(metin, secim, gorunen)
    const bosMu = bosKimlik !== null && yazildi.current !== bosKimlik
    const bosaYaziliyor = bosMu && tumu.some((h) => h.satir === bosKimlik && h.deger !== null && h.deger !== false)
    const hucreler = bosMu && !bosaYaziliyor ? tumu.filter((h) => h.satir !== bosKimlik) : tumu
    if (hucreler.length === 0) return
    const yazma = yap({ tur: 'satirYapistir', yer, hucreler, ...(bosaYaziliyor ? { yeni: bosKimlik } : {}) })
    if (!bosaYaziliyor) return
    yazildi.current = bosKimlik
    ilkDegerYaziliyor(yazma)
  }
  useHucrePanosu(kutu, o.pano && ((secim) => o.pano!.kopyala(secim, gorunen)), duzenlemeAcik ? yapistir : undefined)
  const menude = (satir: string, islem: SatirIslemi): void => {
    if (islem === 'sil') setSilinecek(satir)
    else if (islem === 'cogalt') void yap({ tur: 'satirCogalt', yer, satir })
    else void yap({ tur: 'satirTasi', yer, satir, yon: islem === 'yukariTasi' ? 'yukari' : 'asagi' })
  }
  const silinen = satirlar.find((s) => s.kimlik === silinecek)

  return (
    <div
      ref={kutu}
      // Odak tablonun dışına çıkınca boş satır kalkar. Düzenleme kutusu kapanırken odak bir an boşta kalır; bu yüzden
      // yeni yerine geçmesi beklenir.
      onBlur={() => void setTimeout(() => kutu.current?.contains(document.activeElement) === false && bosuBirak(), 0)}
    >
      <Tablo
        sik
        ad={o.ad}
        enAzGenislik={o.enAzGenislik}
        sutunlar={sutunlar}
        satirlar={gorunen}
        satirKimligi={(s) => s.kimlik}
        onDuzenle={duzenlemeAcik ? duzenlendi : undefined}
        duzenlenecekSatir={bosKimlik ?? acilan ?? undefined}
        gosterilecekSatir={gosterilecek}
        onHucreSec={(secim) => void (bosKimlik !== null && !secim.satirlar.includes(bosKimlik) && bosuBirak())}
        // Kaydı henüz gelmemiş boş satır taşınmaz; onun altına bırakılan satır sona gider.
        onTasi={duzenlemeAcik ? (satir, yeniSira) => void (satir !== bosKimlik && yap({ tur: 'satirTasi', yer, satir, yon: Math.min(yeniSira, satirlar.length - 1) })) : undefined}
        satirMenusu={
          duzenlemeAcik
            ? {
                islemler: SATIR_ISLEMLERI,
                onSec: menude,
                kapali: (s) => (s === bosKimlik ? SATIR_ISLEMLERI : bosKimlik !== null && s === satirlar.at(-1)?.kimlik ? ['asagiTasi'] : [])
              }
            : undefined
        }
      />
      {gorunen.length === 0 && <p style={{ margin: 0, padding: '12px 20px', fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>{o.bosYazi}</p>}
      {silinen !== undefined && (
        <OnayPenceresi
          baslik="Satır silinsin mi?"
          onayAdi="Sil"
          onayKapali={!duzenlemeAcik}
          onOnay={() => {
            setSilinecek(null)
            void yap({ tur: 'satirSil', yer, satir: silinen.kimlik })
          }}
          onVazgec={() => setSilinecek(null)}
        >
          {o.silMetni(silinen)}
        </OnayPenceresi>
      )}
      {o.children?.(duzenlemeAcik ? duzenlendi : undefined, gorunen)}
    </div>
  )
}
