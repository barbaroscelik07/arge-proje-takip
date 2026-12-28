import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { DosyaAlani, DosyaBaglantiPenceresi, type BagliDosya, type DosyaSaklama, type DosyaSecimSonucu } from '@arge/arayuz'
import type { DokumanBagYeri, DokumanHazirlamaSonucu, DosyaBagi, KartDokumani, KartIslemi, SecilenDosya } from '../../kopru'
import { BUYUK_DOSYA_NOTU, hazirlamaUyarisi, TUR_EKLENEMEZ, useBulunamayanlar, useDokumanAc } from './dokumanIslemleri'

// F3-31: Bilgiler sekmesindeki dosya / bağlantı alanı ve sütunu (TASARIM.md "Kullanıcının kendi tablosu, sütunu ve dosya / bağlantı
// alanı" 11–15, 19). Alan, Dokümanlar listesindeki tek kayda ya da internet adresine bağlıdır.
export interface DosyaOrtami {
  proje: string
  dokumanlar: readonly KartDokumani[]
  bulunamadi: (d: KartDokumani) => boolean
  ac: (deger: unknown) => void
}
export const DosyaOrtamiBaglami = createContext<DosyaOrtami>({ proje: '', dokumanlar: [], bulunamadi: () => false, ac: () => undefined })

const bagi = (deger: unknown): DosyaBagi | null => (typeof deger === 'object' && deger !== null && ('dokuman' in deger || 'adres' in deger) ? (deger as DosyaBagi) : null)

// Bağın yazısı: doküman ya da görünen ad; adsız adreste adresin kendisi.
export function bagYazisi(deger: unknown, dokumanlar: readonly KartDokumani[]): string {
  const b = bagi(deger)
  return b === null ? '' : 'adres' in b ? b.ad || b.adres : (dokumanlar.find((d) => d.kimlik === b.dokuman)?.ad ?? '')
}

export function useDosyaOrtami(proje: string, dokumanlar: readonly KartDokumani[]): { ortam: DosyaOrtami; uyari: string | null } {
  const { ac, uyari } = useDokumanAc(proje)
  const [adresUyarisi, setAdresUyarisi] = useState<string | null>(null)
  const bulunamadi = useBulunamayanlar(proje, dokumanlar.filter((d) => d.yerler.length > 0))
  const degeriAc = (deger: unknown): void => {
    const b = bagi(deger)
    setAdresUyarisi(null)
    if (b === null) return
    if ('dokuman' in b) {
      const d = dokumanlar.find((x) => x.kimlik === b.dokuman)
      if (d !== undefined) ac(d)
    } else void window.arge.adresAc(b.adres).then((acildi) => acildi || setAdresUyarisi(`"${b.ad || b.adres}" açılamadı.`))
  }
  return { ortam: { proje, dokumanlar, bulunamadi, ac: degeriAc }, uyari: adresUyarisi ?? uyari }
}

export function bagliDosyasi(deger: unknown, { dokumanlar, bulunamadi }: DosyaOrtami): BagliDosya | null {
  const b = bagi(deger)
  if (b === null) return null
  if ('adres' in b) return { tur: 'internet', ...b }
  const d = dokumanlar.find((x) => x.kimlik === b.dokuman)
  return d === undefined ? { tur: 'kaldirilmis' } : { tur: 'dosya', ad: d.ad, bulunamadi: bulunamadi(d) }
}

// Tablo hücresi.
export function DosyaHucresi({ ad, deger, onSec, onKaldir }: { ad: string; deger: unknown; onSec?: () => void; onKaldir?: () => void }) {
  const ortam = useContext(DosyaOrtamiBaglami)
  return <DosyaAlani ad={ad} deger={bagliDosyasi(deger, ortam)} onAc={() => ortam.ac(deger)} onSec={onSec} onKaldir={onKaldir} />
}

export interface DosyaPenceresiOzellikleri {
  baslik: string
  deger: unknown // alandaki bağ
  kapali: boolean
  // Seçilen kayıt ya da adres.
  onBagla: (deger: DosyaBagi) => void
  // Yeni dosya hazırlandı: doküman kaydı ve bağ tek işlemdir (bir Ctrl+Z ikisini geri alır).
  onEkle: (islem: (bag: DokumanBagYeri) => KartIslemi) => void
  onKapat: () => void
}

// Dosya önce hazırlanır (kopyalanır ya da ağ adresi bulunur); "Doküman ekle" penceresindeki gibi. Pencere "Vazgeç" ile ya da
// bağlanacağı yer silindiği için kapanırsa kopyalama durur ve doküman listeye girmez.
export function DosyaPenceresi({ baslik, deger, kapali, onBagla, onEkle, onKapat }: DosyaPenceresiOzellikleri) {
  const { proje, dokumanlar } = useContext(DosyaOrtamiBaglami)
  const [ilk] = useState(() => bagi(deger)) // pencere açıkken alan başka bilgisayarda değişse de seçim değişmez
  const [dosya, setDosya] = useState<SecilenDosya | null>(null)
  const [hazirlaniyor, setHazirlaniyor] = useState(false)
  const [uyari, setUyari] = useState<string | null>(null)
  const suren = useRef(false)
  const kapandi = useRef(false)
  const son = useRef({ kapali, onEkle })
  son.current = { kapali, onEkle }
  const hazir = useRef<{ dosya: SecilenDosya; saklama: DosyaSaklama; sonuc: Extract<DokumanHazirlamaSonucu, { durum: 'hazır' }> } | null>(null) // F3-43: hazırlandı, ama ekran salt okunur oldu
  useEffect(() => {
    kapandi.current = false
    return () => {
      kapandi.current = true
      if (suren.current) void window.arge.dokumanVazgec()
    }
  }, [])

  const dosyaSec = async (): Promise<void> => {
    const s = await window.arge.dosyaSec()
    if (s === null) return
    setDosya(s)
    setUyari(s.eklenemez ? TUR_EKLENEMEZ : null)
  }
  const onayla = async (secim: DosyaSecimSonucu): Promise<void> => {
    if (secim.tur !== 'yeni') {
      onBagla(secim.tur === 'dokuman' ? { dokuman: secim.kimlik } : { adres: secim.adres, ad: secim.ad })
      return onKapat()
    }
    setUyari(null)
    setHazirlaniyor(true)
    suren.current = true
    const onceki = hazir.current?.dosya === dosya && hazir.current?.saklama === secim.saklama ? hazir.current?.sonuc : undefined
    const s = onceki ?? (await window.arge.dokumanHazirla({ kimlik: proje, kaynak: dosya!.yol, saklama: secim.saklama }).catch(() => ({ durum: 'kopyalanamadı', hata: 'BEKLENMEYEN' }) as const))
    suren.current = false
    if (kapandi.current) return
    if (s.durum === 'hazır') {
      if (son.current.kapali) {
        hazir.current = { dosya: dosya!, saklama: secim.saklama, sonuc: s }
        return setHazirlaniyor(false)
      }
      son.current.onEkle((bag) => ({ tur: 'dokumanEkle', dokuman: { ...s.dosya, gorev: null, aciklama: null }, bag }))
      return onKapat()
    }
    setHazirlaniyor(false)
    if (s.durum !== 'vazgeçildi') setUyari(hazirlamaUyarisi(s))
  }
  const mevcut = ilk === null ? undefined : 'adres' in ilk ? ({ tur: 'internet', ...ilk } as const) : dokumanlar.some((d) => d.kimlik === ilk.dokuman) ? ({ tur: 'dokuman', kimlik: ilk.dokuman } as const) : undefined
  return (
    <DosyaBaglantiPenceresi
      baslik={baslik}
      mevcut={mevcut}
      degistir={ilk !== null}
      dosya={dosya}
      onDosyaSec={() => void dosyaSec()}
      dokumanlar={dokumanlar}
      hazirlaniyor={hazirlaniyor}
      // F3-31a: Seçilen saklamayı yalnızca ortak pencere bilir; not, iki saklamadan birinde gerekiyorsa görünür.
      uyari={uyari ?? (dosya?.buyuk?.kopya || dosya?.buyuk?.bağlantı ? BUYUK_DOSYA_NOTU : null)}
      kapali={kapali}
      onOnay={(s) => void onayla(s)}
      onVazgec={onKapat}
    />
  )
}
