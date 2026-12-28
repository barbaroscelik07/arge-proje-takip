import { bakimDurumu, cakismalariBul, copBilgisi, COP_BOLUMU, copDurumu, projeNumarasi, type CopVerisi } from '@arge/veri'
import type { CopIstegi, CopSonucu } from '../kopru'
import { cakismalariGetir } from './cakismalar'
import { AG_OKUMA_SURESI_MS, bolumuSureliOku } from './hucreDuzenleme'
import type { OtomatikKayit } from './otomatikKayit'
import { devamEdenKendiKaydi, yazmaIsi, type VeriOrtami } from './veriIsleyicileri'

// F3-23: Projelerin çöp kutusuna taşınması ve geri yüklenmesi (TASARIM.md "Projeyi çöp kutusuna taşıma" 3, 4, 8). Projeler
// sırayla yazılır; biri yazılamazsa ötekiler etkilenmez. Yazma kuralları otomatik kayıtta ve merkezi yazma işlevindedir;
// burada dosya yazılmaz.
// - Ağ yoksa kayıt, projenin öteki kayıtları gibi bekleyen klasörüne yazılır ve sonra gönderilir.
// - Hiçbir yere saklanamayan kayıt (ör. bakım açıldı) tutulmaz: proje eski yerinde kalır ve nedeniyle bildirilir.
// - Excel'den aktarımı yazılan proje taşınmaz.
// - Bölümde birleşmemiş dal varsa önce birleştirilir (sorusuzdur); yoksa yeni işlem eski dalla yeniden çakışırdı.
// - Çöpteki projenin öteki bölümlerinde bekleyen değişiklikler olağan yoldan yazılır.
export function copKutusuIsleyici(o: VeriOrtami, oto: OtomatikKayit, okumaSuresi = AG_OKUMA_SURESI_MS): (istek: CopIstegi) => Promise<CopSonucu> {
  let sira: Promise<unknown> = Promise.resolve()
  return (istek) => {
    const bu = sira.then(async (): Promise<CopSonucu> => {
      const sonuc: CopSonucu = { yapilan: [], yazilmayan: [] }
      if (!Array.isArray(istek?.kimlikler) || typeof istek.copte !== 'boolean') return sonuc
      const tarih = (o.simdi?.() ?? new Date()).toISOString()
      for (const kimlik of new Set(istek.kimlikler)) {
        const hata = await yaz(o, oto, kimlik, { cop: { copte: istek.copte, tarih } }, okumaSuresi).catch(() => 'BEKLENMEYEN')
        if (hata === null) sonuc.yapilan.push(kimlik)
        else sonuc.yazilmayan.push({ kimlik, hata })
      }
      return sonuc
    })
    sira = bu
    return bu
  }
}

// Yazılamadıysa nedeni. Proje zaten istenen yerdeyse hiçbir şey yazılmaz.
async function yaz(o: VeriOrtami, oto: OtomatikKayit, kimlik: string, veri: CopVerisi, okumaSuresi: number): Promise<string | null> {
  if (typeof kimlik !== 'string' || projeNumarasi(kimlik) === null) return 'GECERSIZ_PROJE'
  const is = yazmaIsi(o, () =>
    oto.projeIsi<string | null>(kimlik, () => 'AKTARILIYOR', async () => {
      let s = await bolumuSureliOku(o, kimlik, COP_BOLUMU, okumaSuresi)
      if (s !== null && cakismalariBul(s).dalUclari.length > 0) {
        await cakismalariGetir(o, kimlik)
        s = await bolumuSureliOku(o, kimlik, COP_BOLUMU, okumaSuresi)
      }
      if (s === null) return 'OKUNAMADI'
      const kendi = await devamEdenKendiKaydi(o, kimlik, COP_BOLUMU, s.esas?.ad ?? null)
      const son = kendi ?? s.esas
      const simdiki = kendi === undefined ? copDurumu(s) : copBilgisi(kendi.kayit.veri)
      if ((simdiki?.copte ?? false) === veri.cop.copte) return null
      const r = oto.degisiklik({ kimlik, bolum: COP_BOLUMU, dayanak: son?.ad ?? null, onceki: son?.kayit.veri ?? {}, veri, tarih: veri.cop.tarih }, true)
      if (r.durum !== 'alındı') return r.hata
      await oto.hemenKaydet(kimlik, COP_BOLUMU)
      if (oto.tutulanVeri(kimlik, COP_BOLUMU) === undefined) return null
      oto.geriCek(kimlik, COP_BOLUMU) // kapanış başladıysa geri çekilmez: kapanış onu yazar
      return (await bakimDurumu(o.agYolu)).durum === 'açık' ? 'BAKIM' : 'SAKLANAMADI'
    })
  )
  return is ?? 'KAPANIS'
}
