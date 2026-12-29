import { bilgiBolumleriniOku, etkinMaddeSekmesi, siraliGorevler, tedarikSekmesi } from '../../../veri/src/index.js'
import type { HucreKaydi } from './program.js'
import { bolumAdi } from './kart.js'

// F5-43: Hücrenin önizlemede ve uyarılarda yazan yeri: bölüm, satırın adı, sütun ("Görevler" › "Görev 5 · Hammadde
// analizleri" › "Süre").

export interface HucreYeri { bolum: string; satir: string; sutun?: string }
export const yerYazisi = (y: HucreYeri, bolumle = false): string => [...(bolumle || y.satir === '' ? [y.bolum] : []), ...(y.satir === '' ? [] : [y.satir]), ...(y.sutun === undefined ? [] : [y.sutun])].join(' · ')
export const sutunAdi = (baslik: string): string => baslik.replace(/ \(gün\)$/, '')

const lotAdi = (uretici: string, lot: string | null): string => [uretici || 'Üretici belirtilmemiş', ...(lot === null ? [] : [`Lot ${lot}`])].join(' · ')

// veriler: projenin bölümleri (gizli sayfadaki alan yapısı ya da programdaki proje).
export function yerler(veriler: Record<string, unknown>): (k: Pick<HucreKaydi, 'satir' | 'yol' | 'baslik'>) => HucreYeri {
  const satirlar = new Map<string, HucreYeri>()
  for (const [k, g] of siraliGorevler(veriler['gorevler'])) satirlar.set(`gorev:${k}`, { bolum: 'Görevler', satir: `Görev ${g.no} · ${g.ad}` })
  for (const s of tedarikSekmesi(veriler).satirlar) satirlar.set(`ted:${s.kimlik}`, { bolum: 'Tedarik', satir: s.malzeme || 'Adı yazılmamış sipariş' })
  const { etkinMaddeler } = etkinMaddeSekmesi(veriler)
  const birden = etkinMaddeler.length > 1
  for (const em of etkinMaddeler) for (const m of em.menseiler) {
    satirlar.set(`mensei:${em.kimlik}/${m.kimlik}`, { bolum: 'Etkin madde', satir: birden ? `${em.ad} · ${lotAdi(m.uretici, null)}` : lotAdi(m.uretici, null) })
    for (const s of m.satirlar) satirlar.set(`lot:${em.kimlik}/${m.kimlik}/${s.kimlik}`, { bolum: 'Etkin madde', satir: `${em.ad || 'Etkin madde'} · ${lotAdi(m.uretici, s.lot)}` })
  }
  const bolumler = bilgiBolumleriniOku(veriler)
  for (const b of bolumler) for (const t of b.tablolar) t.satirlar.forEach((s, i) => {
    const ad = t.sutunlar.map((x) => s[x.kimlik]).find((v): v is string => typeof v === 'string' && v.trim() !== '') ?? `${i + 1}. satır`
    satirlar.set(`bilgi:${b.kimlik}/${t.kimlik}/${s.kimlik}`, { bolum: bolumAdi(b), satir: b.tablolar.length > 1 || b.alanlar.length > 0 ? `${t.ad} · ${ad}` : ad })
  })
  return ({ satir, yol, baslik }) => {
    const s = satirlar.get(satir.replace(/#\d+$/, ''))
    if (s !== undefined) return { ...s, sutun: sutunAdi(baslik) }
    const [, , kimlik] = yol.split('/')
    if (yol.startsWith('etkin_madde/')) { const em = etkinMaddeler.find((x) => x.kimlik === kimlik); return { bolum: 'Etkin madde', satir: birden && em ? `${em.ad} · ${baslik}` : baslik } }
    const b = bolumler.find((x) => x.kimlik === kimlik)
    return { bolum: b === undefined ? 'Proje Kartı' : bolumAdi(b), satir: baslik }
  }
}
// Tablonun bölümü ("patent/patentler" → "Patent").
export function tabloBolumu(veriler: Record<string, unknown>, tablo: string): string {
  const b = bilgiBolumleriniOku(veriler).find((x) => x.kimlik === tablo.split('/')[0])
  return b === undefined ? 'Proje Kartı' : bolumAdi(b)
}
