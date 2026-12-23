import type { CakismaPenceresiOzellikleri } from '@arge/arayuz'
import type { CakismaSorusu, TabloAlani } from '../../kopru'
import { alanYazisi, DUZENLENEN_SUTUNLAR, duzenlenenMi } from './tabloAlanlari'

// F2-25: Çakışma sorusunun pencereye verilen yazıları (TASARIM.md "Çakışma sorusunun etiketleri").
// - Alanın değerlerinden birini bu bilgisayar yazdıysa o değer solda "Sizin değeriniz", öteki "Diğer değer" olur
//   (pencerenin kendi etiketleri; alan başına, KARARLAR.md 22.12.2026 12:16). Bilinmiyorsa etiketler tarafsızdır
//   ("Değer 1 / Değer 2") ve her değerin altında kayıt zamanı yazar; esasın değeri soldadır. "Önce / sonra" yok.
// - Birden fazla alan varsa sıra bilgisi ("Alan 2 / 3") verilir.
// - F2-25a: Alanın adı ve değerlerin yazısı ana süreçten gelir (gorunenAd.ts). Projeler tablosunda sorulan soru, tablonun
//   sütun adıyla ve projenin adıyla yazılır (F2-29).
export const TARAFSIZ_ETIKETLER = ['Değer 1', 'Değer 2'] as const

// Alanın soldaki değeri ("sizin") hangi tarafın değeri.
export const soldakiTaraf = (s: CakismaSorusu, alanNo: number): 'esas' | 'dal' => (s.alanlar[alanNo].sizinTaraf === 'dal' ? 'dal' : 'esas')

// F2-29: Projeler tablosunda düzenlenen alanın yolu (genel bölümü) → alan; değilse null.
function tabloAlani(s: CakismaSorusu, alanNo: number): TabloAlani | null {
  const ad = /^bilgiBolumleri\.(?:genel|sorumlular)\.alanlar\.(\w+)\.deger$/.exec(s.alanlar[alanNo].alan)?.[1]
  return s.bolum === 'genel' && ad !== undefined && duzenlenenMi(ad) ? ad : null
}

export function pencereYazilari(s: CakismaSorusu, alanNo: number, projeAdi?: string): Omit<CakismaPenceresiOzellikleri, 'onSec' | 'onKapat'> {
  const a = s.alanlar[alanNo]
  const sol = soldakiTaraf(s, alanNo)
  const tablo = tabloAlani(s, alanNo)
  const deger = (taraf: 'esas' | 'dal'): string => {
    if (tablo === null) return a.gorunen[taraf]
    return alanYazisi(tablo, (taraf === 'esas' ? a.esasDeger : a.dalDeger) ?? null)
  }
  return {
    alan: projeAdi === undefined ? a.gorunen.ad : `${projeAdi} · ${tablo === null ? a.gorunen.ad : DUZENLENEN_SUTUNLAR[tablo]}`,
    sizinDegeriniz: deger(sol),
    digerDeger: deger(sol === 'esas' ? 'dal' : 'esas'),
    ...(a.sizinTaraf === null ? { etiketler: TARAFSIZ_ETIKETLER, kayitZamanlari: [s.zamanlar.esas, s.zamanlar.dal] as const } : {}),
    ...(s.alanlar.length > 1 ? { sira: { no: alanNo + 1, toplam: s.alanlar.length } } : {})
  }
}
