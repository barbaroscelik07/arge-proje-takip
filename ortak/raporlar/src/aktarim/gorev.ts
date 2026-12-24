import type { HamDeger } from './sayfa.js'
import type { HamGorev } from './timeline.js'
import type { AktarimGorev, AktarimGorevDurumu, AktarimSorumlu, AktarimSorusu, AktarimUyarisi } from './model.js'
import { metinOku, tarihOku, sayiOku } from './yardimci.js'
import { isimdenRol, type KisiListesi } from '../../../veri/src/index.js'

// Sorumlu hücresi: birden fazla ad ayraçla (virgül, noktalı virgül, "/", " ve ") yazılabilir.
export function sorumlulariAyir(v: HamDeger, liste: KisiListesi): AktarimSorumlu[] {
  const metin = metinOku(v)
  if (metin === null) return []
  return metin
    .split(/\s*(?:,|;|\/|\bve\b)\s*/u)
    .map((a) => a.trim())
    .filter((a) => a !== '')
    .map((ad) => ({ ad, rol: isimdenRol(ad, liste) ?? 'Analist' }))
}

// Yüzde: Excel yüzde biçimi kesir (0–1) saklar. 0–1 arası sayı yüzdeye çevrilir; belirsizlik soru olarak işaretlenir.
export function yuzdeOku(v: HamDeger): number | null {
  const n = sayiOku(v)
  if (n === null) return null
  return Math.round(n * 10000) / 100
}

// Durum kuralları (TASARIM "Excel alanlarının yeri" ve BT-044):
//   %100 → Tamamlandı (bitiş yoksa açıklamaya "Tarih girilmedi")
//   %1–99 → Devam ediyor, yüzde açıklamaya
//   %0 ama gerçekleşen başlangıç var → Devam ediyor
//   diğer → Başlamadı
// Bitiş dolu ama %100 değilse: Devam ediyor + soru (Tamamlandı seçilebilir).
export function gorevDurumu(yuzde: number | null, gerceklesenBaslangic: string | null, gerceklesenBitis: string | null): AktarimGorevDurumu {
  if (yuzde !== null && yuzde >= 100) return 'Tamamlandı'
  if (yuzde !== null && yuzde > 0) return 'Devam ediyor'
  if (gerceklesenBaslangic !== null) return 'Devam ediyor'
  if (gerceklesenBitis !== null) return 'Devam ediyor'
  return 'Başlamadı'
}

export interface GorevSonucu {
  gorevler: AktarimGorev[]
  uyarilar: AktarimUyarisi[]
  sorular: AktarimSorusu[]
}

export function gorevleriOku(satirlar: HamGorev[], sablonGorevleri: Array<{ no: number; ad: string; grup: number }>, liste: KisiListesi, kaynak: string): GorevSonucu {
  const sonuc: GorevSonucu = { gorevler: [], uyarilar: [], sorular: [] }
  const sablonAdi = new Map(sablonGorevleri.map((g) => [g.no, g]))
  const gorulenNo = new Set<number>()
  let planlananSureEksik = false

  for (const h of satirlar) {
    const no = sayiOku(h.no)
    const ad = metinOku(h.ad) ?? (no !== null ? sablonAdi.get(no)?.ad ?? null : null)
    if (ad === null) continue
    const sablon = no !== null ? sablonAdi.get(no) : undefined
    if (no !== null) gorulenNo.add(no)

    const planlananSure = sayiOku(h.planlananSure)
    if (planlananSure === null) planlananSureEksik = true

    const gerceklesenBaslangic = tarihOku(h.gerceklesenBaslangic)
    const gerceklesenBitis = tarihOku(h.gerceklesenBitis)
    const yuzde = yuzdeOku(h.yuzde)
    let durum = gorevDurumu(yuzde, gerceklesenBaslangic, gerceklesenBitis)
    const aciklamaParcalari: string[] = []
    const aciklama = metinOku(h.aciklama)
    if (aciklama !== null) aciklamaParcalari.push(aciklama)
    if (yuzde !== null && yuzde > 0 && yuzde < 100) aciklamaParcalari.push(`Yüzde: %${yuzde}`)

    if (gerceklesenBitis !== null && (yuzde === null || yuzde < 100)) {
      durum = 'Devam ediyor'
      sonuc.sorular.push({
        kod: `gorev-bitis-yuzde:${no ?? ad}`,
        metin: `${ad}: bitiş tarihi girilmiş ama yüzde %100 değil. Tamamlandı seçilsin mi?`,
        secenekler: ['Devam ediyor', 'Tamamlandı'],
        onerilen: 'Devam ediyor',
        kaynak
      })
    }
    if (yuzde !== null && yuzde >= 100 && gerceklesenBitis === null) {
      aciklamaParcalari.push('Tarih girilmedi')
    }

    sonuc.gorevler.push({
      no,
      ad,
      grup: sablon?.grup ?? null,
      sorumlular: sorumlulariAyir(h.sorumlu, liste),
      planlananBaslangic: tarihOku(h.planlananBaslangic),
      planlananSure,
      planlananBitis: tarihOku(h.planlananBitis),
      gerceklesenBaslangic,
      gerceklesenBitis,
      durum,
      yuzde,
      aciklama: aciklamaParcalari.length > 0 ? aciklamaParcalari.join(' · ') : null
    })
  }

  // Şablonun 1–30 görevi eksikse uyarı; 31–32 eksikse sessizce Başlamadı (şablonda yok sayılır).
  for (const g of sablonGorevleri) {
    if (g.no <= 30 && !gorulenNo.has(g.no)) {
      sonuc.uyarilar.push({ kod: 'gorev-eksik', metin: `Görev ${g.no} (${g.ad}) Timeline dosyasında yok`, kaynak })
    }
  }
  if (planlananSureEksik) {
    sonuc.uyarilar.push({ kod: 'planlanan-sure-bos', metin: 'Bazı görevlerde planlanan süre boş', kaynak })
  }
  return sonuc
}
