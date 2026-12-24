import type { HamDeger } from './sayfa.js'
import type { AktarimNotu } from './model.js'
import { hucreYazisi, type OkumaIzi } from './iz.js'
import { metinOku } from './yardimci.js'

// F3-12: Modele yazılmamış dolu hücreler not olur (TASARIM "Hiçbir bilgi sessizce kaybolmaz").

const sutunAdi = (basliklar: HamDeger[], i: number) => metinOku(basliklar[i] ?? null)?.replace(/\s+/g, ' ') ?? `${i + 1}. sütun`

// Tablo satırları: her hücre için "<bölüm> · <sütun>" başlıklı bir not; metin satırın adıyla başlar.
export function tabloKalanlari(satirlar: HamDeger[][], basliklar: HamDeger[], bolum: string, kaynak: string, iz: OkumaIzi): AktarimNotu[] {
  return satirlar.flatMap((satir) => {
    const adi = satir.findIndex((v) => typeof v === 'string' && metinOku(v) !== null)
    return iz.kalanlar(satir).map((i) => ({
      baslik: `${bolum} · ${sutunAdi(basliklar, i)}`,
      metin: adi >= 0 && adi !== i ? `${hucreYazisi(satir[adi]!)}: ${hucreYazisi(satir[i]!)}` : hucreYazisi(satir[i]!),
      kaynak
    }))
  })
}

// Etiket–değer satırları ve serbest satırlar: satırın kalan hücreleri tek nottur. Başlık, satırdaki ilk kalan yazı ya da
// (değeri okunamayan bilinen etikette) solundaki etikettir.
export function satirKalanlari(satirlar: HamDeger[][], bolum: string, kaynak: string, iz: OkumaIzi): AktarimNotu[] {
  return satirlar.flatMap((satir) => {
    const kalan = iz.kalanlar(satir)
    if (kalan.length === 0) return []
    const etiket = satir.slice(0, kalan[0]).reverse().find((v) => typeof v === 'string' && metinOku(v) !== null)
    const yazilar = kalan.map((i) => hucreYazisi(satir[i]!))
    const baslik = etiket !== undefined ? hucreYazisi(etiket) : yazilar.length > 1 ? yazilar.shift()! : null
    return [{ baslik: baslik === null ? bolum : `${bolum} · ${baslik}`, metin: yazilar.join(' · '), kaynak }]
  })
}
