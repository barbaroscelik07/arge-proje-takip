import { isDeepStrictEqual } from 'node:util'
import { aktarilanProjeyiOlustur, aktarimHedefi, aktarimiUygula, bakimDurumu, COP_BOLUMU, copTarihi, KART_DOSYALARI, ucYonluBirlestir, type AktarimHedefi, type ProjeOlusturmaDenemesi, type Sablon, type YeniOzet } from '@arge/veri'
import type { ArayuzYeniProjeSonucu, DegisiklikIstegi } from '../kopru'
import type { OtomatikKayit } from './otomatikKayit'
import { bagliVeriler } from './projeKartiVerisi'
import { projeVerileri, type ProjeVerileri } from './projelerEkraniVerisi'
import { projeyiOlustur, yazmaIsi, type VeriOrtami } from './veriIsleyicileri'

// F3-17, F3-18: Excel'den aktarılan projenin programın yazma yollarıyla yazılması (alanların yeri: ortak/veri, aktarim.ts).
// Aktarma ekranı (F3-21) her proje için bir AktarimDenemesi tutar ve "Yeniden dene"de aynı nesneyi verir.
// - Yeni proje: "Yeni Proje" ile aynı yol (projeyiOlustur): kapanış işareti, tanı kaydı ve ilk özet.
// - Var olan proje: değişen bölümler otomatik kayda verilir ve hemen kaydedilir. Böylece kartta yapılan değişikliklerle
//   aynı kurallar geçerlidir: ağ yoksa bekleyen\ klasörüne yazılır, kapanış kalanları saklar, değerler bütün ekranlarda
//   hemen görünür. Bütün bölümlerin kaydı ve geçmişi aynı tarihi taşır (tek işlem).
type AktarimProjesi = AktarimHedefi['mevcut']

export interface AktarimDenemesi {
  olusturma: ProjeOlusturmaDenemesi
  ozetYazildi?: true
  // Var olan projeye ekleme. Yeniden denemede aynı veriler kullanılır: eklenen satırların kimlikleri ve bölümler
  // arasındaki bağlar aynı kalır, bütün kayıtlar aynı tarihi taşır.
  ekleme?: { tarih: string; veriler: Record<string, unknown>; kalan: Set<string>; bolumler: string[]; cakisma: boolean }
}
export const yeniDeneme = (): AktarimDenemesi => ({ olusturma: {} })

// Aktarılmış proje yeniden denenirse ne proje ne özet ikinci kez yazılır. sablon: önizlemede gösterilen şablon; verilmezse
// ortak klasördeki sonuncusu.
export async function aktarilanYeniProje(o: VeriOrtami, proje: AktarimProjesi, deneme: AktarimDenemesi, ozetEklendi?: (ozet: YeniOzet) => Promise<void>, sablon?: Sablon): Promise<ArayuzYeniProjeSonucu> {
  const olustur = (tarih?: Date) => aktarilanProjeyiOlustur(o.agYolu, proje, deneme.olusturma, { bakimKoku: o.agYolu, tarih, sablon })
  if (deneme.ozetYazildi) {
    const s = await olustur()
    if (s.durum !== 'oluşturuldu') return s
    const { ilkKayitlar: _, ...sonuc } = s
    return sonuc
  }
  const s = await projeyiOlustur(o, olustur, ozetEklendi)
  if (s.durum === 'oluşturuldu') deneme.ozetYazildi = true
  return s
}

// Var olan projenin önizlemede karşılaştırılan hali. Aktarım, projenin bu andaki haline göre yazılır.
export interface AktarimTabani {
  kimlik: string
  bolumler: ProjeVerileri['bolumler']
  hedef: AktarimHedefi
}

// dosyadaki: dosyadan kurulan proje (önizlemeye verilen). Bir bölümü bile okunamayan projeye aktarım yapılmaz: dolu alan boş sanılabilir.
export async function aktarimTabani(o: VeriOrtami, oto: OtomatikKayit, kimlik: string, dosyadaki: Pick<AktarimProjesi, 'etkinMadde' | 'menseiKartlari'>): Promise<AktarimTabani | { hata: string }> {
  const p = await projeVerileri(o, kimlik, oto)
  if ('hata' in p) return p
  if (p.okunamayanVar || KART_DOSYALARI.some((d) => p.bolumler[d] === undefined)) return { hata: 'OKUNAMADI' }
  return { kimlik, bolumler: p.bolumler, hedef: aktarimHedefi(p.veriler, dosyadaki) }
}

export type AktarimEklemeSonucu =
  | { durum: 'aktarıldı'; bolumler: string[]; cakisma: boolean } // cakisma: proje açılınca çakışma sorusu çıkar
  | { durum: 'yazılmadı'; hata: string }

// proje: önizlemenin son hali (onizlemeHazirla(…, taban.hedef.mevcut).proje).
// - Aktarım sürerken proje bu bilgisayarda salt okunurdur (MIM-113; otomatikKayit.ts → saltOkunurken): kullanıcının
//   bekleyen değişiklikleri önce ayrı kayıt olarak yazılır, sonra proje yeniden okunur ve aktarım yazılır.
// - Projeyi önizlemeden sonra başkası ya da kullanıcının kendisi değiştirdiyse farklı alanlar birleşir. Aynı alan farklı
//   değiştiyse hiçbir değer ezilmez: aktarım, önizlemenin dayandığı kayıttan dal olarak yazılır ve çakışma sorusu çıkar
//   (genel birleştirme kuralı). Yazma sırasında başka bilgisayarın yazdığı da aynı kurala uyar.
// - "yazılmadı" dönerse yeniden denenebilir: yazılmış bölümler ikinci kez yazılmaz. Saklanamayan bölüm (ör. o sırada
//   bakım açıldı) otomatik kayıtta bırakılmaz; kullanıcının sonraki değişikliğiyle birleşmesin.
export async function aktarimiEkle(o: VeriOrtami, oto: OtomatikKayit, taban: AktarimTabani, proje: AktarimProjesi, deneme: AktarimDenemesi): Promise<AktarimEklemeSonucu> {
  const { kimlik } = taban
  const yazilmadi = (hata: string): AktarimEklemeSonucu => ({ durum: 'yazılmadı', hata })
  const is = yazmaIsi(o, async (): Promise<AktarimEklemeSonucu> => {
    const e = deneme.ekleme
    if (e !== undefined && e.kalan.size === 0) return { durum: 'aktarıldı', bolumler: e.bolumler, cakisma: e.cakisma }
    if ((await bakimDurumu(o.agYolu)).durum === 'açık') return yazilmadi('BAKIM')
    const s = oto.saltOkunurken(kimlik, (kaydedildi) => (kaydedildi ? yaz(o, oto, taban, proje, deneme) : Promise.resolve(yazilmadi('SAKLANAMADI'))))
    return s ?? yazilmadi('AKTARILIYOR')
  })
  return is ?? yazilmadi('KAPANIS')
}

async function yaz(o: VeriOrtami, oto: OtomatikKayit, taban: AktarimTabani, proje: AktarimProjesi, deneme: AktarimDenemesi): Promise<AktarimEklemeSonucu> {
  const { kimlik } = taban
  const guncel = await projeVerileri(o, kimlik, oto)
  if ('hata' in guncel) return { durum: 'yazılmadı', hata: 'OKUNAMADI' }
  if (copTarihi(guncel.veriler[COP_BOLUMU]) !== null) return { durum: 'yazılmadı', hata: 'COPTE' } // F3-24: önizlemeden sonra çöpe taşındı
  if (deneme.ekleme === undefined) {
    const tarih = o.simdi?.() ?? new Date()
    const veriler = aktarimiUygula(taban.hedef, proje, tarih)
    deneme.ekleme = { tarih: tarih.toISOString(), veriler, kalan: new Set(Object.keys(veriler)), bolumler: [], cakisma: false }
  }
  const e = deneme.ekleme
  if ([...e.kalan].some((b) => guncel.bolumler[b] === undefined)) return { durum: 'yazılmadı', hata: 'OKUNAMADI' }
  const istekler: DegisiklikIstegi[] = []
  for (const bolum of [...e.kalan]) {
    const [t, g, veri] = [taban.bolumler[bolum], guncel.bolumler[bolum], e.veriler[bolum]]
    const { birlesik, cakismalar } = ucYonluBirlestir(t.veri, g.veri, veri)
    const ortak = { kimlik, bolum, tarih: e.tarih, bagli: bagliVeriler(bolum, { ...guncel.veriler, ...e.veriler }) }
    if (cakismalar.length > 0) istekler.push({ ...ortak, dayanak: t.dayanak, dalda: true, onceki: t.veri, veri })
    else if (!isDeepStrictEqual(birlesik, g.veri)) istekler.push({ ...ortak, dayanak: g.dayanak, onceki: g.veri, veri: birlesik })
    else e.kalan.delete(bolum) // projede zaten var
  }
  // Arada beklemeden hepsi birden verilir: kapanış ya hepsini ya hiçbirini görür.
  let hata: string | null = null
  for (const i of istekler) {
    const r = oto.degisiklik(i, true)
    if (r.durum !== 'alındı') hata = r.hata
  }
  for (const { bolum, dalda } of istekler) {
    if (hata === null) await oto.hemenKaydet(kimlik, bolum)
    if (hata !== null || oto.tutulanVeri(kimlik, bolum) !== undefined) {
      oto.geriCek(kimlik, bolum)
      continue
    }
    e.kalan.delete(bolum)
    e.bolumler.push(bolum)
    if (dalda) e.cakisma = true
  }
  return e.kalan.size > 0 ? { durum: 'yazılmadı', hata: hata ?? 'SAKLANAMADI' } : { durum: 'aktarıldı', bolumler: e.bolumler, cakisma: e.cakisma }
}
