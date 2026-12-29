import { KISI_ROLLERI } from '../../../veri/src/index.js'
import type { AktarimDegisikligi, AktarimGorev, AktarimKaynak, AktarimProjesi, AktarimSiparis, AktarimSorumlu } from './model.js'
import { bulunamadiMi } from './durumAlanlari.js'
import { LISTEDEKI_INCELEME } from './genel.js'
import { adAnahtari, siparisDurumu } from './malzeme.js'
import { degerYazisi } from './yardimci.js'
import { yaninaEkle } from './yerler.js'

// F3-13: Var olan projeyle karşılaştırma (TASARIM "Var olan projeye ekle"). Sonuç, projenin aktarımdan sonraki halidir:
// boş alanlar dolmuş, olmayan satırlar eklenmiştir. Dolu ve farklı alan değişmez; soru olur, programdaki değer seçilidir.
// "mevcut", projenin programdaki bilgilerinin aynı modele çevrilmiş halidir (satırlarda kimlik ile).

type Yol = Array<string | number>
type Alanlar = ReadonlyArray<readonly [alan: string, ad: string]>
type Satir = Record<string, unknown>

const SIPARIS_ALANLARI: Alanlar = [['kategori', 'Kategori'], ['miktar', 'Miktar'], ['siparisTarihi', 'Sipariş tarihi'], ['gelisTarihi', 'Geliş tarihi'], ['skt', 'SKT'], ['aciklama', 'Açıklama']]
const gorevBasligi = (g: AktarimGorev) => (g.no === null ? g.ad : `Görev ${g.no} · ${g.ad}`)
const kisiKumesi = (l: AktarimSorumlu[]) => l.map((s) => adAnahtari(s.ad)).sort().join('|')
const bos = (v: unknown) => v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0)
const esit = (a: unknown, b: unknown) => (typeof a === 'string' && typeof b === 'string' ? a.trim() === b.trim() : JSON.stringify(a) === JSON.stringify(b))
const ad = (v: unknown) => (typeof v === 'string' ? adAnahtari(v) : '')

export function varOlanaEkle(yeni: AktarimProjesi, mevcut: AktarimProjesi): AktarimProjesi {
  const sonuc = structuredClone(mevcut)
  Object.assign(sonuc, { kaynakSayfa: yeni.kaynakSayfa, uyarilar: structuredClone(yeni.uyarilar), sorular: [] })

  // ek: değerle birlikte değişen bilgi (ör. görev durumuyla gerçekleşen bitiş); seçenekte ve notta görünür.
  const sor = (kod: string, baslik: string, m: unknown, y: unknown, alan: string, degisiklikler: AktarimDegisikligi[], ek: { m?: string; y?: string } = {}) => {
    const secenek = (kimlik: string, etiket: string, deger: unknown, ekBilgi: string | undefined) => ({
      kimlik,
      ad: degerYazisi(deger, alan),
      aciklama: [etiket, ekBilgi].filter((x) => x).join(' · '),
      not: { baslik, metin: `${etiket}: ${[degerYazisi(deger, alan), ekBilgi].filter((x) => x).join(' · ')}`, ...(kod === 'etkinMadde:api' ? { etkinMaddeAdi: String(deger), programdaki: kimlik === 'program' } : {}) } // seçilmeyen ad tuz ya da baz adı olabilir
    })
    sonuc.sorular.push({
      kod: `programda-farkli:${kod}`,
      baslik,
      aciklama: 'Programdaki bilgi dosyadakinden farklı.',
      onerilen: 'program',
      kaynak: yeni.kaynakSayfa,
      secenekler: [secenek('program', 'Programdaki', m, ek.m), { ...secenek('dosya', 'Dosyadaki', y, ek.y), degisiklikler }]
    })
  }

  const alanlariKarsilastir = (hedef: Satir, kaynak: Satir, alanlar: Alanlar, yol: Yol, baslik: string, kod: string) => {
    for (const [alan, alanAdi] of alanlar) {
      const m = hedef[alan], y = kaynak[alan]
      if (bos(y) || esit(m, y)) continue
      if (bos(m)) alaniYaz(hedef, alan, y)
      else sor(`${kod}:${alan}`, `${baslik} · ${alanAdi}`, m, y, alan, [{ yol: [...yol, alan], deger: y }])
    }
  }

  // Satırlar anahtarlarına göre eşlenir; birden çok anahtar verilirse önce bütün satırlar ilkine, kalanlar sonrakine göre
  // (null anahtar eşlenmez). Aynı anahtar birden çoksa sırayla. Programda olmayan satır sona eklenir.
  const satirlariKarsilastir = <T extends object>(hedef: T[], kaynak: T[], anahtarlar: Array<(s: T) => string | null>, alanlar: Alanlar, yol: Yol, baslik: (s: T) => string, ek?: (h: T, k: T, yol: Yol, kod: string) => void) => {
    const eslesen = new Map<T, number>()
    const bosta = new Set(hedef.keys())
    for (const anahtar of anahtarlar) {
      for (const k of kaynak) {
        if (eslesen.has(k) || anahtar(k) === null) continue
        const i = [...bosta].find((n) => anahtar(hedef[n]!) === anahtar(k))
        if (i !== undefined) { eslesen.set(k, i); bosta.delete(i) }
      }
    }
    for (const k of kaynak) {
      const i = eslesen.get(k)
      if (i === undefined) { hedef.push(structuredClone(k)); continue }
      const kod = `${yol.join('.')}:${anahtarlar[0]!(k)}#${i}`
      ek?.(hedef[i]!, k, [...yol, i], kod)
      alanlariKarsilastir(hedef[i] as Satir, k as Satir, alanlar, [...yol, i], baslik(k), kod)
    }
  }

  // Ürün adında yalnızca yazılış (harf, boşluk) farkı sorulmaz; program adları da böyle eşleştirir.
  if (ad(sonuc.genel.urunAdi) !== ad(yeni.genel.urunAdi)) alanlariKarsilastir(sonuc.genel as unknown as Satir, yeni.genel as unknown as Satir, [['urunAdi', 'Ürün adı']], ['genel'], 'Genel proje bilgileri', 'genel')
  alanlariKarsilastir(sonuc.genel as unknown as Satir, yeni.genel as unknown as Satir, [['projeKodu', 'Proje kodu'], ['doz', 'Doz'], ['farmasotikForm', 'Farmasötik form'], ['baslangicTarihi', 'Proje başlangıç tarihi'], ['hedefBitisTarihi', 'Hedef bitiş tarihi']], ['genel'], 'Genel proje bilgileri', 'genel')
  sorumlulariKarsilastir(sonuc.genel.projeSorumlulari, yeni.genel.projeSorumlulari, ['genel', 'projeSorumlulari'], 'Proje sorumluları', 'genel')
  // API formunun yanına önceki aktarımda tuz adı yazılmış olabilir ("Form I · Etken A fumarat"): dosyadaki "Form I" fark değildir.
  const parcasi = (m: string | null, y: string | null) => m !== null && y !== null && ` · ${m.trim()} · `.includes(` · ${y.trim()} · `)
  const formu: Alanlar = parcasi(sonuc.etkinMadde.formu, yeni.etkinMadde.formu) ? [] : [['formu', 'API formu']]
  alanlariKarsilastir(sonuc.etkinMadde as unknown as Satir, yeni.etkinMadde as unknown as Satir, [['api', 'API adı'], ...formu, ['bcs', 'BCS sınıfı'], ['hedefPsd', 'Hedef PSD']], ['etkinMadde'], 'Etkin madde', 'etkinMadde')
  alanlariKarsilastir(sonuc.formulasyon as unknown as Satir, yeni.formulasyon as unknown as Satir, [['uretimYontemi', 'Üretim yöntemi'], ['uretimFormati', 'Üretim formatı'], ['projeDurumu', 'Durum açıklaması (Formülasyon)']], ['formulasyon'], 'Formülasyon', 'formulasyon')

  satirlariKarsilastir(sonuc.patentler, yeni.patentler, [(s) => `${s.tur}|${ad(s.ad)}`], [['talepTarihi', 'Talep tarihi'], ['cevapTarihi', 'Cevaplanma tarihi'], ['incelemeDurumu', 'İnceleme durumu']], ['patentler'], (s) => `Patent · ${s.ad ?? s.tur}`)
  // GRLS'de bulunamadığını söyleyen yazı, dolu Durum / açıklama'nın yanına sorusuz eklenir (F4-32).
  const kaynakBasligi = (s: AktarimKaynak) => `Kaynak · ${s.apiUreticisi ?? s.ilgiliUrun ?? s.kaynak ?? ''}`
  satirlariKarsilastir(sonuc.kaynaklar, yeni.kaynaklar, [(s) => `${ad(s.apiUreticisi)}|${ad(s.ilgiliUrun)}|${ad(s.kaynak)}`], [], ['kaynaklar'], kaynakBasligi, (h, k, yol, kod) => {
    const eklenir = ad(k.kaynak) === 'grls' && bulunamadiMi(k.durum)
    alanlariKarsilastir(h as unknown as Satir, k as unknown as Satir, [['mensei', 'Menşei'], ...(eklenir ? [] : [['durum', 'Durum / açıklama'] as const])], yol, kaynakBasligi(k), kod)
    if (eklenir) h.durum = yaninaEkle(h.durum, k.durum!)
  })
  // Dosyada geldiği yazıp tarihi yazmayan sipariş ("+", "GELDİ"): programdaki durum tarihlerden geliyorsa yenilenir;
  // elle seçilmişse (tarihlerden çıkan durumdan farklıysa) sorulur.
  const geldiyseYaz = (baslik: string) => (h: AktarimSiparis, k: AktarimSiparis, yol: Yol, kod: string) => {
    if (k.durum !== 'Temin edildi' || k.gelisTarihi !== null || !bos(h.gelisTarihi) || h.durum === 'Temin edildi') return
    if (h.durum === null || h.durum === 'Sipariş edilecek' || h.durum === siparisDurumu(h.siparisTarihi, null)) h.durum = 'Temin edildi'
    else sor(`${kod}:durum`, `${baslik} · ${k.ad} · Durum`, h.durum, k.durum, 'durum', [{ yol: [...yol, 'durum'], deger: k.durum }])
  }
  const { siparisler, referanslar } = referansOlanlariAyir(yeni.siparisler, yeni.referansUrunler, sonuc)
  satirlariKarsilastir(sonuc.referansUrunler, referanslar, [(s) => ad(s.ad)], SIPARIS_ALANLARI.slice(1), ['referansUrunler'], (s) => `Referans ürün · ${s.ad}`, geldiyseYaz('Referans ürün'))
  satirlariKarsilastir(sonuc.siparisler, siparisler, [(s) => ad(s.ad)], SIPARIS_ALANLARI, ['siparisler'], (s) => `Tedarik · ${s.ad}`, geldiyseYaz('Tedarik'))
  satirlariKarsilastir(sonuc.menseiKartlari, yeni.menseiKartlari, [(s) => ad(s.uretici)], [['dmf', 'DMF'], ['cep', 'CEP'], ['gelisTarihi', 'Geliş tarihi']], ['menseiKartlari'], (s) => `DMF / CEP · ${s.uretici ?? ''}`, (h, k, yol) =>
    satirlariKarsilastir(h.lotlar, k.lotlar, [(l) => ad(l.lot)], [['miktar', 'Miktar'], ['gelisTarihi', 'Geliş tarihi'], ['skt', 'SKT'], ['d10', 'D10'], ['d50', 'D50'], ['d90', 'D90'], ['kaliteDegerlendirmesi', 'Kalite değerlendirmesi']], [...yol, 'lotlar'], (l) => `${k.uretici ?? ''} · Lot ${l.lot ?? '—'}`)
  )
  // Görevler önce ada, sonra numaraya göre: kullanıcı görevin adını o projede değiştirmiş olabilir, numarası değişmez.
  satirlariKarsilastir(sonuc.gorevler, yeni.gorevler, [(g) => ad(g.ad), (g) => (g.no === null ? null : String(g.no))], [['planlananBaslangic', 'Planlanan başlangıç'], ['planlananSure', 'Planlanan süre'], ['planlananBitis', 'Planlanan bitiş'], ['gerceklesenBaslangic', 'Gerçekleşen başlangıç'], ['aciklama', 'Açıklama']], ['gorevler'], gorevBasligi, (h, k, yol, kod) => {
    if (ad(h.ad) !== ad(k.ad)) sonuc.notlar.push({ baslik: `${gorevBasligi(h)} · Dosyadaki adı`, metin: k.ad, kaynak: yeni.kaynakSayfa })
    // Programda görevin tek sorumlu alanı vardır: rolü ne olursa olsun dolu sorumlu sorusuz değişmez, yanına kişi eklenmez.
    if (kisiKumesi(h.sorumlular) !== kisiKumesi(k.sorumlular)) alanlariKarsilastir(h as unknown as Satir, k as unknown as Satir, [['sorumlular', 'Sorumlu']], yol, gorevBasligi(k), kod)
    // Hiç değiştirilmemiş görev boş sayılır, dosyadaki bilgi sorusuz yazılır (KARARLAR 24.12.2026 18:21).
    if (h.durum === 'Başlamadı' && bos(h.gerceklesenBaslangic) && bos(h.gerceklesenBitis) && bos(h.aciklama)) {
      Object.assign(h, { durum: k.durum, gerceklesenBitis: k.gerceklesenBitis })
      return
    }
    // Durum ve gerçekleşen bitiş birlikte değişir; Uygulanamaz olan görevde girilmiş bitiş kalır. Dosyadaki "Başlamadı" bilgi değildir, karşılaştırılmaz.
    if (k.durum !== 'Başlamadı' && k.durum !== h.durum) {
      const bitis = (g: AktarimGorev) => (bos(g.gerceklesenBitis) ? undefined : `Gerçekleşen bitiş ${degerYazisi(g.gerceklesenBitis, 'gerceklesenBitis')}`)
      sor(`${kod}:durum`, `${gorevBasligi(k)} · Durum`, h.durum, k.durum, 'durum', [{ yol: [...yol, 'durum'], deger: k.durum }, { yol: [...yol, 'gerceklesenBitis'], deger: k.gerceklesenBitis ?? (k.durum === 'Uygulanamaz' ? h.gerceklesenBitis : null) }], { m: bitis(h), y: bitis(k) })
    } else if (k.durum === 'Tamamlandı' || k.durum === 'Uygulanamaz') alanlariKarsilastir(h as unknown as Satir, k as unknown as Satir, [['gerceklesenBitis', 'Gerçekleşen bitiş']], yol, gorevBasligi(k), kod)
  })

  // Proje sorumluları role göre karşılaştırılır (programda her rolün kendi alanı vardır).
  function sorumlulariKarsilastir(hedef: AktarimSorumlu[], kaynak: AktarimSorumlu[], yol: Yol, baslik: string, kod: string): void {
    for (const rol of KISI_ROLLERI) {
      const m = hedef.filter((s) => s.rol === rol), y = kaynak.filter((s) => s.rol === rol)
      if (y.length === 0 || kisiKumesi(m) === kisiKumesi(y)) continue
      if (m.length === 0) hedef.push(...structuredClone(y))
      else sor(`${kod}:${rol}`, `${baslik} · ${rol}`, m, y, rol, [{ yol, deger: y, rol }])
    }
  }

  for (const n of yeni.notlar) if (!sonuc.notlar.some((x) => x.baslik === n.baslik && x.metin === n.metin)) sonuc.notlar.push({ ...n })
  return sonuc
}

// F3-13b: Önizlemede kategorisi "Referans ürün" seçilen malzeme programda referans ürünler arasındadır; dosyada ise yine
// malzeme listesindedir. Tedarik'te karşılığı kalmamış malzeme, aynı adlı ve dosyadaki referans ürünlerden artan bir
// referans ürün varsa onunla karşılaştırılır (program bunları referans ürünlerden önce yazar). Addan önerilen kategori
// dosyadaki bir bilgi olmadığı için sorulmaz.
function referansOlanlariAyir(dosyadakiler: AktarimSiparis[], dosyadakiReferanslar: AktarimSiparis[], mevcut: AktarimProjesi): { siparisler: AktarimSiparis[]; referanslar: AktarimSiparis[] } {
  const say = (l: AktarimSiparis[], anahtar: string) => l.filter((s) => ad(s.ad) === anahtar).length
  const siparisler: AktarimSiparis[] = [], tasinan: AktarimSiparis[] = []
  for (const s of dosyadakiler) {
    const k = ad(s.ad)
    const tedarikteVar = say(siparisler, k) < say(mevcut.siparisler, k)
    const referanstaVar = say(tasinan, k) < say(mevcut.referansUrunler, k) - say(dosyadakiReferanslar, k)
    ;(!tedarikteVar && referanstaVar ? tasinan : siparisler).push(s)
  }
  return { siparisler, referanslar: [...tasinan, ...dosyadakiReferanslar] }
}

// Bir alanı yazar. Siparişte durum tarihlerden geliyorsa (elle değiştirilmemişse) tarihle birlikte yenilenir.
export function alaniYaz(satir: Record<string, unknown>, alan: string, deger: unknown): void {
  const tarih = 'siparisTarihi' in satir && (alan === 'siparisTarihi' || alan === 'gelisTarihi')
  const oto = () => siparisDurumu(satir['siparisTarihi'] as string | null, satir['gelisTarihi'] as string | null)
  const yenile = tarih && (satir['durum'] === null || satir['durum'] === 'Sipariş edilecek' || satir['durum'] === oto())
  satir[alan] = structuredClone(deger)
  if (yenile) satir['durum'] = oto()
  if (alan === 'incelemeDurumu') satir['incelemeListede'] = LISTEDEKI_INCELEME.includes(String(deger))
}
