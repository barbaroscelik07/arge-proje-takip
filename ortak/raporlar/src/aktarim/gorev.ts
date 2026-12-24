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

// Yüzde (KARARLAR 24.12.2026 17:02, MIM-103):
//   hücre yüzde biçimindeyse değer kesirdir (0,5 = %50);
//   biçimsizse ve sütunda 1'den büyük sayı varsa sayılar doğrudan yüzdedir (50 = %50);
//   biçimsizse ve sütunun bütün sayıları 0–1 arasındaysa kesirdir;
//   "50%" ya da "%50" metni yüzde olarak okunur;
//   0'ın altı, 100'ün üstü ya da okunamayan değer önizlemede soru olur.
export interface YuzdeGirdisi { deger: HamDeger; bicimli: boolean; etiket: string }
export interface YuzdeSonucu { degerler: Array<number | null>; sorular: AktarimSorusu[] }

export function yuzdeleriOku(girdiler: YuzdeGirdisi[], kaynak: string): YuzdeSonucu {
  const sorular: AktarimSorusu[] = []
  const biciimsizSayilar = girdiler
    .filter((g) => typeof g.deger === 'number' && !g.bicimli)
    .map((g) => g.deger as number)
  const sutundaBuyuk = biciimsizSayilar.some((n) => n > 1)
  const soru = (g: YuzdeGirdisi, neden: string) => {
    sorular.push({
      kod: `gorev-yuzde:${g.etiket}`,
      metin: `${g.etiket}: yüzde değeri ${neden}. Değer girilsin mi?`,
      secenekler: [],
      onerilen: 'boş',
      kaynak
    })
  }
  const degerler = girdiler.map((g) => {
    const d = g.deger
    if (d === null || (typeof d === 'string' && d.trim() === '')) return null
    if (typeof d === 'string') {
      const m = d.trim().match(/^%\s*(\d+(?:[.,]\d+)?)$|^(\d+(?:[.,]\d+)?)\s*%$/)
      if (!m) { soru(g, 'okunamadı'); return null }
      const n = Number((m[1] ?? m[2]!).replace(',', '.'))
      if (n > 100) { soru(g, 'aralık dışında'); return null }
      return n
    }
    if (typeof d !== 'number') { soru(g, 'okunamadı'); return null }
    if (g.bicimli) {
      if (d < 0 || d > 1) { soru(g, 'aralık dışında'); return null }
      return Math.round(d * 10000) / 100
    }
    if (sutundaBuyuk) {
      if (d < 0 || d > 100) { soru(g, 'aralık dışında'); return null }
      return Math.round(d * 100) / 100
    }
    if (d < 0) { soru(g, 'aralık dışında'); return null }
    return Math.round(d * 10000) / 100
  })
  return { degerler, sorular }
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
  const yuzde = yuzdeleriOku(satirlar.map((h, i) => ({ deger: h.yuzde, bicimli: h.yuzdeBicimli, etiket: `${i + 1}. satır` })), kaynak)
  sonuc.sorular.push(...yuzde.sorular)
  const sablonAdi = new Map(sablonGorevleri.map((g) => [g.no, g]))
  const gorulenNo = new Set<number>()
  let planlananSureEksik = false
  // Şablonda olmayan satır, üstündeki görevin grubuna eklenir (TASARIM "Excel alanlarının yeri").
  let sonGrup: number | null = null

  for (const [i, h] of satirlar.entries()) {
    const no = sayiOku(h.no)
    const ad = metinOku(h.ad) ?? (no !== null ? sablonAdi.get(no)?.ad ?? null : null)
    if (ad === null) continue
    const sablon = no !== null ? sablonAdi.get(no) : undefined
    if (no !== null) gorulenNo.add(no)

    const planlananSure = sayiOku(h.planlananSure)
    if (planlananSure === null) planlananSureEksik = true

    const gerceklesenBaslangic = tarihOku(h.gerceklesenBaslangic)
    const gerceklesenBitis = tarihOku(h.gerceklesenBitis)
    const gorevYuzdesi = yuzde.degerler[i] ?? null
    let durum = gorevDurumu(gorevYuzdesi, gerceklesenBaslangic, gerceklesenBitis)
    const aciklamaParcalari: string[] = []
    const aciklama = metinOku(h.aciklama)
    if (aciklama !== null) aciklamaParcalari.push(aciklama)
    if (gorevYuzdesi !== null && gorevYuzdesi > 0 && gorevYuzdesi < 100) aciklamaParcalari.push(`Yüzde: %${gorevYuzdesi}`)

    if (gerceklesenBitis !== null && (gorevYuzdesi === null || gorevYuzdesi < 100)) {
      durum = 'Devam ediyor'
      sonuc.sorular.push({
        kod: `gorev-bitis-yuzde:${no ?? ad}`,
        metin: `${ad}: bitiş tarihi girilmiş ama yüzde %100 değil. Tamamlandı seçilsin mi?`,
        secenekler: ['Devam ediyor', 'Tamamlandı'],
        onerilen: 'Devam ediyor',
        kaynak
      })
    }
    if (gorevYuzdesi !== null && gorevYuzdesi >= 100 && gerceklesenBitis === null) {
      aciklamaParcalari.push('Tarih girilmedi')
    }

    if (sablon) sonGrup = sablon.grup
    sonuc.gorevler.push({
      no,
      ad,
      grup: sablon?.grup ?? (no !== null && sablonAdi.has(no) ? null : sonGrup),
      sorumlular: sorumlulariAyir(h.sorumlu, liste),
      planlananBaslangic: tarihOku(h.planlananBaslangic),
      planlananSure,
      planlananBitis: tarihOku(h.planlananBitis),
      gerceklesenBaslangic,
      gerceklesenBitis,
      durum,
      yuzde: gorevYuzdesi,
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
