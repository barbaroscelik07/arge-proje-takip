import { farkliAlanlar, kartIslemiUygula, ustuneBirlestir, ucYonluBirlestir, type MilestoneTanimi } from '@arge/veri'
import type { BilgiDosyalari, BilgiIstegi, BilgiSonucu } from '../kopru'
import type { OtomatikKayit } from './otomatikKayit'
import { bagliVeriler, degisiklikleriVer, yapilanIslemler } from './projeKartiVerisi'
import { yazmaIsi, type VeriOrtami } from './veriIsleyicileri'

// F3-50: Kartta bir kutu ya da pencere açıkken kart yenilendiyse değişiklik, kullanıcının onu açarken gördüğü hale (taban) göre
// verilir (TASARIM.md "Kayıt kuralları" 4: hiçbir veri sessizce ezilmez). İşlem tabana uygulanır, farkı kartın son haliyle birleştirilir:
// - Başkasının değiştirdiği öteki alanlar kalır; değiştirilmemiş yazı ve başkasının yazdığıyla aynı olan yazı kayıt oluşturmaz.
// - Aynı alanı başkası da değiştirdiyse yazı, tabanın kaydına dayanan bir dal olarak hemen yazılır ve çakışma sorulur. Alandaki
//   değeri bu program yazdıysa (ör. listede; F2-61) soru çıkmaz, son yazılan kalır.
// Dal, bekleyen değişiklikle birleşmemelidir: önce o kaydedilir (hucreDuzenleme.ts ve kartGeriAlma.ts'teki kural).
export async function kutudanDegistir(o: VeriOrtami, oto: OtomatikKayit, istek: BilgiIstegi & { taban: BilgiDosyalari }, simdi = new Date(), tanim: MilestoneTanimi | null = null): Promise<BilgiSonucu> {
  const is = yazmaIsi(o, () => oto.projeIsi<BilgiSonucu>(istek.kimlik, () => ({ durum: 'yazılmadı', hata: 'AKTARILIYOR' }), () => degistir(oto, istek, simdi, tanim)))
  return is ?? { durum: 'yazılmadı', hata: 'KAPANIS' }
}

async function degistir(oto: OtomatikKayit, istek: BilgiIstegi & { taban: BilgiDosyalari }, simdi: Date, tanim: MilestoneTanimi | null): Promise<BilgiSonucu> {
  const { kimlik, dosyalar, taban, islem } = istek
  const s = kartIslemiUygula(Object.fromEntries(Object.entries(taban).map(([d, x]) => [d, x.veri])), islem, simdi)
  if ('hata' in s) return { durum: 'yazılmadı', hata: s.hata }
  const degisen: Record<string, unknown> = {}
  const dallar: string[] = []
  for (const [bolum, veri] of Object.entries(s.degisen)) {
    if (dosyalar[bolum] === undefined || taban[bolum] === undefined) return { durum: 'yazılmadı', hata: 'DOSYA_YOK' }
    const [eski, son] = [taban[bolum].veri, dosyalar[bolum].veri]
    const b = ucYonluBirlestir(eski, son, veri)
    const alanlar = b.cakismalar.flatMap(({ alan, hucreler }) => (hucreler === undefined ? [alan] : farkliAlanlar(eski, son).filter((a) => a === alan || a.startsWith(`${alan}.`) || hucreler.includes(a))))
    if (alanlar.length === 0) degisen[bolum] = b.birlesik
    else if (oto.canli.bizimMi(kimlik, bolum, son, alanlar)) degisen[bolum] = ustuneBirlestir(eski, son, veri)
    else dallar.push(bolum)
  }
  for (const bolum of dallar) {
    if (oto.tutulanVeri(kimlik, bolum) !== undefined) await oto.hemenKaydet(kimlik, bolum)
    if (oto.tutulanVeri(kimlik, bolum) !== undefined) return { durum: 'yazılmadı', hata: 'DEGISTI' }
  }
  const sonuc = degisiklikleriVer(oto, istek, degisen, simdi, tanim, true)
  if (sonuc.durum !== 'alındı') return sonuc
  const verilen = Object.keys(degisen).filter((d) => sonuc.dosyalar[d] !== dosyalar[d])
  if (verilen.length > 0) yapilanIslemler(oto, kimlik).push({ islem, degisen: Object.fromEntries(verilen.map((d) => [d, { once: dosyalar[d].veri, sonra: sonuc.dosyalar[d].veri }])) })
  const veriler = Object.fromEntries(Object.entries(sonuc.dosyalar).map(([d, x]) => [d, x.veri]))
  for (const bolum of dallar) {
    const r = oto.degisiklik({ kimlik, bolum, dayanak: taban[bolum].dayanak, dalda: true, onceki: taban[bolum].veri, veri: s.degisen[bolum], bagli: bagliVeriler(bolum, veriler) }, true)
    if (r.durum !== 'alındı') return { durum: 'yazılmadı', hata: r.hata }
    await oto.hemenKaydet(kimlik, bolum)
  }
  return {
    ...sonuc,
    ...(s.eklenen === undefined ? {} : { eklenen: s.eklenen }),
    ...(dallar.length > 0 ? { cakisma: true } : verilen.length === 0 ? { degismedi: true } : {})
  }
}
