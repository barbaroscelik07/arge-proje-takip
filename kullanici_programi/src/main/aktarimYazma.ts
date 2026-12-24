import { isDeepStrictEqual } from 'node:util'
import { aktarilanProjeyiOlustur, aktarimHedefi, aktarimiUygula, bakimDurumu, KART_DOSYALARI, ucYonluBirlestir, type AktarimHedefi, type ProjeOlusturmaDenemesi, type YeniOzet } from '@arge/veri'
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
  verilen?: { bolumler: string[]; cakisma: boolean } // var olan projede otomatik kayda verilmiş bölümler
}
export const yeniDeneme = (): AktarimDenemesi => ({ olusturma: {} })

// Aktarılmış proje yeniden denenirse ne proje ne özet ikinci kez yazılır.
export async function aktarilanYeniProje(o: VeriOrtami, proje: AktarimProjesi, deneme: AktarimDenemesi, ozetEklendi?: (ozet: YeniOzet) => Promise<void>): Promise<ArayuzYeniProjeSonucu> {
  const olustur = (tarih?: Date) => aktarilanProjeyiOlustur(o.agYolu, proje, deneme.olusturma, { bakimKoku: o.agYolu, tarih })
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

// api: dosyadaki etkin madde adı. Bir bölümü bile okunamayan projeye aktarım yapılmaz: dolu alan boş sanılabilir.
export async function aktarimTabani(o: VeriOrtami, oto: OtomatikKayit, kimlik: string, api: string | null): Promise<AktarimTabani | { hata: string }> {
  const p = await projeVerileri(o, kimlik, oto)
  if ('hata' in p) return p
  if (p.okunamayanVar || KART_DOSYALARI.some((d) => p.bolumler[d] === undefined)) return { hata: 'OKUNAMADI' }
  return { kimlik, bolumler: p.bolumler, hedef: aktarimHedefi(p.veriler, api) }
}

export type AktarimEklemeSonucu =
  | { durum: 'aktarıldı'; bolumler: string[]; cakisma: boolean } // cakisma: proje açılınca çakışma sorusu çıkar
  | { durum: 'yazılmadı'; hata: string }

// proje: önizlemenin son hali (onizlemeHazirla(…, taban.hedef.mevcut).proje).
// - Projeyi önizlemeden sonra başkası (ya da kullanıcının kendisi) değiştirdiyse farklı alanlar birleşir. Aynı alan
//   farklı değiştiyse hiçbir değer ezilmez: aktarım, önizlemenin dayandığı kayıttan dal olarak yazılır ve çakışma sorusu
//   çıkar (genel birleştirme kuralı).
// - "yazılmadı" dönerse yeniden denenebilir. Otomatik kayda verilmiş ama saklanamamış bölüm (ör. o sırada bakım açıldı)
//   programda tutulur ve kendiliğinden de denenir; yeniden denemede ikinci kez verilmez.
export async function aktarimiEkle(o: VeriOrtami, oto: OtomatikKayit, taban: AktarimTabani, proje: AktarimProjesi, deneme: AktarimDenemesi): Promise<AktarimEklemeSonucu> {
  const { kimlik } = taban
  const is = yazmaIsi(o, async (): Promise<AktarimEklemeSonucu> => {
    if (deneme.verilen === undefined) {
      if ((await bakimDurumu(o.agYolu)).durum === 'açık') return { durum: 'yazılmadı', hata: 'BAKIM' }
      const istekler = await istekleriHazirla(o, oto, taban, proje)
      if ('hata' in istekler) return { durum: 'yazılmadı', hata: istekler.hata }
      // Arada beklemeden hepsi birden verilir: kapanış ya hepsini ya hiçbirini görür.
      for (const i of istekler) {
        const r = oto.degisiklik(i, true)
        if (r.durum !== 'alındı') return { durum: 'yazılmadı', hata: r.hata }
      }
      deneme.verilen = { bolumler: istekler.map((i) => i.bolum), cakisma: istekler.some((i) => i.dalda) }
    }
    const { bolumler, cakisma } = deneme.verilen
    for (const b of bolumler) if (oto.tutulanVeri(kimlik, b) !== undefined) await oto.hemenKaydet(kimlik, b)
    return bolumler.some((b) => oto.tutulanVeri(kimlik, b) !== undefined) ? { durum: 'yazılmadı', hata: 'SAKLANAMADI' } : { durum: 'aktarıldı', bolumler, cakisma }
  })
  return is ?? { durum: 'yazılmadı', hata: 'KAPANIS' }
}

async function istekleriHazirla(o: VeriOrtami, oto: OtomatikKayit, taban: AktarimTabani, proje: AktarimProjesi): Promise<DegisiklikIstegi[] | { hata: string }> {
  const { kimlik } = taban
  const simdi = o.simdi?.() ?? new Date()
  const yeni = aktarimiUygula(taban.hedef, proje, simdi)
  // Kullanıcının bekleyen değişikliği aktarımla tek kayıtta birleşmesin: önce o kaydedilir.
  for (const b of Object.keys(yeni)) {
    if (oto.tutulanVeri(kimlik, b) !== undefined) await oto.hemenKaydet(kimlik, b)
    if (oto.tutulanVeri(kimlik, b) !== undefined) return { hata: 'SAKLANAMADI' }
  }
  const guncel = await projeVerileri(o, kimlik, oto)
  if ('hata' in guncel) return guncel
  if (Object.keys(yeni).some((b) => guncel.bolumler[b] === undefined)) return { hata: 'OKUNAMADI' }
  const istekler: DegisiklikIstegi[] = []
  for (const [bolum, veri] of Object.entries(yeni)) {
    const [t, g] = [taban.bolumler[bolum], guncel.bolumler[bolum]]
    const { birlesik, cakismalar } = ucYonluBirlestir(t.veri, g.veri, veri)
    const ortak = { kimlik, bolum, tarih: simdi.toISOString(), bagli: bagliVeriler(bolum, { ...guncel.veriler, ...yeni }) }
    if (cakismalar.length > 0) istekler.push({ ...ortak, dayanak: t.dayanak, dalda: true, onceki: t.veri, veri })
    else if (!isDeepStrictEqual(birlesik, g.veri)) istekler.push({ ...ortak, dayanak: g.dayanak, onceki: oto.canli.yoldakilersiz(kimlik, bolum, g.veri), veri: birlesik })
  }
  return istekler
}
