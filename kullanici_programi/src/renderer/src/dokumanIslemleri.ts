import { useEffect, useState } from 'react'
import type { DokumanHazirlamaSonucu, KartDokumani } from '../../kopru'

// F2-42a: Dokümanların ekrandaki ortak işleri ve uyarı yazıları (Dokümanlar sekmesi, "Doküman ekle" penceresi, görev
// ayrıntısı). Dosya işlemleri ana süreçtedir.
export const PROJE_GENELI = 'Proje geneli'
export const TUR_EKLENEMEZ = 'Bu dosya türü eklenemez.'
// F3-31a (TASARIM.md "Dokümanlar ve Geçmiş sekmeleri" 9)
export const BUYUK_DOSYA_NOTU = "Bu dosya 50 MB'den büyük. Tıklayınca tarayıcıyla indirilir; indirilen dosyada yaptığınız değişiklik projeye yansımaz."
const BUYUK_DOSYA_ACILAMADI = "Dosya açılamadı. 50 MB'den büyük dosyalar bu klasörden doğrudan açılamıyor."

export function hazirlamaUyarisi(s: Exclude<DokumanHazirlamaSonucu, { durum: 'hazır' | 'vazgeçildi' }>): string {
  switch (s.durum) {
    case 'eklenemez':
      return s.neden === 'CALISTIRILABILIR'
        ? TUR_EKLENEMEZ
        : s.neden === 'YEREL_DOSYA'
          ? 'Bağlantı yalnızca ortak ağdaki dosyalara kurulur; seçilen dosya bilgisayarınızda.'
          : s.neden === 'ADRES_BULUNAMADI'
            ? 'Dosyanın ağ adresi bulunamadı; bağlantı kurulmadı.'
            : 'Bu dosya eklenemez.'
    case 'kopyalanamadı':
      return 'Dosya kopyalanamadı; doküman listeye eklenmedi.'
    case 'bakım modu':
      return 'Bakım modu açık; doküman eklenemedi.'
    case 'ağ yok':
      return 'Ağ klasörüne ulaşılamıyor; doküman eklenemedi.'
  }
}

const ACMA_UYARILARI = {
  açılamadı: 'açılamadı.',
  açılamaz: 'açılamaz; bu dosya türü programdan açılmaz.',
  bulunamadı: 'açılamadı; dosya bulunamadı.',
  'ağ yok': 'açılamadı; ağ klasörüne ulaşılamıyor.'
} as const

// Dokümanı varsayılan programıyla açar; açılamazsa uyarı metni döner.
export function useDokumanAc(proje: string): { ac: (d: KartDokumani) => void; uyari: string | null } {
  const [uyari, setUyari] = useState<string | null>(null)
  const ac = (d: KartDokumani): void => {
    setUyari(null)
    void window.arge.dokumanAc(proje, { saklama: d.saklama, yol: d.yol }).then(({ durum }) => {
      if (durum === 'büyük dosya') setUyari(BUYUK_DOSYA_ACILAMADI)
      else if (durum !== 'açıldı') setUyari(`"${d.ad}" ${ACMA_UYARILARI[durum]}`)
    })
  }
  return { ac, uyari }
}

const dosyaAnahtari = (d: KartDokumani): string => `${d.kimlik}|${d.yol}` // bağlantı değişince eski sonuç düşer

// Sekme açılınca dosyaların yerinde olup olmadığı arkada bir kez kontrol edilir. Ağa ulaşılamıyorsa hiçbiri işaretlenmez.
export function useBulunamayanlar(proje: string, dokumanlar: readonly KartDokumani[]): (d: KartDokumani) => boolean {
  const [bulunamayan, setBulunamayan] = useState<readonly string[]>([])
  useEffect(() => {
    let acik = true
    if (dokumanlar.length > 0) {
      void window.arge.dokumanDurumlari(proje, dokumanlar.map(({ kimlik, saklama, yol }) => ({ kimlik, saklama, yol }))).then((s) => {
        if (acik) setBulunamayan(dokumanlar.filter((d) => s[d.kimlik] === 'bulunamadı').map(dosyaAnahtari))
      })
    }
    return () => {
      acik = false
    }
  }, [])
  return (d) => bulunamayan.includes(dosyaAnahtari(d))
}
