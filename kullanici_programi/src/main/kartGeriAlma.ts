import { isDeepStrictEqual } from 'node:util'
import { farkliAlanlar, ustuneBirlestir, ucYonluBirlestir, type BolumOkumaSonucu, type MilestoneTanimi } from '@arge/veri'
import type { BilgiIstegi, GeriAlmaSonucu } from '../kopru'
import { AG_OKUMA_SURESI_MS, bolumuSureliOku, enYeniAta } from './hucreDuzenleme'
import type { OtomatikKayit } from './otomatikKayit'
import { bagliVeriler, degisiklikleriVer, yapilanIslemler } from './projeKartiVerisi'
import { devamEdenKendiKaydi, yazmaIsi, type VeriOrtami } from './veriIsleyicileri'

// F2-41c: Proje kartında Ctrl+Z: kullanıcının o projenin kartında yaptığı son işlemi geri alır. Kurallar tablodaki geri
// alma ile aynıdır (F2-32): geri alma yeni bir kayıttır, geri alınanın kendisi geri alınamaz.
// - İşlemin farkı (sonra → önce) ekrandaki verinin üstüne uygulanır: başkasının değiştirdiği öteki alanlar ve eklediği
//   satırlar kalır, silinen satır ya da bölüm eski yerine döner.
// - İşlemin değiştirdiği alanı bu arada başkası da değiştirdiyse (D12) onun değeri ezilmez: geri alma, işlemin durduğu
//   kayda dayanan bir dal olarak yazılır ve çakışma sorusu çıkar. O kayıt bulunamazsa geri alınmaz.
// - Alanlar zaten eski değerindeyse bir önceki işleme geçilir.
type Kayit = NonNullable<BolumOkumaSonucu['esas']>

export async function kartiGeriAl(o: VeriOrtami, oto: OtomatikKayit, istek: Pick<BilgiIstegi, 'kimlik' | 'dosyalar'>, simdi = new Date(), tanim: MilestoneTanimi | null = null, okumaSuresi = AG_OKUMA_SURESI_MS): Promise<GeriAlmaSonucu> {
  const is = yazmaIsi(o, () => oto.projeIsi<GeriAlmaSonucu>(istek.kimlik, () => ({ durum: 'yazılmadı', hata: 'AKTARILIYOR' }), () => geriAl(o, oto, istek, simdi, tanim, okumaSuresi)))
  return is ?? { durum: 'yazılmadı', hata: 'KAPANIS' }
}

async function geriAl(o: VeriOrtami, oto: OtomatikKayit, istek: Pick<BilgiIstegi, 'kimlik' | 'dosyalar'>, simdi: Date, tanim: MilestoneTanimi | null, okumaSuresi: number): Promise<GeriAlmaSonucu> {
  const { kimlik, dosyalar } = istek
  const liste = yapilanIslemler(oto, kimlik)
  for (let son = liste.pop(); son !== undefined; son = liste.pop()) {
    const degisen: Record<string, unknown> = {}
    const cakisan: string[] = []
    for (const [bolum, { once, sonra }] of Object.entries(son.degisen)) {
      if (dosyalar[bolum] === undefined) return { durum: 'yazılmadı', hata: 'DOSYA_YOK' }
      const s = ucYonluBirlestir(sonra, dosyalar[bolum].veri, once)
      // F3-28: sütun çakışmasında sütunun ve hücrelerinin değişen alanları
      const alanlar = s.cakismalar.flatMap(({ alan, hucreler }) => (hucreler === undefined ? [alan] : farkliAlanlar(sonra, dosyalar[bolum].veri).filter((a) => a === alan || a.startsWith(`${alan}.`) || hucreler.includes(a))))
      if (alanlar.length > 0 && oto.canli.bizimMi(kimlik, bolum, dosyalar[bolum].veri, alanlar)) degisen[bolum] = ustuneBirlestir(sonra, dosyalar[bolum].veri, once) // F2-61: başka ekranda bu programdan değişmiş
      else if (alanlar.length > 0) cakisan.push(bolum)
      else if (!isDeepStrictEqual(s.birlesik, dosyalar[bolum].veri)) degisen[bolum] = s.birlesik
    }
    if (cakisan.length === 0 && Object.keys(degisen).length === 0) continue
    // Önce bütün dalların dayanağı bulunur: biri bulunamazsa hiçbir dosya değişmez.
    const dallar: { bolum: string; ata: Kayit; veri: unknown }[] = []
    for (const bolum of cakisan) {
      const { once, sonra } = son.degisen[bolum]
      const ata = await islemdenSonrakiKayit(o, oto, kimlik, bolum, once, sonra, okumaSuresi)
      if (ata === null) return { durum: 'yazılmadı', hata: 'DEGISTI' }
      dallar.push({ bolum, ata, veri: ucYonluBirlestir(sonra, ata.kayit.veri, once).birlesik })
    }
    const sonuc = degisiklikleriVer(oto, istek, degisen, simdi, tanim, true)
    if (sonuc.durum !== 'alındı') return sonuc
    const veriler = Object.fromEntries(Object.entries(sonuc.dosyalar).map(([d, x]) => [d, x.veri]))
    for (const { bolum, ata, veri } of dallar) {
      const r = oto.degisiklik({ kimlik, bolum, dayanak: ata.ad, dalda: true, onceki: ata.kayit.veri, veri, bagli: bagliVeriler(bolum, veriler) }, true)
      if (r.durum !== 'alındı') return { durum: 'yazılmadı', hata: r.hata }
      await oto.hemenKaydet(kimlik, bolum)
    }
    return { ...sonuc, islem: son.islem, cakisma: dallar.length > 0 }
  }
  return { durum: 'yok' }
}

// İşlemin değiştirdiği alanların işlemden sonraki değerlerini taşıyan en yeni kayıt. Dal, bekleyen değişiklikle
// birleşmemelidir: önce o kaydedilir.
async function islemdenSonrakiKayit(o: VeriOrtami, oto: OtomatikKayit, kimlik: string, bolum: string, once: unknown, sonra: unknown, okumaSuresi: number): Promise<Kayit | null> {
  if (oto.tutulanVeri(kimlik, bolum) !== undefined) await oto.hemenKaydet(kimlik, bolum)
  if (oto.tutulanVeri(kimlik, bolum) !== undefined) return null
  const s = await bolumuSureliOku(o, kimlik, bolum, okumaSuresi)
  if (s === null || s.esas === null) return null
  const kendi = await devamEdenKendiKaydi(o, kimlik, bolum, s.esas.ad)
  return enYeniAta(s, [s.esas.ad, ...(kendi?.kayit.dayanak ?? [])], (veri) => {
    const b = ucYonluBirlestir(sonra, veri, once)
    return b.cakismalar.length === 0 && !isDeepStrictEqual(b.birlesik, veri)
  })
}
