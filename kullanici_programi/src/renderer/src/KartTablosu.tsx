import { useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { OnayPenceresi, RENKLER, SATIR_ISLEMLERI, Tablo, YAZI_BOYUTU, type SatirIslemi, type TabloSutunu } from '@arge/arayuz'
import type { KartIslemi, TabloYeri } from '../../kopru'
import { GosterilecekSatir } from './gosterilecekYer'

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

export interface KartTablosuOzellikleri<S extends { kimlik: string }> {
  ad: string
  yer: TabloYeri
  sutunlar: readonly TabloSutunu<S>[]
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
}

export function KartTablosu<S extends { kimlik: string }>(o: KartTablosuOzellikleri<S>) {
  const { satirlar, yeni, yap, yer, duzenlemeAcik } = o
  const [silinecek, setSilinecek] = useState<string | null>(null)
  const gosterilecek = useContext(GosterilecekSatir) // F2-41c
  const kutu = useRef<HTMLDivElement>(null)
  const yazildi = useRef<string | null>(null) // ilk değeri gönderilmiş yeni satır
  const kaydiGeldi = yeni.kimlik !== null && satirlar.some((s) => s.kimlik === yeni.kimlik)
  const bosKimlik = duzenlemeAcik && !kaydiGeldi ? yeni.kimlik : null
  const gorunen = bosKimlik === null ? satirlar : [...satirlar, o.bosSatir(bosKimlik)]
  useEffect(() => {
    if (kaydiGeldi || !duzenlemeAcik) yeni.kapat()
  }, [kaydiGeldi, duzenlemeAcik])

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
  const sutunlar = acilan === null ? o.sutunlar : o.sutunlar.map((s) => (s.kimlik === o.ilkHucredenSonra ? s : { ...s, duzenle: undefined }))

  const bosuBirak = (): void => {
    if (bosKimlik !== null && yazildi.current !== bosKimlik) yeni.kapat()
  }
  const duzenlendi = (satir: string, sutun: string, ham: unknown): void => {
    const deger = ham === '' ? null : ham
    const ilk = satir === bosKimlik && yazildi.current !== satir
    if (ilk && deger === null) return
    const ozel = o.ozelIslem?.(satir, sutun, deger)
    if (!ilk) {
      if (ozel !== undefined) return void ozel()
      void yap({ tur: 'satirDeger', yer, satir, sutun, deger })
      return
    }
    yazildi.current = satir
    if (o.ilkHucredenSonra !== undefined && sutun === o.sutunlar[0].kimlik) setBekleyen(satir)
    const yazma = ozel === undefined ? yap({ tur: 'satirEkle', yer, satir, sutun, deger }) : Promise.resolve(ozel())
    void yazma.then((k) => {
      if (k !== undefined) return
      yeni.kapat() // yazılamadı: uyarı kartta görünür
      setBekleyen(null)
    })
  }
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
    </div>
  )
}
