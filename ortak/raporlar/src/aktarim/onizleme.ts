import type { AktarimMenseiKarti, AktarimProjesi, AktarimSiparis, AktarimSorumlu, AktarimSorusu } from './model.js'
import { kartaKat } from './genel.js'
import { gorevYorumla } from './gorev.js'
import { alaniYaz, varOlanaEkle } from './karsilastir.js'
import { adAnahtari } from './malzeme.js'
import { degerYazisi, sayiOku } from './yardimci.js'

// F3-11: Önizleme verisi (TASARIM "Excel'den aktarma ekranları", 2. Önizleme). Hiçbir şey yazılmaz; cevaplar modele
// işlenir ve programın yazacağı son hal döner.

export interface SoruCevabi {
  secenek: string
  yazi?: string // yalnızca yazı isteyen seçenekte
}

export interface OnizlemeSorusu extends AktarimSorusu {
  cevap: SoruCevabi // geçerli seçenek: kullanıcının cevabı ya da önerilen
}

export interface AktarimOnizlemesi {
  proje: AktarimProjesi // cevaplar işlenmiş son hal; aktarımda bu yazılır
  sorular: OnizlemeSorusu[]
  bolumler: OnizlemeBolumu[] // "Aktarılacak bilgiler"
}

export type Cevaplar = Readonly<Record<string, SoruCevabi>>

// Cevap yoksa, seçenek listede değilse ya da yazı boş veya geçersizse önerilen seçenek geçerlidir.
function gecerliCevap(soru: AktarimSorusu, cevaplar: Cevaplar): SoruCevabi {
  const onerilen = { secenek: soru.onerilen ?? soru.secenekler[0] ?? '' }
  const c = cevaplar[soru.kod]
  if (!c || !soru.secenekler.includes(c.secenek)) return onerilen
  if (soru.yazi?.secenek !== c.secenek) return { secenek: c.secenek }
  const yazi = c.yazi?.trim() ?? ''
  if (yazi === '' || (soru.yazi.tur === 'yuzde' && yuzdeYazisi(yazi) === null)) return onerilen
  return { secenek: c.secenek, yazi }
}

const yuzdeYazisi = (yazi: string): number | null => {
  const n = sayiOku(yazi.replace('%', '').trim())
  return n !== null && n >= 0 && n <= 100 ? n : null
}

// Cevapları modele işler; girdi değişmez. Seçilmeyen değerler notlara yazılır.
export function cevaplariIsle(kaynak: AktarimProjesi, cevaplar: Cevaplar = {}): AktarimProjesi {
  const p = structuredClone(kaynak)
  const yeniAdlar: Array<{ kart: AktarimMenseiKarti; ad: string }> = []
  for (const soru of p.sorular) {
    const c = gecerliCevap(soru, cevaplar)
    const secilen = soru.secenekler.indexOf(c.secenek)
    for (const d of soru.degisiklikler?.[secilen] ?? []) degistir(p, d.yol, d.deger, d.rol)
    if (soru.yazi && c.yazi !== undefined) {
      if (soru.yazi.tur === 'uretici') yeniAdlar.push({ kart: p.menseiKartlari[soru.yazi.kart]!, ad: c.yazi })
      else Object.assign(p.gorevler[soru.yazi.gorev]!, gorevYorumla(soru.yazi.temel, yuzdeYazisi(c.yazi)))
    }
    if (soru.notBasligi !== undefined) soru.secenekler.forEach((s, i) => i !== secilen && p.notlar.push({ baslik: `${soru.notBasligi} (seçilmeyen)`, metin: s, kaynak: soru.kaynak }))
  }
  // Üretici adı yazılınca o ada ait kart zaten varsa iki kart birleşir. Sıra numaraları kullanıldığı için en son yapılır.
  for (const { kart, ad } of yeniAdlar) {
    kart.uretici = ad
    kart.lotlar.forEach((l) => (l.uretici = ad))
    const oteki = p.menseiKartlari.find((k) => k !== kart && k.uretici !== null && adAnahtari(k.uretici) === adAnahtari(ad))
    if (!oteki) continue
    p.notlar.push(...kartaKat(oteki, kart, p.kaynakSayfa))
    p.menseiKartlari = p.menseiKartlari.filter((k) => k !== kart)
  }
  return p
}

function degistir(p: AktarimProjesi, yol: Array<string | number>, deger: unknown, rol?: string): void {
  let hedef = p as unknown as Record<string, unknown>
  for (const adim of rol === undefined ? yol.slice(0, -1) : yol) hedef = hedef[adim] as Record<string, unknown>
  if (rol === undefined) return alaniYaz(hedef, String(yol.at(-1)), deger)
  const liste = hedef as unknown as AktarimSorumlu[]
  liste.splice(0, liste.length, ...liste.filter((s) => s.rol !== rol), ...(structuredClone(deger) as AktarimSorumlu[]))
}

// Dosyadan kurulan projenin önizlemesi. mevcut verilirse "Var olan projeye ekle": önce dosyanın kendi soruları, sonra
// programdakiyle karşılaştırma soruları işlenir. Her cevap değişikliğinde yeniden çağrılır.
export function onizlemeHazirla(dosyadaki: AktarimProjesi, cevaplar: Cevaplar = {}, mevcut: AktarimProjesi | null = null): AktarimOnizlemesi {
  let proje = cevaplariIsle(dosyadaki, cevaplar)
  let sorular = dosyadaki.sorular
  if (mevcut) {
    const birlesik = varOlanaEkle(proje, mevcut)
    sorular = [...sorular, ...birlesik.sorular]
    proje = cevaplariIsle(birlesik, cevaplar)
  }
  return { proje: { ...proje, sorular: [] }, sorular: sorular.map((s) => ({ ...s, cevap: gecerliCevap(s, cevaplar) })), bolumler: aktarilacakBilgiler(proje) }
}

// "Aktar"a basınca: kullanıcının açıp bakmadığı projelerde soru varsa onay metni; yoksa null.
export function aktarimOnayi(projeler: ReadonlyArray<{ soruSayisi: number; bakildi: boolean }>): string | null {
  const n = projeler.reduce((t, p) => t + (p.bakildi ? 0 : p.soruSayisi), 0)
  return n > 0 ? `${n} soruda önerilen seçenek kullanılacak.` : null
}

// "Aktarılacak bilgiler": bölüm bölüm salt okunur alanlar ya da tablo. Boş bölüm ve boş alan gösterilmez.
export interface OnizlemeBolumu {
  ad: string
  alanlar: Array<{ ad: string; deger: string }>
  sutunlar: string[]
  satirlar: string[][]
}

function aktarilacakBilgiler(p: AktarimProjesi): OnizlemeBolumu[] {
  const kisiler = (l: AktarimSorumlu[]) => l.map((s) => s.ad).join(', ')
  const alanli = (ad: string, alanlar: Array<[string, unknown, string?]>): OnizlemeBolumu => ({ ad, alanlar: alanlar.map(([a, v, tur]) => ({ ad: a, deger: degerYazisi(v, tur) })).filter((x) => x.deger !== ''), sutunlar: [], satirlar: [] })
  const tablolu = <T>(ad: string, satirlar: T[], sutunlar: Array<[string, (s: T) => unknown, string?]>): OnizlemeBolumu => ({ ad, alanlar: [], sutunlar: sutunlar.map(([a]) => a), satirlar: satirlar.map((s) => sutunlar.map(([, f, tur]) => degerYazisi(f(s), tur))) })
  const siparis: Array<[string, (s: AktarimSiparis) => unknown, string?]> = [['Miktar', (s) => s.miktar], ['Sipariş tarihi', (s) => s.siparisTarihi, 'siparisTarihi'], ['Geliş tarihi', (s) => s.gelisTarihi, 'gelisTarihi'], ['SKT', (s) => s.skt, 'skt'], ['Durum', (s) => s.durum], ['Açıklama', (s) => s.aciklama]]
  const g = p.genel, e = p.etkinMadde
  return [
    alanli('Genel proje bilgileri', [['Ürün adı', g.urunAdi], ['Proje kodu', g.projeKodu], ['Doz', g.doz], ['Farmasötik form', g.farmasotikForm], ['Proje başlangıç tarihi', g.baslangicTarihi, 'baslangicTarihi'], ['Hedef bitiş tarihi', g.hedefBitisTarihi, 'hedefBitisTarihi']]),
    alanli('Proje sorumluları', (['Formülasyon sorumlusu', 'Analitik sorumlusu', 'Analist'] as const).map((rol) => [rol, kisiler(g.projeSorumlulari.filter((s) => s.rol === rol))])),
    tablolu('Referans ürün bilgileri', p.referansUrunler, [['Referans ürün', (s) => s.ad], ...siparis]),
    tablolu('Patent bilgileri', p.patentler, [['Patent türü', (s) => s.tur], ['Patent no', (s) => s.ad], ['Talep tarihi', (s) => s.talepTarihi, 'talepTarihi'], ['Cevaplanma tarihi', (s) => s.cevapTarihi, 'cevapTarihi'], ['İnceleme durumu', (s) => s.incelemeDurumu]]),
    tablolu('DMF / CEP bilgileri', p.menseiKartlari, [['Üretici', (s) => s.uretici], ['DMF', (s) => s.dmf], ['CEP', (s) => s.cep], ['Geliş tarihi', (s) => s.gelisTarihi, 'gelisTarihi']]),
    tablolu('GRLS ve alternatif kaynaklar', p.kaynaklar, [['API üreticisi', (s) => s.apiUreticisi], ['Menşei', (s) => s.mensei], ['İlgili ürün', (s) => s.ilgiliUrun], ['Kaynak', (s) => s.kaynak], ['Durum / açıklama', (s) => s.durum]]),
    alanli('Formülasyon ve üretim', [['Üretim yöntemi', p.formulasyon.uretimYontemi], ['Üretim formatı', p.formulasyon.uretimFormati]]),
    alanli('Durum açıklaması', [['Formülasyon', p.formulasyon.projeDurumu]]),
    alanli('Etkin madde', [['API adı', e.api], ['API formu', e.formu], ['BCS sınıfı', e.bcs], ['Hedef PSD', e.hedefPsd]]),
    tablolu('Etkin madde lotları', p.menseiKartlari.flatMap((k) => k.lotlar.map((l) => ({ ...l, uretici: k.uretici }))), [['Üretici', (s) => s.uretici], ['Lot', (s) => s.lot], ['Miktar', (s) => s.miktar], ['Geliş tarihi', (s) => s.gelisTarihi, 'gelisTarihi'], ['SKT', (s) => s.skt, 'skt'], ['D10', (s) => s.d10], ['D50', (s) => s.d50], ['D90', (s) => s.d90], ['Kalite değerlendirmesi', (s) => s.kaliteDegerlendirmesi]]),
    tablolu('Görevler', p.gorevler, [['No', (s) => s.no], ['Görev', (s) => s.ad], ['Durum', (s) => s.durum], ['Sorumlu', (s) => kisiler(s.sorumlular)], ['Planlanan başlangıç', (s) => s.planlananBaslangic, 'planlananBaslangic'], ['Süre (gün)', (s) => s.planlananSure], ['Planlanan bitiş', (s) => s.planlananBitis, 'planlananBitis'], ['Gerçekleşen başlangıç', (s) => s.gerceklesenBaslangic, 'gerceklesenBaslangic'], ['Gerçekleşen bitiş', (s) => s.gerceklesenBitis, 'gerceklesenBitis'], ['Açıklama', (s) => s.aciklama]]),
    tablolu('Tedarik', p.siparisler, [['Kategori', (s) => s.kategori], ['Malzeme / madde', (s) => s.ad], ...siparis])
  ].filter((b) => b.alanlar.length > 0 || b.satirlar.length > 0)
}
