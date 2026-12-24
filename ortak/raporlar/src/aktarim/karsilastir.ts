import { KISI_ROLLERI } from '../../../veri/src/index.js'
import type { AktarimDegisikligi, AktarimProjesi, AktarimSorumlu } from './model.js'
import { LISTEDEKI_INCELEME } from './genel.js'
import { adAnahtari, siparisDurumu } from './malzeme.js'
import { degerYazisi } from './yardimci.js'

// F3-13: Var olan projeyle karşılaştırma (TASARIM "Var olan projeye ekle"). Sonuç, projenin aktarımdan sonraki halidir:
// boş alanlar dolmuş, olmayan satırlar eklenmiştir. Dolu ve farklı alan değişmez; soru olur, programdaki değer seçilidir.
// "mevcut", projenin programdaki bilgilerinin aynı modele çevrilmiş halidir (satırlarda kimlik ile).

type Yol = Array<string | number>
type Alanlar = ReadonlyArray<readonly [alan: string, ad: string]>
type Satir = Record<string, unknown>

const SIPARIS_ALANLARI: Alanlar = [['kategori', 'Kategori'], ['miktar', 'Miktar'], ['siparisTarihi', 'Sipariş tarihi'], ['gelisTarihi', 'Geliş tarihi'], ['skt', 'SKT'], ['aciklama', 'Açıklama']]
const bos = (v: unknown) => v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0)
const esit = (a: unknown, b: unknown) => (typeof a === 'string' && typeof b === 'string' ? a.trim() === b.trim() : JSON.stringify(a) === JSON.stringify(b))
const ad = (v: unknown) => (typeof v === 'string' ? adAnahtari(v) : '')

export function varOlanaEkle(yeni: AktarimProjesi, mevcut: AktarimProjesi): AktarimProjesi {
  const sonuc = structuredClone(mevcut)
  Object.assign(sonuc, { kaynakSayfa: yeni.kaynakSayfa, uyarilar: structuredClone(yeni.uyarilar), sorular: [] })

  const sor = (kod: string, baslik: string, m: unknown, y: unknown, alan: string, degisiklik: AktarimDegisikligi[]) =>
    sonuc.sorular.push({
      kod: `programda-farkli:${kod}`,
      metin: `${baslik}: programdaki değer dosyadakinden farklı.`,
      secenekler: [`Programdaki: ${degerYazisi(m, alan)}`, `Dosyadaki: ${degerYazisi(y, alan)}`],
      onerilen: `Programdaki: ${degerYazisi(m, alan)}`,
      kaynak: yeni.kaynakSayfa,
      degisiklikler: [[], degisiklik],
      notBasligi: baslik
    })

  const alanlariKarsilastir = (hedef: Satir, kaynak: Satir, alanlar: Alanlar, yol: Yol, baslik: string, kod: string) => {
    for (const [alan, alanAdi] of alanlar) {
      const m = hedef[alan], y = kaynak[alan]
      if (bos(y) || esit(m, y)) continue
      if (bos(m)) alaniYaz(hedef, alan, y)
      else sor(`${kod}:${alan}`, `${baslik} · ${alanAdi}`, m, y, alan, [{ yol: [...yol, alan], deger: y }])
    }
  }

  // Satırlar anahtarlarına göre eşlenir; aynı anahtar birden çoksa sırayla. Programda olmayan satır sona eklenir.
  const satirlariKarsilastir = <T extends object>(hedef: T[], kaynak: T[], anahtar: (s: T) => string, alanlar: Alanlar, yol: Yol, baslik: (s: T) => string, ek?: (h: T, k: T, yol: Yol, kod: string) => void) => {
    const kullanilan = new Set<number>()
    const mevcutSayisi = hedef.length
    for (const k of kaynak) {
      const i = hedef.findIndex((h, n) => n < mevcutSayisi && !kullanilan.has(n) && anahtar(h) === anahtar(k))
      if (i < 0) { hedef.push(structuredClone(k)); continue }
      kullanilan.add(i)
      const kod = `${yol.join('.')}:${anahtar(k)}#${i}`
      alanlariKarsilastir(hedef[i] as Satir, k as Satir, alanlar, [...yol, i], baslik(k), kod)
      ek?.(hedef[i]!, k, [...yol, i], kod)
    }
  }

  alanlariKarsilastir(sonuc.genel as unknown as Satir, yeni.genel as unknown as Satir, [['projeKodu', 'Proje kodu'], ['doz', 'Doz'], ['farmasotikForm', 'Farmasötik form'], ['baslangicTarihi', 'Proje başlangıç tarihi'], ['hedefBitisTarihi', 'Hedef bitiş tarihi']], ['genel'], 'Genel proje bilgileri', 'genel')
  if (bos(sonuc.genel.urunAdi)) sonuc.genel.urunAdi = yeni.genel.urunAdi
  sorumlulariKarsilastir(sonuc.genel.projeSorumlulari, yeni.genel.projeSorumlulari, ['genel', 'projeSorumlulari'], 'Proje sorumluları', 'genel')
  alanlariKarsilastir(sonuc.etkinMadde as unknown as Satir, yeni.etkinMadde as unknown as Satir, [['api', 'API adı'], ['formu', 'API formu'], ['bcs', 'BCS sınıfı'], ['hedefPsd', 'Hedef PSD']], ['etkinMadde'], 'Etkin madde', 'etkinMadde')
  alanlariKarsilastir(sonuc.formulasyon as unknown as Satir, yeni.formulasyon as unknown as Satir, [['uretimYontemi', 'Üretim yöntemi'], ['uretimFormati', 'Üretim formatı'], ['projeDurumu', 'Durum açıklaması (Formülasyon)']], ['formulasyon'], 'Formülasyon', 'formulasyon')

  satirlariKarsilastir(sonuc.patentler, yeni.patentler, (s) => `${s.tur}|${ad(s.ad)}`, [['talepTarihi', 'Talep tarihi'], ['cevapTarihi', 'Cevaplanma tarihi'], ['incelemeDurumu', 'İnceleme durumu']], ['patentler'], (s) => `Patent · ${s.ad ?? s.tur}`)
  satirlariKarsilastir(sonuc.kaynaklar, yeni.kaynaklar, (s) => `${ad(s.apiUreticisi)}|${ad(s.ilgiliUrun)}|${ad(s.kaynak)}`, [['mensei', 'Menşei'], ['durum', 'Durum / açıklama']], ['kaynaklar'], (s) => `Kaynak · ${s.apiUreticisi ?? s.ilgiliUrun ?? s.kaynak ?? ''}`)
  satirlariKarsilastir(sonuc.referansUrunler, yeni.referansUrunler, (s) => ad(s.ad), SIPARIS_ALANLARI.slice(1), ['referansUrunler'], (s) => `Referans ürün · ${s.ad}`)
  satirlariKarsilastir(sonuc.siparisler, yeni.siparisler, (s) => ad(s.ad), SIPARIS_ALANLARI, ['siparisler'], (s) => `Tedarik · ${s.ad}`)
  satirlariKarsilastir(sonuc.menseiKartlari, yeni.menseiKartlari, (s) => ad(s.uretici), [['dmf', 'DMF'], ['cep', 'CEP'], ['gelisTarihi', 'Geliş tarihi']], ['menseiKartlari'], (s) => `DMF / CEP · ${s.uretici ?? ''}`, (h, k, yol) =>
    satirlariKarsilastir(h.lotlar, k.lotlar, (l) => ad(l.lot), [['miktar', 'Miktar'], ['gelisTarihi', 'Geliş tarihi'], ['skt', 'SKT'], ['d10', 'D10'], ['d50', 'D50'], ['d90', 'D90'], ['kaliteDegerlendirmesi', 'Kalite değerlendirmesi']], [...yol, 'lotlar'], (l) => `${k.uretici ?? ''} · Lot ${l.lot ?? '—'}`)
  )
  satirlariKarsilastir(sonuc.gorevler, yeni.gorevler, (g) => ad(g.ad), [['planlananBaslangic', 'Planlanan başlangıç'], ['planlananSure', 'Planlanan süre'], ['planlananBitis', 'Planlanan bitiş'], ['gerceklesenBaslangic', 'Gerçekleşen başlangıç'], ['aciklama', 'Açıklama']], ['gorevler'], (g) => `Görev · ${g.ad}`, (h, k, yol, kod) => {
    sorumlulariKarsilastir(h.sorumlular, k.sorumlular, [...yol, 'sorumlular'], `Görev · ${k.ad}`, kod)
    // Durum ve gerçekleşen bitiş birlikte değişir. Dosyadaki "Başlamadı" bilgi değildir, karşılaştırılmaz.
    if (k.durum !== 'Başlamadı' && k.durum !== h.durum) {
      sor(`${kod}:durum`, `Görev · ${k.ad} · Durum`, h.durum, k.durum, 'durum', [{ yol: [...yol, 'durum'], deger: k.durum }, { yol: [...yol, 'gerceklesenBitis'], deger: k.gerceklesenBitis }])
    } else if (k.durum === 'Tamamlandı') alanlariKarsilastir(h as unknown as Satir, k as unknown as Satir, [['gerceklesenBitis', 'Gerçekleşen bitiş']], yol, `Görev · ${k.ad}`, kod)
  })

  // Sorumlular role göre karşılaştırılır (programda her rolün kendi alanı vardır).
  function sorumlulariKarsilastir(hedef: AktarimSorumlu[], kaynak: AktarimSorumlu[], yol: Yol, baslik: string, kod: string): void {
    for (const rol of KISI_ROLLERI) {
      const m = hedef.filter((s) => s.rol === rol), y = kaynak.filter((s) => s.rol === rol)
      const kume = (l: AktarimSorumlu[]) => l.map((s) => adAnahtari(s.ad)).sort().join('|')
      if (y.length === 0 || kume(m) === kume(y)) continue
      if (m.length === 0) hedef.push(...structuredClone(y))
      else sor(`${kod}:${rol}`, `${baslik} · ${rol}`, m, y, rol, [{ yol, deger: y, rol }])
    }
  }

  for (const n of yeni.notlar) if (!sonuc.notlar.some((x) => x.baslik === n.baslik && x.metin === n.metin)) sonuc.notlar.push({ ...n })
  return sonuc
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
