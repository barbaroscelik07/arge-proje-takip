import type { HamDeger } from './sayfa.js'
import type { HamGorev } from './timeline.js'
import { bosTarihMi } from './bos.js'
import { hucreYazisi } from './iz.js'
import { adAnahtari } from './malzeme.js'
import type { AktarimGorev, AktarimGorevDurumu, AktarimNotu, AktarimSorumlu, AktarimSorusu, AktarimUyarisi } from './model.js'
import { metinOku, tarihOku, sayiOku, degerYazisi } from './yardimci.js'
import { isimdenRol, type KisiListesi } from '../../../veri/src/index.js'

// Sorumlu hücresi: birden fazla ad ayraçla (virgül, noktalı virgül, "/", satır sonu, " ve ") yazılabilir.
export function sorumlulariAyir(v: HamDeger, liste: KisiListesi): AktarimSorumlu[] {
  const metin = metinOku(v)
  if (metin === null) return []
  return metin
    .split(/\s*[,;/\n]\s*|\s+ve\s+/u)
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

type GorevTemeli = { aciklama: string | null; gerceklesenBaslangic: string | null; gerceklesenBitis: string | null }

// Görevin durumu, bitişi ve açıklaması yüzdeye göre. Tamamlanmamış görevde bitiş tarihi programda duramaz (TASARIM
// "Görevi yeniden açma"); bu yüzden bitiş ve yüzde açıklamaya yazılır.
export function gorevYorumla(temel: GorevTemeli, yuzde: number | null): Pick<AktarimGorev, 'durum' | 'yuzde' | 'gerceklesenBitis' | 'aciklama'> {
  const durum = gorevDurumu(yuzde, temel.gerceklesenBaslangic, temel.gerceklesenBitis)
  const bitti = durum === 'Tamamlandı'
  const ekler = [
    temel.aciklama,
    !bitti && temel.gerceklesenBitis !== null ? `Bitiş tarihi: ${degerYazisi(temel.gerceklesenBitis, 'gerceklesenBitis')}` : null,
    !bitti && yuzde !== null && (yuzde > 0 || temel.gerceklesenBitis !== null) ? `Yüzde: %${degerYazisi(yuzde)}` : null,
    bitti && temel.gerceklesenBitis === null ? 'Tarih girilmedi' : null
  ].filter((x) => x !== null)
  return { durum, yuzde, gerceklesenBitis: bitti ? temel.gerceklesenBitis : null, aciklama: ekler.join(' · ') || null }
}

export interface GorevSonucu {
  gorevler: AktarimGorev[]
  notlar: AktarimNotu[]
  uyarilar: AktarimUyarisi[]
  sorular: AktarimSorusu[]
}

type SablonGorevi = { no: number; ad: string; grup: number }
export const YUZDE_BOS = 'Boş bırak'
export const YUZDE_YAZIN = 'Yüzdeyi yazın'

// Görevler önce ada, sonra numaraya göre şablonla eşlenir. Adı şablonda olan satırın numarası kaymış olabilir.
function sablonlaEsle(satirlar: HamGorev[], sablon: SablonGorevi[]): Map<HamGorev, SablonGorevi> {
  const eslesen = new Map<HamGorev, SablonGorevi>()
  const bosta = new Set(sablon)
  const esle = (uygunMu: (h: HamGorev, g: SablonGorevi) => boolean) => {
    for (const h of satirlar) {
      if (eslesen.has(h)) continue
      const g = [...bosta].find((x) => uygunMu(h, x))
      if (g) { eslesen.set(h, g); bosta.delete(g) }
    }
  }
  esle((h, g) => { const ad = metinOku(h.ad); return ad !== null && adAnahtari(ad) === adAnahtari(g.ad) })
  esle((h, g) => sayiOku(h.no) === g.no)
  return eslesen
}

export function gorevleriOku(hamSatirlar: HamGorev[], sablonGorevleri: SablonGorevi[], liste: KisiListesi, kaynak: string): GorevSonucu {
  const sonuc: GorevSonucu = { gorevler: [], notlar: [], uyarilar: [], sorular: [] }
  const eslesen = sablonlaEsle(hamSatirlar, sablonGorevleri)
  // Adı da numarasının şablon karşılığı da olmayan satır görev değildir; dolu hücreleri notlara gider.
  const satirlar = hamSatirlar.filter((h) => metinOku(h.ad) !== null || eslesen.has(h))
  const yuzde = yuzdeleriOku(satirlar.map((h, i) => ({ deger: h.yuzde, bicimli: h.yuzdeBicimli, etiket: String(i) })), kaynak)
  const okunamayanYuzde = new Set(yuzde.sorular.map((q) => q.kod))
  // Şablonda olmayan satır, üstündeki görevin grubuna eklenir.
  let sonGrup: number | null = null

  for (const [i, h] of satirlar.entries()) {
    const sablon = eslesen.get(h)
    const dosyadakiAd = metinOku(h.ad)
    const ad = sablon?.ad ?? dosyadakiAd!
    const gorevAdi = sablon ? `Görev ${sablon.no} · ${ad}` : ad
    const notEt = (baslik: string, deger: HamDeger) => sonuc.notlar.push({ baslik: `${gorevAdi} · ${baslik}`, metin: hucreYazisi(deger), kaynak })
    const oku = <T>(baslik: string, deger: HamDeger, okuyucu: (v: HamDeger) => T | null): T | null => {
      const okunan = okuyucu(deger)
      if (okunan === null && !bosTarihMi(deger)) notEt(baslik, deger)
      return okunan
    }
    if (sablon) sonGrup = sablon.grup
    if (sablon && dosyadakiAd !== null && adAnahtari(dosyadakiAd) !== adAnahtari(ad)) {
      sonuc.uyarilar.push({ kod: 'gorev-adi-farkli', metin: `${gorevAdi}: dosyadaki adı farklı ("${dosyadakiAd}"); numarasına göre eşlendi.`, kaynak })
      notEt('Dosyadaki adı', dosyadakiAd)
    }

    const temel: GorevTemeli = {
      aciklama: metinOku(h.aciklama),
      gerceklesenBaslangic: oku('Gerçekleşen başlangıç', h.gerceklesenBaslangic, tarihOku),
      gerceklesenBitis: oku('Gerçekleşen bitiş', h.gerceklesenBitis, tarihOku)
    }
    const yorum = gorevYorumla(temel, yuzde.degerler[i] ?? null)
    const gorev = sonuc.gorevler.length
    if (okunamayanYuzde.has(`gorev-yuzde:${i}`)) {
      notEt('Tamamlanma %', h.yuzde)
      sonuc.sorular.push({
        kod: `gorev-yuzde:${sablon?.no ?? ad}`,
        metin: `${gorevAdi}: tamamlanma yüzdesi okunamadı (${hucreYazisi(h.yuzde)}).`,
        secenekler: [YUZDE_BOS, YUZDE_YAZIN],
        onerilen: YUZDE_BOS,
        kaynak,
        yazi: { secenek: YUZDE_YAZIN, ad: 'Yüzde (0–100)', oneriler: [], tur: 'yuzde', gorev, temel }
      })
    } else if (temel.gerceklesenBitis !== null && yorum.durum !== 'Tamamlandı') {
      sonuc.sorular.push({
        kod: `gorev-bitis-yuzde:${sablon?.no ?? ad}`,
        metin: `${gorevAdi}: bitiş tarihi dolu (${degerYazisi(temel.gerceklesenBitis, 'gerceklesenBitis')}) ama tamamlanma ${yorum.yuzde === null ? 'boş' : `%${degerYazisi(yorum.yuzde)}`}.`,
        secenekler: ['Devam ediyor', 'Tamamlandı'],
        onerilen: 'Devam ediyor',
        kaynak,
        degisiklikler: [[], [
          { yol: ['gorevler', gorev, 'durum'], deger: 'Tamamlandı' },
          { yol: ['gorevler', gorev, 'gerceklesenBitis'], deger: temel.gerceklesenBitis }
        ]]
      })
    }

    sonuc.gorevler.push({
      no: sablon?.no ?? null,
      ad,
      grup: sablon?.grup ?? sonGrup,
      sorumlular: sorumlulariAyir(h.sorumlu, liste),
      planlananBaslangic: oku('Planlanan başlangıç', h.planlananBaslangic, tarihOku),
      planlananSure: oku('Planlanan süre (gün)', h.planlananSure, sayiOku),
      planlananBitis: oku('Planlanan bitiş', h.planlananBitis, tarihOku),
      gerceklesenBaslangic: temel.gerceklesenBaslangic,
      ...yorum
    })
    h.yeriOlmayan?.forEach((x) => notEt(x.baslik, x.deger))
  }

  for (const h of hamSatirlar) {
    if (satirlar.includes(h)) continue
    const { no, yuzdeBicimli: _b, yeriOlmayan, gerceklesenSure: _s, sapma: _p, durum: _d, ...alanlar } = h
    const dolu = [...Object.values(alanlar), ...(yeriOlmayan ?? []).map((x) => x.deger)].filter((v): v is HamDeger => !bosTarihMi(v as HamDeger) && v !== 0)
    if (dolu.length > 0) sonuc.notlar.push({ baslik: `Adı yazılmamış görev (No ${hucreYazisi(no)})`, metin: dolu.map(hucreYazisi).join(' · '), kaynak })
  }

  // Şablonun 1–30 görevi eksikse uyarı; Timeline formunda hiç olmayan 31–32 sessizce Başlamadı kalır.
  const bulunan = new Set([...eslesen.values()].map((g) => g.no))
  for (const g of sablonGorevleri) {
    if (g.no <= 30 && !bulunan.has(g.no)) sonuc.uyarilar.push({ kod: 'gorev-eksik', metin: `Görev ${g.no} · ${g.ad} dosyada yok; "Başlamadı" olarak kalacak.`, kaynak })
  }
  if (sonuc.gorevler.some((g) => g.planlananSure === null)) sonuc.uyarilar.push({ kod: 'planlanan-sure-bos', metin: 'Bazı görevlerde planlanan süre boş.', kaynak })
  return sonuc
}
