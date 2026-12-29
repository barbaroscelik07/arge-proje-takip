import { KISI_ROLLERI } from '../../../veri/src/index.js'
import type { AktarimMenseiKarti, AktarimProjesi, AktarimSorumlu, AktarimSorusu } from './model.js'
import { kartaKat, URETICI_BELIRTILMEMIS } from './genel.js'
import { gorevYorumla } from './gorev.js'
import { alaniYaz, varOlanaEkle } from './karsilastir.js'
import { adAnahtari } from './malzeme.js'
import { ayniUreticiler } from './ureticiler.js'
import { degerYazisi, sayiOku } from './yardimci.js'
import { notlariYerlestir, tuzAdlariniYaz, ureticiNotlariniTasi, yerlesenler } from './yerler.js'

// F3-11: Önizleme verisi (TASARIM "Excel'den aktarma ekranları", 2. Önizleme). Hiçbir şey yazılmaz; cevaplar modele
// işlenir ve programın yazacağı son hal döner.

export interface SoruCevabi {
  secenek: string // seçeneğin kimliği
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
  const onerilen = { secenek: soru.onerilen }
  const c = cevaplar[soru.kod]
  const secenek = soru.secenekler.find((s) => s.kimlik === c?.secenek)
  if (!c || !secenek) return onerilen
  if (!secenek.yazi) return { secenek: c.secenek }
  const yazi = c.yazi?.trim() ?? ''
  if (yazi === '' || (secenek.yazi.tur === 'yuzde' && yuzdeYazisi(yazi) === null)) return onerilen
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
    for (const secenek of soru.secenekler) {
      if (secenek.kimlik !== c.secenek) {
        if (secenek.not) p.notlar.push({ ...secenek.not, kaynak: soru.kaynak })
        continue
      }
      for (const d of secenek.degisiklikler ?? []) degistir(p, d.yol, d.deger, d.rol)
      if (secenek.yazi?.tur === 'uretici') yeniAdlar.push({ kart: p.menseiKartlari[secenek.yazi.kart]!, ad: c.yazi! })
      if (secenek.yazi?.tur === 'yuzde') Object.assign(p.gorevler[secenek.yazi.gorev]!, gorevYorumla(secenek.yazi.temel, yuzdeYazisi(c.yazi!)))
    }
  }
  // Üretici adı yazılınca o ada ait kart zaten varsa iki kart birleşir. Sıra numaraları kullanıldığı için en son yapılır.
  const adsizlar = p.menseiKartlari.filter((k) => k.uretici === URETICI_BELIRTILMEMIS).length
  for (const { kart, ad } of yeniAdlar) {
    ureticiNotlariniTasi(p.notlar, [URETICI_BELIRTILMEMIS], adsizlar === 1 ? ad : null) // birden çoksa not hangisinin, bilinemez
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
// "Aynı üretici mi?" soruları, en son programdakiyle karşılaştırma soruları işlenir. Her cevap değişikliğinde yeniden çağrılır.
export function onizlemeHazirla(dosyadaki: AktarimProjesi, cevaplar: Cevaplar = {}, mevcut: AktarimProjesi | null = null): AktarimOnizlemesi {
  const ureticiler = ayniUreticiler(cevaplariIsle(dosyadaki, cevaplar), (soru) => gecerliCevap(soru, cevaplar).secenek === 'evet', mevcut)
  let proje = cevaplariIsle(ureticiler.proje, cevaplar)
  const dosyadakiApi = proje.etkinMadde.api
  let sorular = [...dosyadaki.sorular, ...ureticiler.ciftSorulari, ...ureticiler.proje.sorular]
  if (mevcut) {
    const birlesik = varOlanaEkle(proje, mevcut)
    sorular = [...sorular, ...birlesik.sorular]
    proje = cevaplariIsle(birlesik, cevaplar)
  }
  tuzAdlariniYaz(proje, dosyadakiApi)
  proje = notlariYerlestir(proje)
  return { proje: { ...proje, sorular: [] }, sorular: sorular.map((s) => ({ ...s, cevap: gecerliCevap(s, cevaplar) })), bolumler: aktarilacakBilgiler(proje) }
}

// "Aktar"a basınca: kullanıcının açıp bakmadığı projelerde soru varsa onay metni; yoksa null.
export function aktarimOnayi(projeler: ReadonlyArray<{ soruSayisi: number; bakildi: boolean }>): string | null {
  const n = projeler.reduce((t, p) => t + (p.bakildi ? 0 : p.soruSayisi), 0)
  return n > 0 ? `${n} soruda önerilen seçenek kullanılacak.` : null
}

// "Aktarılacak bilgiler": bölüm bölüm salt okunur alanlar ve tablo; adlar, sıra ve özetler onaylı çizimdeki gibidir.
// Boş bölüm ve boş alan gösterilmez.
export interface OnizlemeBolumu {
  ad: string
  ozet: string // ör. "28 satır"
  alanlar: Array<{ ad: string; deger: string }>
  sutunlar: string[]
  satirlar: string[][]
}

type Sutun<T> = [ad: string, deger: (s: T) => unknown, alan?: string]

const kutuOzeti = (adlar: string[]): string => (adlar.length === 1 ? `${adlar[0]} kutusuna` : `${adlar.join(', ')} kutularına`)

function aktarilacakBilgiler(p: AktarimProjesi): OnizlemeBolumu[] {
  const kisiler = (l: AktarimSorumlu[]) => l.map((s) => s.ad).join(', ')
  const alanlar = (l: Array<[string, unknown, string?]>) => l.map(([ad, v, alan]) => ({ ad, deger: degerYazisi(v, alan) })).filter((x) => x.deger !== '')
  const tablo = <T>(satirlar: T[], sutunlar: Sutun<T>[]) => ({ sutunlar: sutunlar.map(([ad]) => ad), satirlar: satirlar.map((s) => sutunlar.map(([, f, alan]) => degerYazisi(f(s), alan))) })
  const alanli = (ad: string, l: Array<[string, unknown, string?]>, ozet?: string): OnizlemeBolumu => ({ ad, ozet: ozet ?? `${alanlar(l).length} alan`, alanlar: alanlar(l), sutunlar: [], satirlar: [] })
  const tablolu = <T>(ad: string, satirlar: T[], sutunlar: Sutun<T>[], ozet = `${satirlar.length} satır`): OnizlemeBolumu => ({ ad, ozet, alanlar: [], ...tablo(satirlar, sutunlar) })
  const g = p.genel, e = p.etkinMadde, y = yerlesenler(p), zatenVar = p.zatenVar ?? []
  const lotlar = p.menseiKartlari.flatMap((k) => k.lotlar.map((l) => ({ ...l, uretici: k.uretici })))
  const durumSayisi = (durum: string) => p.gorevler.filter((x) => x.durum === durum).length
  const siparisVar = p.referansUrunler.filter((s) => s.siparisTarihi !== null || s.gelisTarihi !== null).length
  const etkin: OnizlemeBolumu = {
    ad: 'Etkin madde',
    ozet: [e.api !== null ? '1 etkin madde' : null, `${p.menseiKartlari.length} menşei`, `${lotlar.length} lot`].filter((x) => x !== null).join(' · '),
    alanlar: alanlar([['API adı', e.api], ['API formu', e.formu], ['BCS sınıfı', e.bcs], ['Hedef PSD', e.hedefPsd], ...y.metinler.map((m): [string, unknown] => [m.ad, m.yazi])]),
    ...tablo(lotlar, [['Üretici', (s) => s.uretici], ['Lot', (s) => s.lot], ['Miktar', (s) => s.miktar], ['Geliş tarihi', (s) => s.gelisTarihi, 'gelisTarihi'], ['SKT', (s) => s.skt, 'skt'], ['D10', (s) => s.d10], ['D50', (s) => s.d50], ['D90', (s) => s.d90], ['Kalite değerlendirmesi', (s) => s.kaliteDegerlendirmesi]])
  }
  return [
    alanli('Genel proje bilgileri', [['Ürün adı', g.urunAdi], ['Proje kodu', g.projeKodu], ['Doz', g.doz], ['Farmasötik form', g.farmasotikForm], ['Proje başlangıç tarihi', g.baslangicTarihi, 'baslangicTarihi'], ['Hedef bitiş tarihi', g.hedefBitisTarihi, 'hedefBitisTarihi']]),
    alanli('Proje sorumluları', KISI_ROLLERI.map((rol) => [rol, kisiler(g.projeSorumlulari.filter((s) => s.rol === rol))]), `${g.projeSorumlulari.length} kişi`),
    tablolu('Referans ürün', p.referansUrunler, [['Referans ürün', (s) => s.ad], ['Sipariş tarihi', (s) => s.siparisTarihi, 'siparisTarihi'], ['Geliş tarihi', (s) => s.gelisTarihi, 'gelisTarihi'], ['SKT', (s) => s.skt, 'skt'], ['Durum', (s) => s.durum], ['Açıklama', (s) => s.aciklama]], [`${p.referansUrunler.length} ürün`, siparisVar > 0 ? `${siparisVar} sipariş` : null].filter((x) => x !== null).join(', ')),
    tablolu('Patent', p.patentler, [['Patent türü', (s) => s.tur], ['Patent no', (s) => s.ad], ['Talep tarihi', (s) => s.talepTarihi, 'talepTarihi'], ['Cevaplanma tarihi', (s) => s.cevapTarihi, 'cevapTarihi'], ['İnceleme durumu', (s) => s.incelemeDurumu]]),
    tablolu('DMF / CEP', p.menseiKartlari, [['Üretici', (s) => s.uretici], ['DMF', (s) => s.dmf], ['CEP', (s) => s.cep], ['Geliş tarihi', (s) => s.gelisTarihi, 'gelisTarihi'], ...(y.degerlendirmeVar ? [['Değerlendirme', y.degerlendirme] as Sutun<AktarimMenseiKarti>] : [])], `${p.menseiKartlari.length} üretici`),
    tablolu('GRLS ve alternatif kaynaklar', p.kaynaklar, [['API üreticisi', (s) => s.apiUreticisi], ['Menşei', (s) => s.mensei], ['İlgili ürün', (s) => s.ilgiliUrun], ['Kaynak', (s) => s.kaynak], ['Durum / açıklama', (s) => s.durum]]),
    alanli('Formülasyon ve üretim', [['Üretim yöntemi', p.formulasyon.uretimYontemi], ['Üretim formatı', p.formulasyon.uretimFormati]]),
    etkin,
    tablolu('Tedarik', p.siparisler, [['Kategori', (s) => s.kategori], ['Malzeme / madde', (s) => s.ad], ['Miktar', (s) => s.miktar], ['Sipariş tarihi', (s) => s.siparisTarihi, 'siparisTarihi'], ['Geliş tarihi', (s) => s.gelisTarihi, 'gelisTarihi'], ['Açıklama', (s) => s.aciklama]]),
    tablolu('Görevler', p.gorevler, [['No', (s) => s.no], ['Görev', (s) => s.ad], ['Durum', (s) => s.durum], ['Sorumlu', (s) => kisiler(s.sorumlular)], ['Planlanan başlangıç', (s) => s.planlananBaslangic, 'planlananBaslangic'], ['Süre (gün)', (s) => s.planlananSure], ['Planlanan bitiş', (s) => s.planlananBitis, 'planlananBitis'], ['Gerçekleşen başlangıç', (s) => s.gerceklesenBaslangic, 'gerceklesenBaslangic'], ['Gerçekleşen bitiş', (s) => s.gerceklesenBitis, 'gerceklesenBitis'], ['Açıklama', (s) => s.aciklama]], `${p.gorevler.length} görev · ${durumSayisi('Tamamlandı')} tamamlandı · ${durumSayisi('Devam ediyor')} devam ediyor`),
    alanli('Durum açıklaması', [['Formülasyon', p.formulasyon.projeDurumu], ...y.kutular.map((k): [string, unknown] => [k.ad, k.yazi])], kutuOzeti([...(p.formulasyon.projeDurumu === null ? [] : ['Formülasyon']), ...y.kutular.map((k) => k.ad)])),
    tablolu(`Programda zaten olduğu için alınmayacak (${zatenVar.length})`, zatenVar, [['Bilgi', (n) => n.baslik], ['Dosyadaki yazı', (n) => n.metin]], '')
  ].filter((b) => b.alanlar.length > 0 || b.satirlar.length > 0)
}
