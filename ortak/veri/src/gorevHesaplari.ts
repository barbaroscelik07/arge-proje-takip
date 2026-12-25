import { gorevDurumu } from './ilerleme'
import type { ProjeGorevi, ProjeGorevleriVerisi } from './yeniProje'

// F2-17: Görev tarih hesapları (TASARIM.md "Hesaplar").
// - Planlanan bitiş = planlanan başlangıç + süre − 1 gün.
// - Gerçekleşen süre = gerçekleşen bitiş − gerçekleşen başlangıç + 1 gün (planlanan süreyle aynı sayım).
// - Sapma (gün; F3-20d) = gerçekleşen süre − planlanan süre (Timeline dosyasındaki formül; bitiş tarihleri farkı değildir).
//   Tamamlanmamış ya da tarihi eksik görevde yoktur ("—").
// - İsteğe bağlı öncül görev: planlanan başlangıç, öncülün planlanan bitişinden bir gün sonradır. Öncülün bitişi de
//   kendi öncülünden hesaplanabilir (zincir). Elle girilen tarih bu hesabın önüne geçer: elle girilen planlanan başlangıç
//   öncülden gelenin, elle girilen planlanan bitiş süreden hesaplananın yerine kullanılır.
// - Planlanan süre (F3-20c): iki tarih de biliniyorsa tarihlerden (bitiş − başlangıç + 1), yoksa yazılı süredir. Eski
//   kayıtta süre ile tarihler tutmuyorsa tarihler esastır. Başlangıç bitişi geçmişse süre yoktur ("—").
// Tarihler "YYYY-AA-GG" biçiminde metindir; gün hesabı takvim günüyle yapılır (saat ve saat dilimi yok). Hesaplanan
// değerler saklanmaz, her okumada görevlerin girilen değerlerinden üretilir.

// Görevin girilen değerleri (alanlar boş olabilir; şablondan gelen görevde yalnızca no, ad ve grup vardır).
export interface GorevGirdileri {
  planlanan_baslangic?: string | null // elle girilen
  sure?: number | null // gün
  planlanan_bitis?: string | null // elle girilen
  gerceklesen_baslangic?: string | null
  gerceklesen_bitis?: string | null
  oncul?: string | null // öncül görevin kimliği
}

export interface GorevTarihHesabi {
  planlananBaslangic: string | null
  planlananBitis: string | null
  planlananSure: number | null
  gerceklesenSure: number | null
  sapma: number | null
  oncuDongusu?: true // öncül zinciri kendine dönüyor: öncülden başlangıç hesaplanmadı
}

const TARIH = /^(\d{4})-(\d{2})-(\d{2})$/

// Takvim günü sayısı (1970-01-01'den beri); geçersiz tarihte null.
function gunSayisi(tarih: unknown): number | null {
  if (typeof tarih !== 'string') return null
  const m = TARIH.exec(tarih)
  if (m === null) return null
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  const d = new Date(t)
  if (d.getUTCFullYear() !== Number(m[1]) || d.getUTCMonth() !== Number(m[2]) - 1 || d.getUTCDate() !== Number(m[3])) return null
  return t / 86_400_000
}

const tarihMetni = (gun: number): string => new Date(gun * 86_400_000).toISOString().slice(0, 10)

export function gunEkle(tarih: string, gun: number): string | null {
  const g = gunSayisi(tarih)
  return g === null ? null : tarihMetni(g + gun)
}

// b − a (gün); tarihlerden biri geçersizse null.
export function gunFarki(a: string, b: string): number | null {
  const x = gunSayisi(a)
  const y = gunSayisi(b)
  return x === null || y === null ? null : y - x
}

export const gecerliSure = (s: unknown): s is number => typeof s === 'number' && Number.isInteger(s) && s > 0

// İki tarih arası, ikisi de dahil (gün); ikinci tarih önceyse ya da tarihlerden biri yoksa null.
export function gunSayimi(baslangic: string | null | undefined, bitis: string | null | undefined): number | null {
  const fark = typeof baslangic === 'string' && typeof bitis === 'string' ? gunFarki(baslangic, bitis) : null
  return fark === null || fark < 0 ? null : fark + 1
}

// Bütün görevlerin tarih hesapları (kimlik → hesap).
export function gorevTarihHesaplari(veri: Pick<ProjeGorevleriVerisi, 'gorevler'>): Record<string, GorevTarihHesabi> {
  const gorevler = (veri.gorevler ?? {}) as Record<string, ProjeGorevi & GorevGirdileri>
  const baslangiclar = new Map<string, { tarih: string | null; dongu: boolean }>()
  const bitisler = new Map<string, string | null>()
  const yolda = new Set<string>() // döngü denetimi

  function baslangic(k: string): { tarih: string | null; dongu: boolean } {
    const hazir = baslangiclar.get(k)
    if (hazir !== undefined) return hazir
    const g = gorevler[k]
    let sonuc: { tarih: string | null; dongu: boolean }
    if (gunSayisi(g?.planlanan_baslangic) !== null) sonuc = { tarih: g.planlanan_baslangic!, dongu: false }
    else if (typeof g?.oncul === 'string' && g.oncul in gorevler) {
      if (yolda.has(k)) return { tarih: null, dongu: true }
      yolda.add(k)
      const oncu = bitis(g.oncul)
      yolda.delete(k)
      sonuc = oncu.dongu ? { tarih: null, dongu: true } : { tarih: oncu.tarih === null ? null : gunEkle(oncu.tarih, 1), dongu: false }
    } else sonuc = { tarih: null, dongu: false }
    baslangiclar.set(k, sonuc)
    return sonuc
  }

  function bitis(k: string): { tarih: string | null; dongu: boolean } {
    const g = gorevler[k]
    if (gunSayisi(g?.planlanan_bitis) !== null) return { tarih: g.planlanan_bitis!, dongu: false }
    if (bitisler.has(k)) return { tarih: bitisler.get(k)!, dongu: false }
    const b = baslangic(k)
    if (b.dongu) return { tarih: null, dongu: true }
    const t = b.tarih !== null && gecerliSure(g?.sure) ? gunEkle(b.tarih, g.sure - 1) : null
    bitisler.set(k, t)
    return { tarih: t, dongu: false }
  }

  const sonuc: Record<string, GorevTarihHesabi> = {}
  for (const k of Object.keys(gorevler)) {
    const g = gorevler[k]
    const b = baslangic(k)
    const e = bitis(k)
    const gb = g?.gerceklesen_baslangic
    const ge = g?.gerceklesen_bitis
    const gerceklesenSure = gunSayimi(gb, ge)
    const planlananSure = b.tarih !== null && e.tarih !== null ? gunSayimi(b.tarih, e.tarih) : gecerliSure(g?.sure) ? g.sure : null
    const sapma = gorevDurumu(g) === 'Tamamlandı' && gerceklesenSure !== null && planlananSure !== null ? gerceklesenSure - planlananSure : null
    sonuc[k] = { planlananBaslangic: b.tarih, planlananBitis: e.tarih, planlananSure, gerceklesenSure, sapma }
    if (b.dongu || e.dongu) sonuc[k].oncuDongusu = true
  }
  return sonuc
}
