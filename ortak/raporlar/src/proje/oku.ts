import { readFile } from 'node:fs/promises'
import ExcelJS from 'exceljs'
import { bilgiAlaniDegeri, bilgiBolumleriniOku, bilgiDegeriGecerli, etkinMaddeSekmesi, GOREV_DURUMLARI, siraliGorevler, type ProjeBilgiAlani } from '../../../veri/src/index.js'
import { adAnahtari } from '../aktarim/malzeme.js'
import { PROJE_DURUM_SIRASI } from '../durum/veri.js'
import { tabloBolumu, yerler, yerYazisi, type HucreYeri } from './adlar.js'
import type { HucreTuru } from './deger.js'
import { GOREV_SUTUNLARI, GOREVLER_SAYFASI } from './gorevler.js'
import { IZGARA, KART_KIMLIK_SUTUNU, KART_SAYFASI } from './kart.js'
import { ayniDeger, bosHucre, hamHucre, hucreDegeri, hucreYazisi, type HamHucre } from './okumaDegerleri.js'
import { BICIM_SURUMU, PROGRAM_SAYFASI, type HucreKaydi } from './program.js'
import { etkinMaddeKategorisi, siparisListeleri, TEDARIK_SUTUNLARI } from './tedarik.js'

// F5-43: Programdan alınıp Excel'de değiştirilmiş Proje Raporu'nun okunması (E 9, 11–13, 16, 21–23). Dosya değiştirilmez.
// Sonuç, raporun alındığı andaki değerlerden farklı olan her şeydir: değişen hücreler, yeni ve silinen satırlar. Alınamayan
// hiçbir yazı sessizce kaybolmaz, uyarı olur.

export type RaporOkumasi =
  | { tur: 'degil' } // Proje Raporu değil
  | { tur: 'bilgiYok' } // Proje Raporu ama gizli bilgileri yok ya da bozuk (E 16)
  | { tur: 'rapor'; rapor: OkunanRapor }

export interface OkunanRapor {
  proje: string // ör. "P-0012"; ortak klasörün kimliğiyle birlikte anlamlıdır (E 20)
  klasorler: string[]
  raporZamani: string
  sonKayit: string | null // Excel'de son kaydedildiği an
  ad: string // ürün adı (Excel'deki)
  veriler: Record<string, unknown> // projenin raporun alındığı andaki bölümleri; dokümanlar ve Geçmiş yoktur (E 18)
  satirlar: string[] // raporda bulunan satırların kimlikleri
  degisenler: DegisenHucre[]
  yeniSatirlar: YeniSatir[]
  silinenler: SilinenSatir[]
  uyarilar: RaporUyarisi[]
}

export interface DegisenHucre { yer: HucreYeri; yol: string; tur: HucreTuru; ilk: unknown; deger: unknown }
// tablo: "gorevler", "tedarik", "lot" ya da "<bölüm>/<tablo>" (ör. "patent/patentler").
export interface YeniSatir {
  kod: string // dosyadaki yeri; soruların ve öncüllerin başvurusu
  tablo: string
  bolum: string
  ad: string // yazılmamışsa ''
  degerler: YeniDeger[] // yalnızca dolu bilgiler
  grup?: { kimlik: string | null; ad: string } // yeni görev; kimlik null: projede grup yok, bu adla açılır (E 22)
  no?: number | null // yeni görevin Excel'deki numarası
  etkinMadde?: string // yeni etkin madde siparişi (E 23)
  uretici?: string | null
}
export const yeniSatirAdi = (y: Pick<YeniSatir, 'ad'>): string => y.ad || 'Yeni satır'
export interface YeniDeger { alan: string; ad: string; tur: HucreTuru; deger: unknown } // alan: satırın içindeki yeri, ör. "dmf/belge_no"
export interface SilinenSatir { satir: string; yol: string; yer: HucreYeri }
export interface RaporUyarisi { tur: 'okunamadi' | 'hesaplanan' | 'yeriYok' | 'silinmis' | 'sayfa' | 'bilgi'; metin: string }
// Öncülün değeri: programdaki görev ya da dosyadaki yeni satır.
export type OnculBagi = { gorev: string } | { yeni: string }

const TIRNAK = (s: string): string => `"${s}"`
const HESAP_SAYFASI = 'Hesap'

export async function projeRaporuOku(dosya: string | Uint8Array): Promise<RaporOkumasi> {
  const kitap = new ExcelJS.Workbook()
  await kitap.xlsx.load((typeof dosya === 'string' ? await readFile(dosya) : Buffer.from(dosya)) as unknown as ArrayBuffer)
  const gizli = gizliSayfa(kitap)
  if (gizli === null) return { tur: raporaBenziyor(kitap) ? 'bilgiYok' : 'degil' }
  const son = kitap.modified
  return { tur: 'rapor', rapor: new Okuyucu(kitap, gizli).oku(son instanceof Date && !Number.isNaN(son.getTime()) ? son.toISOString() : null) }
}

// ---------------------------------------------------------------- gizli sayfa

interface GizliBilgi { klasorler: string[]; proje: string; zaman: string; veriler: Record<string, unknown>; kayitlar: HucreKaydi[] }

function gizliSayfa(kitap: ExcelJS.Workbook): GizliBilgi | null {
  const ws = kitap.getWorksheet(PROGRAM_SAYFASI)
  if (ws === undefined) return null
  const yazi = (r: number, c: number): string => { const { v } = hamHucre(ws.getCell(r, c)); return v === null ? '' : String(v) }
  const json = (r: number, c: number): unknown => { let s = ''; for (let i = c; yazi(r, i) !== ''; i++) s += yazi(r, i); return JSON.parse(s) }
  try {
    if (yazi(1, 1) !== 'Biçim sürümü' || Number(yazi(1, 2)) !== BICIM_SURUMU) return null
    const kayitlar: HucreKaydi[] = []
    for (let r = 8; yazi(r, 1) !== ''; r++) {
      kayitlar.push({ sayfa: yazi(r, 1), satir: yazi(r, 2), sutun: Number(yazi(r, 3)), baslik: yazi(r, 4), tur: yazi(r, 5) as HucreKaydi['tur'], yol: yazi(r, 6), hesap: yazi(r, 7) === 'evet', ilk: json(r, 8) })
    }
    const [klasorler, veriler, proje] = [json(2, 2), json(5, 2), yazi(3, 2)]
    if (!Array.isArray(klasorler) || typeof veriler !== 'object' || veriler === null || proje === '' || kayitlar.length === 0) return null
    return { klasorler: klasorler.map(String), proje, zaman: yazi(4, 2), veriler: veriler as Record<string, unknown>, kayitlar }
  } catch {
    return null
  }
}

// Gizli bilgisi olmayan dosya Proje Raporu muydu: bandındaki yazıdan ya da satır kimliklerinden.
function raporaBenziyor(kitap: ExcelJS.Workbook): boolean {
  if (kitap.getWorksheet(PROGRAM_SAYFASI) !== undefined && kitap.getWorksheet(HESAP_SAYFASI) !== undefined) return true
  return kitap.worksheets.some((ws) => {
    for (let c = 1; c <= Math.min(ws.columnCount, 60); c++) if (/^Proje Raporu · /.test(String(hamHucre(ws.getCell(2, c)).v ?? ''))) return true
    return false
  })
}

// Elle yazılmış değer: öncülden hesaplanan başlangıcın (gri) elle yazılmışı yoktur.
export const elleDeger = (k: Pick<HucreKaydi, 'hesap' | 'ilk'>): unknown => (k.hesap ? null : k.ilk)
export const satirKoku = (satir: string): string => satir.replace(/#\d+$/, '') // bölünen tablonun ikinci parçası "#2" ile biter
const duzenlenen = (k: HucreKaydi): k is HucreKaydi & { tur: HucreTuru } => k.tur !== 'gri'
// Satırın bulunduğu tablo; tabloda değilse (alanlar) null.
function tabloAnahtari(satir: string): { tablo: string; parca: number } | null {
  const parca = Number(/#(\d+)$/.exec(satir)?.[1] ?? 1)
  const [tur, ...kalan] = satirKoku(satir).split(':')
  const yol = kalan.join(':')
  if (tur === 'baslik' || tur === 'bos') return { tablo: yol, parca }
  if (tur === 'bilgi') return { tablo: yol.split('/').slice(0, -1).join('/'), parca }
  if (tur === 'lot' || tur === 'mensei') return { tablo: `lotlar/${yol.split('/')[0]!}`, parca }
  return tur === 'dok' ? { tablo: 'dokumanlar', parca } : null
}

// dolular: dosyada bilgi bulunan satırlar. Satır silinince sayfanın son satırı (1.048.576) boş olarak yazılabilir; aradaki
// satırlar tek tek dolaşılmaz.
interface Sayfa { ad: string; ws: ExcelJS.Worksheet; kimlikSutunu: number; satirlar: Map<string, number[]>; dolular: number[] }
interface ParcaSatiri { r: number; ad: string; degerler: YeniDeger[] }

class Okuyucu {
  private readonly uyarilar: RaporUyarisi[] = []
  private readonly degisenler: DegisenHucre[] = []
  private readonly yeniler: YeniSatir[] = []
  private readonly silinenler: SilinenSatir[] = []
  private readonly planHucreleri = new Set<string>() // Excel'de dolu olan başlangıç (hesaplanan dahil) ve süre hücreleri
  private readonly satirKayitlari = new Map<string, HucreKaydi[]>() // "sayfa|satır" → hücreleri
  private readonly yer: (k: Pick<HucreKaydi, 'satir' | 'yol' | 'baslik'>) => HucreYeri
  private readonly eskiRapor: boolean // 0.3.0: gri hücrelerin ilk değeri yazılmamış
  private readonly listeler: ReturnType<typeof siparisListeleri>
  private readonly alanTanimlari = new Map<string, Pick<ProjeBilgiAlani, 'tur' | 'zorunlu' | 'secenekler' | 'birimler'>>()

  constructor(private readonly kitap: ExcelJS.Workbook, private readonly gizli: GizliBilgi) {
    for (const k of gizli.kayitlar) {
      const a = `${k.sayfa}|${k.satir}`
      this.satirKayitlari.set(a, [...(this.satirKayitlari.get(a) ?? []), k])
    }
    this.yer = yerler(gizli.veriler)
    this.listeler = siparisListeleri(gizli.veriler)
    this.eskiRapor = !gizli.kayitlar.some((k) => k.tur === 'gri')
    for (const b of bilgiBolumleriniOku(gizli.veriler)) {
      const yol = `${b.dosya}/bilgiBolumleri/${b.kimlik}`
      for (const a of b.alanlar) this.alanTanimlari.set(`${yol}/alanlar/${a.kimlik}`, a)
      for (const t of b.tablolar) for (const s of t.sutunlar) this.alanTanimlari.set(`${yol}/tablolar/${t.kimlik}/${s.kimlik}`, s as unknown as ProjeBilgiAlani)
    }
  }

  oku(sonKayit: string | null): OkunanRapor {
    const kart = this.sayfa(KART_SAYFASI)
    if (kart !== null && this.kartDuzgun(kart)) {
      const sutun = (c: number): number => c
      this.bilinenSatirlar(kart, sutun)
      this.kartYenileri(kart)
      this.fazlaSutunlar(kart, 3)
    }
    const gorevler = this.sayfa(GOREVLER_SAYFASI)
    if (gorevler !== null) {
      const sutunlar = this.sutunlar(gorevler, GOREV_SUTUNLARI.map(([ad]) => ad), 'baslik:gorevler', 1)
      if (sutunlar !== null) {
        this.kimlikleriDuzelt(gorevler, sutunlar)
        const kopyalar = this.bilinenSatirlar(gorevler, sutunlar.yeri)
        this.yeniGorevler(gorevler, sutunlar, kopyalar)
        this.fazlaSutunlar(gorevler, sutunlar.ilkSatir - 1)
      }
    }
    const tedarik = this.sayfa('Tedarik')
    if (tedarik !== null) {
      const sutunlar = this.sutunlar(tedarik, TEDARIK_SUTUNLARI.map(([ad]) => ad), 'baslik:tedarik', 0)
      if (sutunlar !== null) {
        const kopyalar = this.bilinenSatirlar(tedarik, sutunlar.yeri)
        this.yeniSiparisler(tedarik, sutunlar, kopyalar)
        this.fazlaSutunlar(tedarik, sutunlar.ilkSatir - 1)
      }
    }
    this.lotSatirlari(kart, tedarik)
    this.onculler()
    this.bitisler()
    const { veriler, klasorler, proje, zaman } = this.gizli
    const urunAdi = this.degisenler.find((d) => d.yol.endsWith('/urun_adi/deger'))?.deger ?? bilgiAlaniDegeri(veriler['genel'], 'genel', 'urun_adi')
    return {
      proje, klasorler, raporZamani: zaman, sonKayit, ad: typeof urunAdi === 'string' ? urunAdi : '', veriler, satirlar: [...new Set(this.gizli.kayitlar.map((k) => satirKoku(k.satir)))].filter((s) => /^(?:gorev|ted|lot|mensei|bilgi):/.test(s)),
      degisenler: this.degisenler, yeniSatirlar: this.yeniler, silinenler: this.silinenler, uyarilar: this.uyarilar
    }
  }

  private uyar(tur: RaporUyarisi['tur'], metin: string): void { this.uyarilar.push({ tur, metin }) }

  // ---------------------------------------------------------------- sayfa ve sütunlar

  // Sayfa adıyla değil içindeki satır kimlikleriyle bulunur; adı değiştirilmiş olabilir.
  private sayfa(ad: string): Sayfa | null {
    const baskaSayfada = new Set(this.gizli.kayitlar.filter((k) => k.sayfa !== ad).map((k) => k.satir)) // lotlar iki sayfadadır
    const kimlikler = new Set(this.gizli.kayitlar.filter((k) => k.sayfa === ad && !baskaSayfada.has(k.satir)).map((k) => k.satir))
    let en: { ws: ExcelJS.Worksheet; c: number; sayi: number } | null = null
    for (const ws of this.kitap.worksheets) {
      if (ws.name === PROGRAM_SAYFASI || ws.name === HESAP_SAYFASI) continue
      const sayilar = new Map<number, number>()
      ws.eachRow((satir) => satir.eachCell((h, c) => { if (typeof h.value === 'string' && kimlikler.has(h.value)) sayilar.set(c, (sayilar.get(c) ?? 0) + 1) }))
      for (const [c, sayi] of sayilar) if (en === null || sayi > en.sayi || (sayi === en.sayi && ws.name === ad)) en = { ws, c, sayi }
    }
    if (en === null) {
      this.uyar('sayfa', this.kitap.getWorksheet(ad) === undefined ? `${ad} sayfası dosyada yok, okunmadı.` : `${ad} sayfasının gizli bilgileri silinmiş, okunmadı.`)
      return null
    }
    const satirlar = new Map<string, number[]>()
    const dolular: number[] = []
    en.ws.eachRow((_, r) => dolular.push(r))
    for (const r of dolular) {
      const { v } = hamHucre(en.ws.getCell(r, en.c))
      if (typeof v === 'string' && v !== '') satirlar.set(v, [...(satirlar.get(v) ?? []), r])
    }
    return { ad, ws: en.ws, kimlikSutunu: en.c, satirlar, dolular }
  }

  // Proje Kartı dar sütunlardan kuruludur: sütun eklenmiş ya da silinmişse hücrelerin yeri bilinemez (E 23).
  private kartDuzgun(s: Sayfa): boolean {
    const basliklar = this.gizli.kayitlar.filter((k) => k.sayfa === KART_SAYFASI && k.satir.startsWith('baslik:')).flatMap((k) => {
      const r = s.satirlar.get(k.satir)?.[0]
      return r === undefined ? [] : [adAnahtari(hucreYazisi(hamHucre(s.ws.getCell(r, k.sutun)))) === adAnahtari(k.baslik)]
    })
    if (s.kimlikSutunu === KART_KIMLIK_SUTUNU && basliklar.filter((x) => x).length * 2 >= basliklar.length) return true
    this.uyar('sayfa', `${KART_SAYFASI} sayfasına sütun eklenmiş ya da silinmiş, sayfa okunmadı.`)
    return false
  }

  // Görevler ve Tedarik'te sütunlar başlığıyla bulunur; yeri değişmemiş ama adı değiştirilmiş başlık da tanınır.
  private sutunlar(s: Sayfa, adlar: readonly string[], baslikKimligi: string, altSatir: number): Sutunlar | null {
    const r = s.satirlar.get(baslikKimligi)?.[0]
    const yerinde = s.kimlikSutunu === adlar.length + 1
    if (r === undefined) {
      if (yerinde) return { yeri: (c) => c, ilkSatir: Math.min(...[...s.satirlar.values()].flat()) }
      this.uyar('sayfa', `${s.ws.name} sayfasının başlık satırı silinmiş, sayfa okunmadı.`)
      return null
    }
    const basliklar = Array.from({ length: s.kimlikSutunu - 1 }, (_, i) => adAnahtari(hucreYazisi(hamHucre(s.ws.getCell(r, i + 1)))))
    const yer = new Map<number, number>()
    adlar.forEach((ad, i) => { const c = basliklar.indexOf(adAnahtari(ad)); if (c >= 0) yer.set(i + 1, c + 1) })
    const dolu = new Set(yer.values())
    adlar.forEach((ad, i) => {
      if (yer.has(i + 1)) return
      if (yerinde && !dolu.has(i + 1)) { yer.set(i + 1, i + 1); dolu.add(i + 1) }
      else this.uyar('sayfa', `${s.ws.name} · ${TIRNAK(ad)} sütunu bulunamadı, okunmadı.`)
    })
    const ilkSatir = r + altSatir + 1
    for (let c = 1; c < s.kimlikSutunu; c++) {
      if (dolu.has(c)) continue
      const yazilar: string[] = []
      for (const i of s.dolular) { if (i < ilkSatir) continue; const h = hamHucre(s.ws.getCell(i, c)); if (!bosHucre(h)) yazilar.push(TIRNAK(hucreYazisi(h))) }
      if (yazilar.length > 0) this.uyar('yeriYok', `${s.ws.name} · ${TIRNAK(hucreYazisi(hamHucre(s.ws.getCell(r, c))) || 'başlıksız')} sütunu programda yok, alınmadı: ${yazilar.join(', ')}`)
    }
    return { yeri: (c) => yer.get(c) ?? null, ilkSatir }
  }

  // Kimlik sütununun sağına yazılanların programda yeri yoktur.
  private fazlaSutunlar(s: Sayfa, sonrasi: number): void {
    s.ws.eachRow((satir, r) => {
      if (r <= sonrasi) return
      satir.eachCell((h, c) => {
        const ham = hamHucre(h)
        if (c > s.kimlikSutunu && !bosHucre(ham)) this.yeriYok(s, r, [ham])
      })
    })
  }
  private yeriYok(s: Sayfa, r: number, hucreler: readonly HamHucre[]): void {
    this.uyar('yeriYok', `${s.ws.name} · ${r}. satır: ${hucreler.map((h) => TIRNAK(hucreYazisi(h))).join(', ')} yazısının programda yeri yok, alınmadı.`)
  }

  // Görevler kimlik sütunu seçilmeden sıralandıysa kimlikler satırlarından ayrılmıştır: numaralar görev adlarıyla
  // kimliklerden daha çok tutuyorsa satırlar numarasıyla tanınır.
  private kimlikleriDuzelt(s: Sayfa, sutunlar: Sutunlar): void {
    const [noSutunu, adSutunu] = [sutunlar.yeri(1), sutunlar.yeri(2)]
    if (noSutunu === null || adSutunu === null) return
    const gorevler = new Map(siraliGorevler(this.gizli.veriler['gorevler']).map(([k, g]) => [`gorev:${k}`, g]))
    const noyla = new Map([...gorevler].map(([k, g]) => [g.no, k]))
    const satirlar = [...s.satirlar].filter(([k]) => k.startsWith('gorev:'))
    if (satirlar.some(([k, r]) => r.length !== 1 || !gorevler.has(k))) return
    const yeni = new Map(satirlar.map(([k, [r]]) => [k, { r: r!, no: noyla.get(Number(hamHucre(s.ws.getCell(r!, noSutunu)).v)), ad: hucreYazisi(hamHucre(s.ws.getCell(r!, adSutunu))) }]))
    const nolar = [...yeni.values()].map((x) => x.no)
    if (nolar.includes(undefined) || new Set(nolar).size !== nolar.length) return
    const tutan = (sec: (k: string, no: string) => string) => [...yeni].filter(([k, x]) => gorevler.get(sec(k, x.no!))?.ad?.trim() === x.ad).length
    if (tutan((_, no) => no) <= tutan((k) => k)) return
    for (const [k] of satirlar) s.satirlar.delete(k)
    for (const { r, no } of yeni.values()) s.satirlar.set(no!, [r])
  }

  // ---------------------------------------------------------------- raporda bulunan satırlar

  // Dönen: kopyalanmış satırlar (aynı kimliğin ikincisi); yeni kayıt sayılırlar.
  private bilinenSatirlar(s: Sayfa, yeri: (sutun: number) => number | null): Set<number> {
    const kopyalar = new Set<number>()
    const sayfaAdi = s.ad
    for (const [anahtar, kayitlar] of this.satirKayitlari) {
      const satir = anahtar.slice(sayfaAdi.length + 1)
      if (!anahtar.startsWith(`${sayfaAdi}|`) || /^(?:baslik|bos):/.test(satir)) continue
      const rler = s.satirlar.get(satir)
      if (rler === undefined) { this.silindi(sayfaAdi, s, satir, kayitlar); continue }
      const oku = (r: number, k: HucreKaydi): HamHucre | null => { const c = yeri(k.sutun); return c === null ? null : hamHucre(s.ws.getCell(r, c)) }
      // Kopyalanmış satırda asıl, ilk değerlerine en yakın olandır; eşitse üstteki (E 23).
      const fark = (r: number) => kayitlar.filter(duzenlenen).filter((k) => { const h = oku(r, k); return h !== null && this.degisti(k, h) !== null }).length
      const asil = rler.length === 1 ? rler[0]! : rler.map((r) => ({ r, fark: fark(r) })).reduce((a, b) => (b.fark < a.fark ? b : a)).r
      for (const r of rler) if (r !== asil) kopyalar.add(r)
      for (const k of kayitlar) {
        const h = oku(asil, k)
        if (h === null) continue
        if (duzenlenen(k)) this.hucre(k, h)
        else this.griHucre(k, h)
      }
      if (this.eskiRapor) this.eskiGri(s, sayfaAdi, satir, asil, yeri)
    }
    return kopyalar
  }

  // Hücrenin değeri raporun alındığı andakinden farklıysa yeni değeri; aynıysa null. Okunamadıysa deger undefined.
  private degisti(k: HucreKaydi & { tur: HucreTuru }, h: HamHucre): { deger: unknown } | null {
    // Başlangıçtaki program formülü "elle yazılmamış" demektir (E 13); sonucu öncülden gelir.
    const baslangic = k.yol.endsWith('/planlanan_baslangic')
    if (baslangic && programFormulu(h)) return elleDeger(k) === null ? null : { deger: null }
    const okunan = hucreDegeri(k.tur, h, k.ilk)
    if (okunan === undefined) return { deger: undefined }
    const deger = ayniDeger(okunan, k.ilk ?? null) ? okunan : this.listedeki(k.yol, okunan)
    if (k.hesap && (deger === null || ayniDeger(deger, k.ilk))) return null // silinmiş ya da değere çevrilmiş formül
    if (ayniDeger(deger, k.ilk ?? null) || (k.tur === 'evet' && deger === (k.ilk === true))) return null
    return { deger: this.gecerli(k.yol, deger, k.ilk) ? deger : undefined }
  }

  // F4-50: Listeden seçilen bilgide harf ve boşluk farkı listedeki yazılışa çevrilir ("temin edildi" → "Temin edildi").
  private listedeki(yol: string, deger: unknown): unknown {
    if (typeof deger !== 'string') return deger
    const liste: readonly string[] = /^tedarik\/satirlar\/[^/]+\/kategori$/.test(yol) ? this.listeler.kategoriler
      : /^(?:tedarik|etkin_madde)\/.+\/durum\/metin$/.test(yol) ? this.listeler.durumlar
        : /^gorevler\/gorevler\/[^/]+\/durum$/.test(yol) ? GOREV_DURUMLARI
          : yol === 'genel/bilgiBolumleri/genel/alanlar/durum/deger' ? PROJE_DURUM_SIRASI : []
    return liste.find((x) => adAnahtari(x) === adAnahtari(deger)) ?? deger
  }

  private hucre(k: HucreKaydi & { tur: HucreTuru }, h: HamHucre): void {
    if (/\/(?:planlanan_baslangic|sure)$/.test(k.yol) && !bosHucre(h)) this.planHucreleri.add(k.yol)
    const d = this.degisti(k, h)
    if (d === null) return
    const yer = this.yer(k)
    // E 23: Var olan siparişin kategorisi "Etkin madde" yapılamaz.
    if (etkinMaddeKategorisi(d.deger) && k.yol.startsWith('tedarik/') && k.yol.endsWith('/kategori')) { this.uyar('bilgi', `${yerYazisi(yer)}: Etkin madde siparişi programda Etkin Madde sekmesinden eklenir.`); return }
    if (d.deger === undefined) this.uyar('okunamadi', bosHucre(h) ? `${yerYazisi(yer)} boş bırakılamaz, programdaki değer kaldı.` : `${yerYazisi(yer)}: ${TIRNAK(hucreYazisi(h))} okunamadı, programdaki değer kaldı.`)
    else this.degisenler.push({ yer, yol: k.yol, tur: k.tur, ilk: elleDeger(k), deger: d.deger })
  }

  private griHucre(k: HucreKaydi, h: HamHucre): void {
    if (h.formul !== null || bosHucre(h)) return
    const v = h.v instanceof Date ? h.v.toISOString().slice(0, 10) : h.v
    if (ayniDeger(v, k.ilk) || ayniDeger(String(v), String(k.ilk ?? ''))) return
    const yer = this.yer(k)
    this.uyar('hesaplanan', `${yerYazisi(k.satir.startsWith('grup:') ? { bolum: 'Görevler', satir: k.baslik } : k.satir.startsWith('dok:') ? { bolum: 'Dokümanlar', satir: 'Dokümanlar', sutun: k.baslik } : yer)}: ${k.hesap ? 'hesaplanan hücreye' : 'gri hücreye'} yazılan ${TIRNAK(hucreYazisi(h))} alınmadı.`)
  }
  // 0.3.0 raporunda gri hücrelerin ilk değeri yoktur: başka yerden gelen ya da her zaman formül olan hücrelere bakılır.
  private eskiGri(s: Sayfa, sayfaAdi: string, satir: string, r: number, yeri: (sutun: number) => number | null): void {
    const kayitli = new Set((this.satirKayitlari.get(`${sayfaAdi}|${satir}`) ?? []).map((k) => k.sutun))
    const bak = (sutun: number, baslik: string, ilk: string | null): void => {
      const c = yeri(sutun)
      if (c !== null && !kayitli.has(sutun)) this.griHucre({ sayfa: sayfaAdi, satir, sutun, baslik, tur: 'gri', yol: '', hesap: true, ilk }, hamHucre(s.ws.getCell(r, c)))
    }
    if (satir.startsWith('gorev:')) for (const [c, ad] of [[8, 'Planlanan bitiş'], [11, 'Sapma']] as const) bak(c, ad, null)
    if (!/^(?:lot|mensei):/.test(satir)) return
    const [em, mensei] = satir.slice(satir.indexOf(':') + 1).split('/')
    const kart = etkinMaddeSekmesi(this.gizli.veriler).etkinMaddeler.find((x) => x.kimlik === em)
    const uretici = kart?.menseiler.find((m) => m.kimlik === mensei)?.uretici ?? null
    if (sayfaAdi === 'Tedarik') {
      for (const [c, ad, ilk] of [[1, 'Kategori', 'Etkin madde'], [2, 'Malzeme / madde', kart?.ad ?? null], [11, 'Açıklama', uretici]] as const) bak(c, ad, ilk)
    } else {
      const baslik = s.satirlar.get(`baslik:lotlar/${em}`)?.[0]
      for (let c = 1; c <= IZGARA; c++) {
        const h = s.ws.getCell(r, c)
        if (!h.isMerged || h.master.address === h.address) bak(c, baslik === undefined ? 'Lot tablosu' : hucreYazisi(hamHucre(s.ws.getCell(baslik, c))), c === 1 ? uretici : null)
      }
    }
  }

  private gecerli(yol: string, deger: unknown, ilk: unknown): boolean {
    if (/^gorevler\/gorevler\/[^/]+\/ad$/.test(yol)) return deger !== null
    if (/^gorevler\/gorevler\/[^/]+\/durum$/.test(yol)) return (GOREV_DURUMLARI as readonly unknown[]).includes(deger)
    if (yol.endsWith('/sure') || yol.endsWith('/oncul')) return deger === null || (Number.isInteger(deger) && (deger as number) > 0)
    if (/\/(?:dmf|cep)\/durum$/.test(yol)) return deger === null || deger === 'Var' || deger === 'Yok'
    const m = /^(.+\/bilgiBolumleri\/[^/]+)\/(?:(alanlar\/[^/]+)\/deger|(tablolar\/[^/]+)\/satirlar\/[^/]+\/([^/]+))$/.exec(yol)
    const tanim = m === null ? undefined : this.alanTanimlari.get(`${m[1]!}/${m[2] ?? `${m[3]!}/${m[4]!}`}`)
    if (tanim === undefined) return true
    const secenekler = tanim.secenekler === undefined ? {} : { secenekler: [...tanim.secenekler, ...(Array.isArray(ilk) ? ilk : [ilk]).filter((x): x is string => typeof x === 'string')] }
    const birim = (deger as { birim?: unknown } | null)?.birim
    const birimler = tanim.birimler === undefined ? {} : { birimler: [...tanim.birimler, ...(birim === '' || birim === (ilk as { birim?: unknown } | null)?.birim ? [String(birim)] : [])] }
    return bilgiDegeriGecerli({ ...tanim, ...secenekler, ...birimler }, deger)
  }

  private silindi(sayfaAdi: string, s: Sayfa, satir: string, kayitlar: readonly HucreKaydi[]): void {
    if (satir !== satirKoku(satir)) return
    const siparis = /^(?:ted|lot):/.test(satir)
    if (siparis ? sayfaAdi !== 'Tedarik' : !/^(?:gorev|mensei|bilgi):/.test(satir)) return // alan satırı: alan değişmemiş sayılır
    const ornek = kayitlar.find(duzenlenen)
    if (ornek === undefined || (satir.startsWith('lot:') && s.satirlar.has(satir))) return
    const { bolum, satir: ad } = this.yer(ornek)
    this.silinenler.push({ satir, yol: satirYolu(ornek.yol), yer: { bolum, satir: ad } })
  }

  // Lot yalnızca Tedarik'ten silinir.
  private lotSatirlari(kart: Sayfa | null, tedarik: Sayfa | null): void {
    if (kart === null || kart.kimlikSutunu !== KART_KIMLIK_SUTUNU) return
    for (const [anahtar, [k]] of this.satirKayitlari) {
      const satir = anahtar.slice(KART_SAYFASI.length + 1)
      if (!anahtar.startsWith(`${KART_SAYFASI}|lot:`) || satir !== satirKoku(satir) || kart.satirlar.has(satir)) continue
      if (tedarik === null || tedarik.satirlar.has(satir)) this.uyar('bilgi', `${yerYazisi({ bolum: '', satir: this.yer(k!).satir })}: Lot silmek için Tedarik sayfasından silin.`)
    }
  }

  // ---------------------------------------------------------------- yeni satırlar

  // Kimliksiz ya da kopyalanmış satırın bilgileri; sütunların ne olduğu başlık satırının kayıtlarındadır.
  private yeniDegerler(sayfaAdi: string, baslik: string, hucre: (sutun: number) => HamHucre | null, yer: (sutun: string) => string): YeniDeger[] {
    return (this.satirKayitlari.get(`${sayfaAdi}|${baslik}`) ?? []).filter(duzenlenen).flatMap((k) => {
      const h = hucre(k.sutun)
      if (h === null || bosHucre(h) || (k.yol.endsWith('/planlanan_baslangic') && programFormulu(h))) return []
      const deger = this.listedeki(k.yol, hucreDegeri(k.tur, h))
      if (deger === null || deger === false) return []
      if (deger === undefined || !this.gecerli(k.yol, deger, null)) {
        this.uyar('okunamadi', `${yer(k.baslik)}: ${TIRNAK(hucreYazisi(h))} okunamadı, alınmadı.`)
        return []
      }
      return [{ alan: k.yol.slice(k.yol.indexOf('*/') + 2), ad: k.baslik.replace(/ \(gün\)$/, ''), tur: k.tur, deger }]
    })
  }

  private yeniGorevler(s: Sayfa, { yeri, ilkSatir }: Sutunlar, kopyalar: ReadonlySet<number>): void {
    const kimlikler = new Map([...s.satirlar].flatMap(([k, l]) => l.map((r) => [r, k] as const)))
    const gruplar = this.gruplar()
    let grup: { kimlik: string | null; ad: string } = gruplar[0] ?? { kimlik: null, ad: 'Excel\'de eklenen görevler' }
    for (const r of s.dolular) {
      if (r < ilkSatir) continue
      const kimlik = kimlikler.get(r)
      if (kimlik?.startsWith('grup:')) grup = gruplar.find((g) => g.kimlik === kimlik.slice(5)) ?? grup
      if (kimlik === 'eklenen') grup = gruplar.at(-1) ?? grup
      if (kimlik !== undefined && !kopyalar.has(r)) continue
      const hucre = (c: number): HamHucre | null => { const y = yeri(c); return y === null ? null : hamHucre(s.ws.getCell(r, y)) }
      const adHucresi = hucre(2)
      const ad = adHucresi === null ? '' : hucreYazisi(adHucresi)
      if (ad === '') {
        const yazilanlar = [3, 4, 5, 6, 7, 8, 9, 10, 12].map(hucre).filter((h): h is HamHucre => h !== null && !bosHucre(h) && h.formul === null)
        if (yazilanlar.length > 0) this.uyar('yeriYok', `${s.ws.name} · ${r}. satır: Görev adı yazılmadığı için alınmadı: ${yazilanlar.map((h) => TIRNAK(hucreYazisi(h))).join(', ')}`)
        continue
      }
      const no = hucre(1)?.v
      this.yeniler.push({ kod: `gorevler:${r}`, tablo: 'gorevler', bolum: 'Görevler', ad, degerler: this.yeniDegerler(GOREVLER_SAYFASI, 'baslik:gorevler', hucre, (x) => `${ad} (yeni) · ${x}`), grup, no: typeof no === 'number' ? no : null })
    }
  }
  private gruplar(): Array<{ kimlik: string; ad: string }> {
    return [...this.satirKayitlari.keys()].flatMap((a) => (a.startsWith(`${GOREVLER_SAYFASI}|grup:`) ? [a.slice(GOREVLER_SAYFASI.length + 6)] : [])).map((kimlik) => ({ kimlik, ad: this.grupAdi(kimlik) }))
  }
  private grupAdi(kimlik: string): string {
    return String(this.satirKayitlari.get(`${GOREVLER_SAYFASI}|grup:${kimlik}`)?.find((k) => k.sutun === 1)?.ilk ?? '')
  }

  private yeniSiparisler(s: Sayfa, { yeri, ilkSatir }: Sutunlar, kopyalar: ReadonlySet<number>): void {
    const bilinen = new Set([...s.satirlar.values()].flat())
    const etkinMaddeler = etkinMaddeSekmesi(this.gizli.veriler).etkinMaddeler.map((em) => ({ kimlik: em.kimlik, adlar: [em.ad, this.degisenler.find((d) => d.yol === `etkin_madde/etkinMaddeler/${em.kimlik}/alanlar/api_adi/deger`)?.deger].filter((x): x is string => typeof x === 'string' && x !== '').map(adAnahtari) }))
    for (const r of s.dolular) {
      if (r < ilkSatir) continue
      if (bilinen.has(r) && !kopyalar.has(r)) continue
      const hucre = (c: number): HamHucre | null => { const y = yeri(c); return y === null ? null : hamHucre(s.ws.getCell(r, y)) }
      const malzemeHucresi = hucre(2)
      const ad = malzemeHucresi === null ? '' : hucreYazisi(malzemeHucresi)
      const degerler = this.yeniDegerler('Tedarik', 'baslik:tedarik', hucre, (x) => `${ad || 'Yeni sipariş'} (yeni) · ${x}`)
      if (degerler.length === 0) continue
      const al = (alan: string): string => String(degerler.find((d) => d.alan === alan)?.deger ?? '')
      const temel = { kod: `tedarik:${r}`, ad }
      if (!etkinMaddeKategorisi(al('kategori'))) { this.yeniler.push({ ...temel, tablo: 'tedarik', bolum: 'Tedarik', degerler }); continue }
      // E 23: yeni etkin madde siparişi, adı aynı olan etkin maddenin lotudur.
      const malzeme = adAnahtari(al('malzeme'))
      const em = malzeme === '' ? (etkinMaddeler.length === 1 ? etkinMaddeler[0] : undefined) : etkinMaddeler.find((x) => x.adlar.includes(malzeme))
      if (em === undefined) {
        this.uyar('bilgi', `${ad || 'Yeni sipariş'} (yeni): Projede bu adda etkin madde yok; sipariş Tedarik'e kategorisi boş olarak yazılır.`)
        this.yeniler.push({ ...temel, tablo: 'tedarik', bolum: 'Tedarik', degerler: degerler.filter((d) => d.alan !== 'kategori') })
        continue
      }
      const LOT_ALANI: Readonly<Record<string, string>> = { siparis_miktari: 'miktar/siparis', gelen_miktar: 'miktar/gelen' }
      this.yeniler.push({
        ...temel, tablo: 'lot', bolum: 'Etkin madde', etkinMadde: em.kimlik, uretici: al('aciklama') || null,
        degerler: degerler.filter((d) => !['kategori', 'malzeme', 'aciklama'].includes(d.alan)).map((d) => ({ ...d, alan: LOT_ALANI[d.alan] ?? d.alan }))
      })
    }
  }

  // Proje Kartı: tablonun altında ya da satırları arasında kimliksiz satır. Araya eklenen satırın hücreleri birleşik
  // değildir; yazı, başlığın altındaki herhangi bir dar sütunda olabilir.
  private kartYenileri(s: Sayfa): void {
    const kimlikler = new Map([...s.satirlar].flatMap(([k, l]) => l.map((r, i) => [r, { k, kopya: i > 0 }] as const)))
    // bilinenSatirlar'ın asıl saydığı satır üstteki olmayabilir.
    for (const [k, l] of s.satirlar) if (l.length > 1) { const asil = this.asilSatir(s, k, l); l.forEach((r) => kimlikler.set(r, { k, kopya: r !== asil })) }
    const parcalar = new Map<string, Map<number, ParcaSatiri[]>>()
    let yer: { tablo: string; parca: number } | null = null
    for (const r of s.dolular) {
      if (r < 4) continue // bant
      const x = kimlikler.get(r)
      if (x !== undefined) yer = tabloAnahtari(x.k)
      const bos = x?.k.startsWith('bos:') === true
      if (x !== undefined && !x.kopya && !bos) continue
      if (x === undefined && tamSatir(s.ws, r)) { yer = null; continue } // bölüm başlığı ya da alt yazı
      const dolular: Array<{ c: number; h: HamHucre }> = []
      for (let c = 1; c <= IZGARA; c++) { const h = hamHucre(s.ws.getCell(r, c)); if (!bosHucre(h) && !(bos && hucreYazisi(h) === 'Kayıt yok')) dolular.push({ c, h }) }
      const yazilanlar = dolular.filter(({ h }) => h.formul === null)
      if (yazilanlar.length === 0) continue
      const kayitlar = yer === null ? [] : (this.satirKayitlari.get(`${KART_SAYFASI}|${baslikKimligi(yer)}`) ?? []).filter(duzenlenen)
      if (yer === null || kayitlar.length === 0) { if (x?.kopya !== true || yer !== null) this.yeriYok(s, r, yazilanlar.map(({ h }) => h)); continue }
      this.parcaSatiri(s, r, yer, kayitlar, dolular, parcalar)
    }
    for (const [tablo, p] of parcalar) this.parcalariBirlestir(s, tablo, p)
  }
  private asilSatir(s: Sayfa, satir: string, rler: readonly number[]): number {
    const kayitlar = (this.satirKayitlari.get(`${KART_SAYFASI}|${satir}`) ?? []).filter(duzenlenen)
    return rler.map((r) => ({ r, fark: kayitlar.filter((k) => this.degisti(k, hamHucre(s.ws.getCell(r, k.sutun))) !== null).length })).reduce((a, b) => (b.fark < a.fark ? b : a)).r
  }

  private parcaSatiri(s: Sayfa, r: number, yer: { tablo: string; parca: number }, kayitlar: readonly HucreKaydi[], dolular: ReadonlyArray<{ c: number; h: HamHucre }>, parcalar: Map<string, Map<number, ParcaSatiri[]>>): void {
    // Sütunun genişliği başlık hücresinden; başlık satırı silinmişse bir sonraki bilinen sütuna kadar.
    const baslikR = s.satirlar.get(baslikKimligi(yer))?.[0]
    const baslangiclar = baslikR === undefined ? kayitlar.map((k) => k.sutun) : Array.from({ length: IZGARA }, (_, i) => i + 1).filter((c) => { const h = s.ws.getCell(baslikR, c); return !h.isMerged || h.master.address === h.address })
    const sutunu = (c: number): number => Math.max(...baslangiclar.filter((x) => x <= c))
    const hucre = (sutun: number): HamHucre | null => {
      const l = dolular.filter((d) => sutunu(d.c) === sutun).map((d) => d.h)
      return l.length <= 1 ? (l[0] ?? null) : { ...l[0]!, v: l.map(hucreYazisi).join(' '), hata: null }
    }
    const ilkSutun = Math.min(...kayitlar.map((k) => k.sutun))
    const adHucresi = hucre(ilkSutun)
    // İkinci parçada ilk sütun, birinci parçadaki adı gösteren formüldür; kopyalanmış satırda asıl satırın adını gösterir.
    const ad = adHucresi === null || (yer.parca > 1 && adHucresi.formul !== null) ? '' : hucreYazisi(adHucresi)
    const yeni = this.yeniDegerler(KART_SAYFASI, baslikKimligi(yer), (c) => (yer.parca > 1 && c === ilkSutun && adHucresi?.formul != null ? null : hucre(c)), (x) => `${ad || 'Yeni satır'} (yeni) · ${x}`)
    const bilinen = new Set(kayitlar.map((k) => k.sutun))
    const yersiz = dolular.filter(({ c, h }) => h.formul === null && !bilinen.has(sutunu(c))).map(({ h }) => h)
    if (yersiz.length > 0) this.yeriYok(s, r, yersiz)
    if (yeni.length === 0) return
    const p = parcalar.get(yer.tablo) ?? new Map<number, ParcaSatiri[]>()
    parcalar.set(yer.tablo, p.set(yer.parca, [...(p.get(yer.parca) ?? []), { r, ad, degerler: yeni }]))
  }

  // İkiye bölünmüş tabloda yeni satırın parçaları ilk sütundaki adla, ad yoksa sırayla eşleşir (E 23).
  private parcalariBirlestir(s: Sayfa, tablo: string, parcalar: ReadonlyMap<number, ParcaSatiri[]>): void {
    const satirlar = [...(parcalar.get(1) ?? [])]
    for (const [parca, liste] of parcalar) {
      if (parca === 1) continue
      const bosta = new Set(satirlar)
      const ekle = (hedef: ParcaSatiri, x: ParcaSatiri): void => {
        bosta.delete(hedef)
        hedef.degerler = [...hedef.degerler, ...x.degerler.filter((d) => !hedef.degerler.some((y) => y.alan === d.alan))]
      }
      const adsizlar: ParcaSatiri[] = []
      for (const x of liste) {
        const hedef = x.ad === '' ? undefined : [...bosta].find((y) => adAnahtari(y.ad) === adAnahtari(x.ad))
        if (hedef !== undefined) ekle(hedef, x)
        else if (x.ad === '') adsizlar.push(x)
        else satirlar.push(x)
      }
      const kalan = [...bosta]
      if (adsizlar.length === kalan.length) adsizlar.forEach((x, i) => ekle(kalan[i]!, x))
      else for (const x of adsizlar) this.uyar('yeriYok', `${s.ws.name} · ${x.r}. satır: Hangi yeni satırın devamı olduğu anlaşılamadı, alınmadı: ${x.degerler.map((d) => TIRNAK(hucreYazisi({ v: Array.isArray(d.deger) ? d.deger.join('; ') : String(d.deger), hata: null, formul: null, adres: null, bicim: '' }))).join(', ')}`)
    }
    for (const x of satirlar) this.yeniler.push({ kod: `${tablo}:${x.r}`, tablo, bolum: tabloBolumu(this.gizli.veriler, tablo), ad: x.ad, degerler: x.degerler })
  }

  // ---------------------------------------------------------------- öncül ve bitiş

  // Öncül Excel'de numarasıyla yazılıdır: programdan gelen satır, yoksa dosyadaki yeni satır (E 22).
  private onculler(): void {
    const kimlikler = new Map(siraliGorevler(this.gizli.veriler['gorevler']).map(([k, g]) => [g.no, k]))
    const yeniGorevler = this.yeniler.filter((y) => y.tablo === 'gorevler')
    const cift = new Set<number>()
    const bagla = (no: unknown, yer: string): OnculBagi | undefined => {
      const kimlik = kimlikler.get(no as number)
      const yeni = yeniGorevler.filter((y) => y.no === no)
      if (yeni.length + (kimlik === undefined ? 0 : 1) > 1 && !cift.has(no as number)) {
        cift.add(no as number)
        this.uyar('bilgi', `Excel'de ${String(no)} numarası birden çok görevde var; öncül ${kimlik === undefined ? 'üstteki' : 'programdan gelen'} göreve bağlandı.`)
      }
      if (kimlik !== undefined) return { gorev: kimlik }
      if (yeni[0] !== undefined) return { yeni: yeni[0].kod }
      this.uyar('okunamadi', `${yer}: ${TIRNAK(String(no))} numaralı görev yok, alınmadı.`)
      return undefined
    }
    for (let i = this.degisenler.length - 1; i >= 0; i--) {
      const d = this.degisenler[i]!
      if (!/^gorevler\/gorevler\/[^/]+\/oncul$/.test(d.yol)) continue
      const yeni = d.deger === null ? null : bagla(d.deger, yerYazisi(d.yer))
      if (yeni === undefined) this.degisenler.splice(i, 1)
      else this.degisenler[i] = { ...d, ilk: d.ilk === null ? null : { gorev: kimlikler.get(d.ilk as number) }, deger: yeni }
    }
    for (const y of yeniGorevler) y.degerler = y.degerler.flatMap((d) => {
      if (d.alan !== 'oncul') return [d]
      const yeni = bagla(d.deger, `${y.ad} (yeni) · Öncül görev no`)
      return yeni === undefined ? [] : [{ ...d, deger: yeni }]
    })
  }

  // Yalnızca bitişi olan göreve Excel'de başlangıç ve süre girilmişse bitiş süreden hesaplanır (E 21).
  private bitisler(): void {
    for (const y of [...this.degisenler]) {
      const g = /^(gorevler\/gorevler\/[^/]+)\/planlanan_bitis$/.exec(y.yol)?.[1]
      if (g === undefined) continue
      if (this.planHucreleri.has(`${g}/planlanan_baslangic`) && this.planHucreleri.has(`${g}/sure`)) this.degisenler.splice(this.degisenler.indexOf(y), 1)
    }
  }
}

interface Sutunlar { yeri: (sutun: number) => number | null; ilkSatir: number } // rapordaki sütun → dosyadaki sütun

const baslikKimligi = ({ tablo, parca }: { tablo: string; parca: number }): string => `baslik:${tablo}${parca > 1 ? `#${parca}` : ''}`
// Programın öncülden başlangıç hesaplayan formülü (gorevler.ts).
const programFormulu = (h: HamHucre): boolean => h.formul !== null && /OFFSET\(/i.test(h.formul) && /MATCH\(/i.test(h.formul)
const tamSatir = (ws: ExcelJS.Worksheet, r: number): boolean => { const h = ws.getCell(r, IZGARA); return h.isMerged && h.master.address === ws.getCell(r, 1).address }
// Hücrenin yerinden satırının yeri: "tedarik/satirlar/s1/durum/metin" → "tedarik/satirlar/s1".
export function satirYolu(yol: string): string {
  const p = yol.split('/')
  const i = Math.max(p.lastIndexOf('satirlar'), p[0] === 'gorevler' ? 1 : -1)
  return p.slice(0, (i >= 0 ? i : p.lastIndexOf('menseiler')) + 2).join('/')
}
