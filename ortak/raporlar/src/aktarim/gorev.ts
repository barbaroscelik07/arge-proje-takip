import type { HamDeger } from './sayfa.js'
import type { HamGorev } from './timeline.js'
import { bosMu, bosTarihMi, uyMu } from './bos.js'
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
export interface YuzdeSonucu { degerler: Array<number | null>; okunamayan: string[] /* etiketler */ }

export function yuzdeleriOku(girdiler: YuzdeGirdisi[]): YuzdeSonucu {
  const okunamayan: string[] = []
  const sutundaBuyuk = girdiler.some((g) => typeof g.deger === 'number' && !g.bicimli && g.deger > 1)
  const okunamadi = (g: YuzdeGirdisi) => { okunamayan.push(g.etiket); return null }
  const degerler = girdiler.map((g) => {
    const d = g.deger
    if (bosMu(d)) return null
    if (typeof d === 'string') {
      const m = d.trim().match(/^%\s*(\d+(?:[.,]\d+)?)$|^(\d+(?:[.,]\d+)?)\s*%$/)
      if (!m) return okunamadi(g)
      const n = Number((m[1] ?? m[2]!).replace(',', '.'))
      if (n > 100) return okunamadi(g)
      return n
    }
    if (typeof d !== 'number') return okunamadi(g)
    if (g.bicimli) {
      if (d < 0 || d > 1) return okunamadi(g)
      return Math.round(d * 10000) / 100
    }
    if (sutundaBuyuk) {
      if (d < 0 || d > 100) return okunamadi(g)
      return Math.round(d * 100) / 100
    }
    if (d < 0) return okunamadi(g)
    return Math.round(d * 10000) / 100
  })
  return { degerler, okunamayan }
}

// Durum kuralları (TASARIM "Excel alanlarının yeri" ve BT-044):
//   %100 → Tamamlandı (bitiş yoksa program "Tarih girilmedi" gösterir; açıklamaya yazılmaz, KARARLAR 24.12.2026 18:21)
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
    !bitti && yuzde !== null && (yuzde > 0 || temel.gerceklesenBitis !== null) ? `Yüzde: %${degerYazisi(yuzde)}` : null
  ].filter((x) => x !== null)
  return { durum, yuzde, gerceklesenBitis: bitti ? temel.gerceklesenBitis : null, aciklama: ekler.join(' · ') || null }
}

// Formun 29 ve 30 numaralı görevlerde hazır gelen yazısı bilgi değildir.
const SABLON_YAZISI = /^Önerilen ek adım\s*[-–]\s*isteğe bağlı(,\s*silebilirsiniz)?\.?$/i

export interface GorevSonucu {
  gorevler: AktarimGorev[]
  notlar: AktarimNotu[]
  uyarilar: AktarimUyarisi[]
  sorular: AktarimSorusu[]
}

type SablonGorevi = { no: number; ad: string; grup: number }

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

// Görevin tarih, süre, yüzde ya da durum hücresine elle "U.Y." yazılmış mı (formül sonucu timeline.ts'te boş sayılır)?
// Bu hücrelerin yazısı bilgi olarak soruda kullanılır, ayrıca nota gitmez.
const UY_ALANLARI = ['planlananBaslangic', 'planlananSure', 'planlananBitis', 'gerceklesenBaslangic', 'gerceklesenBitis', 'yuzde'] as const
function uyAyikla(h: HamGorev): { satir: HamGorev; uygulanamaz: boolean } {
  const alanlar = UY_ALANLARI.filter((a) => uyMu(h[a]))
  const yeriOlmayan = h.yeriOlmayan?.filter((x) => !(['Durum', 'Gerçekleşen süre (gün)'].includes(x.baslik) && uyMu(x.deger)))
  if (alanlar.length === 0 && yeriOlmayan?.length === h.yeriOlmayan?.length) return { satir: h, uygulanamaz: false }
  return { satir: { ...h, ...Object.fromEntries(alanlar.map((a) => [a, null])), yeriOlmayan }, uygulanamaz: true }
}

export function gorevleriOku(dosyadakiler: HamGorev[], sablonGorevleri: SablonGorevi[], liste: KisiListesi, kaynak: string): GorevSonucu {
  const ayiklanan = dosyadakiler.map(uyAyikla)
  const hamSatirlar = ayiklanan.map((x) => x.satir)
  const sonuc: GorevSonucu = { gorevler: [], notlar: [], uyarilar: [], sorular: [] }
  const eslesen = sablonlaEsle(hamSatirlar, sablonGorevleri)
  // Adı da numarasının şablon karşılığı da olmayan satır görev değildir; dolu hücreleri notlara gider.
  const satirlar = hamSatirlar.filter((h) => metinOku(h.ad) !== null || eslesen.has(h))
  const yuzde = yuzdeleriOku(satirlar.map((h, i) => ({ deger: h.yuzde, bicimli: h.yuzdeBicimli, etiket: String(i) })))
  const uygulanamazlar: Array<{ gorev: number; ad: string; durum: AktarimGorevDurumu; gerceklesenBitis: string | null }> = []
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
      aciklama: SABLON_YAZISI.test(String(h.aciklama ?? '').trim()) ? null : metinOku(h.aciklama),
      gerceklesenBaslangic: oku('Gerçekleşen başlangıç', h.gerceklesenBaslangic, tarihOku),
      gerceklesenBitis: oku('Gerçekleşen bitiş', h.gerceklesenBitis, tarihOku)
    }
    const yorum = gorevYorumla(temel, yuzde.degerler[i] ?? null)
    const gorev = sonuc.gorevler.length
    if (yuzde.okunamayan.includes(String(i))) {
      notEt('Tamamlanma %', h.yuzde)
      sonuc.sorular.push({
        kod: `gorev-yuzde:${sablon?.no ?? ad}`,
        baslik: gorevAdi,
        aciklama: `Tamamlanma yüzdesi okunamadı (${hucreYazisi(h.yuzde)}).`,
        onerilen: 'bos',
        kaynak,
        secenekler: [
          { kimlik: 'bos', ad: 'Boş bırak', aciklama: `Görev "${yorum.durum}" olur; dosyadaki yazı notlara yazılır.` },
          { kimlik: 'yazin', ad: 'Yüzdeyi yazın', aciklama: 'Görevin durumu yazdığınız yüzdeye göre belirlenir.', yazi: { ad: 'Yüzde (0–100)', oneriler: [], tur: 'yuzde', gorev, temel } }
        ]
      })
    } else if (temel.gerceklesenBitis !== null && yorum.durum !== 'Tamamlandı') {
      const bitis = degerYazisi(temel.gerceklesenBitis, 'gerceklesenBitis')
      const yuzdesi = yorum.yuzde === null ? null : `%${degerYazisi(yorum.yuzde)}`
      sonuc.sorular.push({
        kod: `gorev-bitis-yuzde:${sablon?.no ?? ad}`,
        baslik: gorevAdi,
        aciklama: `Bitiş tarihi dolu (${bitis}) ama tamamlanma ${yuzdesi ?? 'boş'}.`,
        onerilen: 'devam',
        kaynak,
        secenekler: [
          { kimlik: 'devam', ad: 'Devam ediyor', aciklama: `Bitiş tarihi${yuzdesi === null ? '' : ` ve ${yuzdesi}`}, görevin açıklamasına yazılır.` },
          {
            kimlik: 'tamam', ad: 'Tamamlandı', aciklama: `Gerçekleşen bitiş ${bitis} olur.`,
            degisiklikler: [{ yol: ['gorevler', gorev, 'durum'], deger: 'Tamamlandı' }, { yol: ['gorevler', gorev, 'gerceklesenBitis'], deger: temel.gerceklesenBitis }]
          }
        ]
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
    h.yeriOlmayan?.forEach((x) => { if (!bosMu(x.deger)) notEt(x.baslik, x.deger) })
    if (ayiklanan[hamSatirlar.indexOf(h)]!.uygulanamaz) uygulanamazlar.push({ gorev, ad: gorevAdi, durum: yorum.durum, gerceklesenBitis: yorum.gerceklesenBitis })
  }
  if (uygulanamazlar.length > 0) sonuc.sorular.unshift(uygulanamazSorusu(uygulanamazlar, sonuc.gorevler, kaynak))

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
  const suresiz = sonuc.gorevler.filter((g) => g.planlananSure === null).length
  if (suresiz > 0) sonuc.uyarilar.push({ kod: 'planlanan-sure-bos', metin: `${suresiz} görevin planlanan süresi dosyada yok; boş gelir.`, kaynak })
  return sonuc
}

// Elle "U.Y." yazılan görevler için proje başına tek soru; "Evet" önerilir ve modele yazılır. "Hayır"da görevler yüzde ve
// tarihe göre aktarılır. Girilmiş tarihler iki yanıtta da kalır (TASARIM "Uygulanamaz görev").
function uygulanamazSorusu(l: Array<{ gorev: number; ad: string; durum: AktarimGorevDurumu; gerceklesenBitis: string | null }>, gorevler: AktarimGorev[], kaynak: string): AktarimSorusu {
  const degistir = (deger: (x: (typeof l)[number]) => Pick<AktarimGorev, 'durum' | 'gerceklesenBitis'>) =>
    l.flatMap((x) => Object.entries(deger(x)).map(([alan, d]) => ({ yol: ['gorevler', x.gorev, alan], deger: d })))
  for (const x of l) gorevler[x.gorev]!.durum = 'Uygulanamaz'
  return {
    kod: 'gorev-uygulanamaz',
    baslik: `${l.length} görevde U.Y. yazıyor. Uygulanamaz olarak aktarılsın mı?`,
    aciklama: l.map((x) => x.ad).join(', '),
    onerilen: 'evet',
    kaynak,
    secenekler: [
      { kimlik: 'evet', ad: 'Evet', aciklama: 'Görevler Uygulanamaz olur, ilerlemeye katılmaz.', degisiklikler: degistir((x) => ({ durum: 'Uygulanamaz', gerceklesenBitis: x.gerceklesenBitis })), not: { baslik: 'Dosyada U.Y. yazan görevler', metin: l.map((x) => x.ad).join(', ') } },
      { kimlik: 'hayir', ad: 'Hayır', aciklama: 'Görevlerin durumu yüzde ve tarihe göre belirlenir.', degisiklikler: degistir((x) => ({ durum: x.durum, gerceklesenBitis: x.gerceklesenBitis })) }
    ]
  }
}
