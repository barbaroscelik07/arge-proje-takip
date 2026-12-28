import { internetAdresiMi, sayiOku, sayiYaz, tarihOku, tarihYaz } from '@arge/arayuz'
import type { KartDokumani, KartTabloSatiri, KartTablosuGorunumu } from '../../kopru'
import { bagYazisi } from './dosyaBagi'
import { metin } from './projelerListesi'
import type { PanoSecimi } from './useHucrePanosu'
import type { YazilmayanHucre } from './YazilmayanHucreler'

// F3-30: Bilgiler sekmesindeki tablolarda kopyala/yapıştır (TASARIM.md "Kullanıcının kendi tablosu, sütunu ve dosya / bağlantı alanı"
// 4 ve 20). Pano biçimi tabloPanosu.ts'tedir.
export type BilgiSutunu = KartTablosuGorunumu['sutunlar'][number]

// Hücrenin yazısı; boş hücre boş metindir. dokumanlar: bağlı dosyanın adı için.
export function hucreYazisi(s: BilgiSutunu, deger: unknown, dokumanlar: readonly KartDokumani[] = []): string {
  switch (s.tur) {
    case 'tarih':
      return tarihYaz(metin(deger) || null)
    case 'sayi':
      return sayiYaz(typeof deger === 'number' ? deger : null)
    case 'sayi_birim': {
      const d = deger as { sayi: number; birim: string } | null | undefined
      return d == null ? '' : `${sayiYaz(d.sayi)} ${d.birim}`
    }
    case 'coklu_secim':
      return Array.isArray(deger) ? deger.join(', ') : ''
    case 'onay_kutusu':
      return deger === true ? 'Evet' : 'Hayır'
    case 'dosya':
      return bagYazisi(deger, dokumanlar)
    default:
      return metin(deger)
  }
}

// Kopyalanan yazı: internet adresinde görünen ad değil adresin kendisi, geri yapıştırılabilsin.
export const panoYazisi = (s: BilgiSutunu, deger: unknown, dokumanlar: readonly KartDokumani[]): string => (s.tur === 'dosya' && deger != null && 'adres' in (deger as object) ? (deger as { adres: string }).adres : hucreYazisi(s, deger, dokumanlar))

const kucuk = (m: string): string => m.trim().toLocaleLowerCase('tr-TR')

// Virgülle ayrılmış seçenekler; seçeneğin kendisinde de virgül olabilir. Listede olmayan varsa undefined.
function secilenler(yazi: string, secenekler: readonly string[]): string[] | undefined {
  const parcalar = yazi.split(',')
  const sonuc: string[] = []
  for (let i = 0; i < parcalar.length; ) {
    let j = parcalar.length
    let bulunan: string | undefined
    for (; j > i; j--) if ((bulunan = secenekler.find((s) => kucuk(s) === kucuk(parcalar.slice(i, j).join(',')))) !== undefined) break
    if (bulunan === undefined) return undefined
    if (!sonuc.includes(bulunan)) sonuc.push(bulunan)
    i = j
  }
  return sonuc
}

// Yapıştırılan yazının değeri (boş yazı: null); bu sütuna yazılamıyorsa undefined. Listedeki değerler listedeki yazılışlarıyla yazılır.
export function hucreOku(s: BilgiSutunu, yazi: string): unknown {
  const m = yazi.replace(/\s+/g, ' ').trim()
  if (m === '') return null
  const listeden = s.secenekler?.find((x) => kucuk(x) === kucuk(m))
  switch (s.tur) {
    case 'metin':
      return listeden ?? m // hazır sütunun listesi serbest de yazılabilir
    case 'uzun_metin':
      return yazi.trimEnd()
    case 'tarih': {
      const t = tarihOku(m)
      return 'hata' in t ? undefined : t.deger
    }
    case 'sayi': {
      const n = sayiOku(m)
      return 'hata' in n ? undefined : n.deger
    }
    case 'sayi_birim': {
      const birim = [...(s.birimler ?? [])].sort((a, b) => b.length - a.length).find((b) => kucuk(m).endsWith(kucuk(b)))
      const n = birim === undefined ? { hata: '' } : sayiOku(m.slice(0, m.length - birim.length).trim())
      return 'hata' in n || n.deger === null ? undefined : { sayi: n.deger, birim }
    }
    case 'liste':
      return listeden
    case 'coklu_secim':
      return secilenler(m, s.secenekler ?? [])
    case 'onay_kutusu':
      return kucuk(m) === 'evet' ? true : kucuk(m) === 'hayır' ? false : undefined
    case 'dosya':
      return internetAdresiMi(m) ? { adres: m, ad: '' } : undefined
    default:
      return undefined
  }
}

export interface BilgiYapistirmasi {
  hucreler: { satir: string; sutun: string; deger: unknown }[] // yalnızca değeri değişenler
  yazilmayan: YazilmayanHucre[]
}

// Seçimin sol üst hücresinden başlar; panoda tek değer varsa seçili bütün hücrelere yazılır (Projeler tablosundaki kurallar).
export function bilgiYapistir(pano: readonly (readonly string[])[], secim: PanoSecimi, t: Pick<KartTablosuGorunumu, 'ad' | 'sutunlar'>, satirlar: readonly KartTabloSatiri[], dokumanlar: readonly KartDokumani[]): BilgiYapistirmasi {
  const sonuc: BilgiYapistirmasi = { hucreler: [], yazilmayan: [] }
  const tekDeger = pano.length === 1 && pano[0].length === 1
  const satirNolari = tekDeger ? secim.satirlar : pano.map((_, i) => secim.satirlar[0] + i)
  satirNolari.forEach((r, i) => {
    const sutunNolari = tekDeger ? secim.sutunlar : pano[i].map((_, j) => secim.sutunlar[0] + j)
    sutunNolari.forEach((c, j) => {
      const yazi = tekDeger ? pano[0][0] : pano[i][j]
      const satir = satirlar[r] as KartTabloSatiri | undefined
      const sutun = t.sutunlar[c] as BilgiSutunu | undefined
      const yazilmaz = (sebep: string): void => void sonuc.yazilmayan.push({ proje: t.ad, sutun: sutun?.ad ?? '—', deger: yazi, sebep })
      if (satir === undefined || sutun === undefined) {
        if (yazi.trim() !== '') yazilmaz('tablonun dışında')
        return
      }
      const eski = satir[sutun.kimlik] ?? null
      if (yazi.trim() === panoYazisi(sutun, eski, dokumanlar)) return
      const deger = hucreOku(sutun, yazi)
      if (deger === null && (eski === null || eski === false)) return // zaten boş
      if (typeof deger === 'boolean' && deger === (eski === true)) return // "hayır" gibi başka yazılış
      if (deger === undefined) yazilmaz('uygun değer değil')
      else sonuc.hucreler.push({ satir: satir.kimlik, sutun: sutun.kimlik, deger })
    })
  })
  return sonuc
}
