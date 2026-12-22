import type { KopruIslevi } from '../kopru'
import type { BaglantiDurumu } from './baglantiAyari'
import { OzetOkuyucu, yerelOzetListesi } from './ozetOkuyucu'
import { baglantisizIsleyiciler, kanallariKaydet, veriIsleyicileri, type IpcKaydi, type Isleyici } from './veriIsleyicileri'

// F2-22: Köprü işlevleri program açılırken hemen kaydedilir; bağlantı ayarının hazırlanması (ağ klasörünün denetimi)
// beklenmez (TASARIM.md "Genel bakış ekranının okuma yöntemi" 1). Yerel özet listesi ağdan ve bağlantı ayarından
// bağımsızdır, hemen döner. Ağ yoluna gereken işlevler bağlantı hazır olunca çalışır (o zamana kadar bekler).

// Bağlantı hazır olunca çalışan işlevler.
const BAGLANTIYI_BEKLEYENLER: KopruIslevi[] = ['projeOku', 'kaydet', 'yeniProje', 'projeAcildi']

export interface Kurulum {
  okuyucu: OzetOkuyucu | null // ağ yolu varsa özet okuyucusu (başlatılmamış)
}

export function kopruyuKur(ipc: IpcKaydi, baglanti: Promise<BaglantiDurumu>, yerelKok: string, bildir: { ozetlerDegisti: () => void }): Promise<Kurulum> {
  const hazir = baglanti.then((b) => {
    if (!('agYolu' in b)) return { okuyucu: null, isleyiciler: baglantisizIsleyiciler() }
    const ortam = { agYolu: b.agYolu, yerelKok }
    const okuyucu = new OzetOkuyucu(ortam, { degisti: bildir.ozetlerDegisti })
    return { okuyucu, isleyiciler: veriIsleyicileri(ortam, okuyucu) }
  })
  const bekleyen = (ad: KopruIslevi): Isleyici => async (...a) => (await hazir).isleyiciler[ad]!(...a)
  kanallariKaydet(ipc, {
    baglantiDurumu: async () => (await baglanti).durum,
    ozetler: () => yerelOzetListesi(yerelKok),
    ...Object.fromEntries(BAGLANTIYI_BEKLEYENLER.map((ad) => [ad, bekleyen(ad)]))
  })
  return hazir.then(({ okuyucu }) => ({ okuyucu }))
}
