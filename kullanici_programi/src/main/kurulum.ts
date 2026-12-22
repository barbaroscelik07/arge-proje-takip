import { join } from 'node:path'
import { bosBekleyenDosyalariniSil } from '@arge/veri'
import type { KopruIslevi } from '../kopru'
import type { BaglantiDurumu } from './baglantiAyari'
import { OzetOkuyucu, yerelOzetListesi } from './ozetOkuyucu'
import { ProgramDurumuIzleyici } from './programDurumu'
import { baglantisizIsleyiciler, kanallariKaydet, veriIsleyicileri, type IpcKaydi, type Isleyici } from './veriIsleyicileri'

// F2-22: Köprü işlevleri program açılırken hemen kaydedilir; bağlantı ayarının hazırlanması (ağ klasörünün denetimi)
// beklenmez (TASARIM.md "Genel bakış ekranının okuma yöntemi" 1). Yerel özet listesi ağdan ve bağlantı ayarından
// bağımsızdır, hemen döner. Ağ yoluna gereken işlevler bağlantı hazır olunca çalışır (o zamana kadar bekler).

// Bağlantı hazır olunca çalışan işlevler.
const BAGLANTIYI_BEKLEYENLER: KopruIslevi[] = ['projeOku', 'kaydet', 'yeniProje', 'projeAcildi', 'programDurumu']

export interface Kurulum {
  okuyucu: OzetOkuyucu | null // ağ yolu varsa özet okuyucusu (başlatılmamış)
  izleyici: ProgramDurumuIzleyici // F2-23: uyarıların kaynağı olan durumlar
}

// F2-23a: Açılışta bekleyen\ klasöründeki 0 baytlık dosyalar silinir (ağa ve bağlantı ayarına bağlı değildir).
export function acilisTemizligi(yerelKok: string): Promise<void> {
  return bosBekleyenDosyalariniSil(join(yerelKok, 'bekleyen')).then(
    () => undefined,
    () => undefined
  )
}

export function kopruyuKur(ipc: IpcKaydi, baglanti: Promise<BaglantiDurumu>, yerelKok: string, bildir: { ozetlerDegisti: () => void; durumDegisti?: () => void }): Promise<Kurulum> {
  const hazir = baglanti.then((b) => {
    if (!('agYolu' in b)) {
      const izleyici = new ProgramDurumuIzleyici(null, b.durum)
      return { okuyucu: null, izleyici, isleyiciler: { ...baglantisizIsleyiciler(), programDurumu: async () => izleyici.durum() } }
    }
    const ortam = { agYolu: b.agYolu, yerelKok }
    const okuyucu = new OzetOkuyucu(ortam, { degisti: bildir.ozetlerDegisti })
    const izleyici = new ProgramDurumuIzleyici(ortam, b.durum, bildir.durumDegisti)
    return { okuyucu, izleyici, isleyiciler: veriIsleyicileri(ortam, okuyucu, izleyici) }
  })
  const bekleyen = (ad: KopruIslevi): Isleyici => async (...a) => (await hazir).isleyiciler[ad]!(...a)
  kanallariKaydet(ipc, {
    baglantiDurumu: async () => (await baglanti).durum,
    ozetler: () => yerelOzetListesi(yerelKok),
    ...Object.fromEntries(BAGLANTIYI_BEKLEYENLER.map((ad) => [ad, bekleyen(ad)]))
  })
  const temizlik = acilisTemizligi(yerelKok)
  return Promise.all([hazir, temizlik]).then(([{ okuyucu, izleyici }]) => ({ okuyucu, izleyici }))
}
