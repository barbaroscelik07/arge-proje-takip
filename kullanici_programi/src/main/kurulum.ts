import { join } from 'node:path'
import { bellektekileriKlasoreYaz, bosBekleyenDosyalariniSil } from '@arge/veri'
import type { KopruIslevi } from '../kopru'
import type { BaglantiDurumu } from './baglantiAyari'
import { OzetOkuyucu, yerelOzetListesi } from './ozetOkuyucu'
import { OtomatikKayit } from './otomatikKayit'
import { ProgramDurumuIzleyici } from './programDurumu'
import { baglantisizIsleyiciler, izlenenKayit, kanallariKaydet, veriIsleyicileri, type IpcKaydi, type Isleyici } from './veriIsleyicileri'

// F2-22: Köprü işlevleri program açılırken hemen kaydedilir; bağlantı ayarının hazırlanması (ağ klasörünün denetimi)
// beklenmez (TASARIM.md "Genel bakış ekranının okuma yöntemi" 1). Yerel özet listesi ağdan ve bağlantı ayarından
// bağımsızdır, hemen döner. Ağ yoluna gereken işlevler bağlantı hazır olunca çalışır (o zamana kadar bekler).

// Bağlantı hazır olunca çalışan işlevler.
const BAGLANTIYI_BEKLEYENLER: KopruIslevi[] = ['projeOku', 'kaydet', 'yeniProje', 'projeAcildi', 'programDurumu', 'degisiklik', 'cakismalar', 'cakismaYanitla']

export interface Kurulum {
  okuyucu: OzetOkuyucu | null // ağ yolu varsa özet okuyucusu (başlatılmamış)
  izleyici: ProgramDurumuIzleyici // F2-23: uyarıların kaynağı olan durumlar
  otomatik: OtomatikKayit | null // F2-24: otomatik kayıt (ağ yolu yoksa null)
}

// F2-24: Program kapanırken bekleyen değişiklikler bekleyen\ klasörüne, sonra bellekteki kayıtlar da klasöre yazılır.
// En fazla KAPANIS_SURESI_MS beklenir (ör. bağlantı ayarı hiç hazırlanamadıysa kapanış takılmaz). Kapanış başlayınca
// ekran düzenlemeye kapanır ve "Kaydediliyor…" gösterilir; yeni değişiklik alınmaz (MIM-53).
export const KAPANIS_SURESI_MS = 15_000
export async function kapanistaKaydet(kurulum: Promise<Kurulum>, yerelKok: string, sure = KAPANIS_SURESI_MS): Promise<void> {
  const is = (async () => {
    const { otomatik, izleyici } = await kurulum
    izleyici.kapanisBasladi()
    await otomatik?.kapat()
    await bellektekileriKlasoreYaz(join(yerelKok, 'bekleyen'))
  })()
  let z: ReturnType<typeof setTimeout> | undefined
  await Promise.race([is.catch(() => undefined), new Promise<void>((r) => (z = setTimeout(r, sure)))])
  clearTimeout(z)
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
      return { okuyucu: null, izleyici, otomatik: null, isleyiciler: { ...baglantisizIsleyiciler(), programDurumu: async () => izleyici.durum() } }
    }
    const ortam = { agYolu: b.agYolu, yerelKok }
    const okuyucu = new OzetOkuyucu(ortam, { degisti: bildir.ozetlerDegisti })
    const izleyici = new ProgramDurumuIzleyici(ortam, b.durum, bildir.durumDegisti)
    const otomatik = new OtomatikKayit(izlenenKayit(ortam, izleyici))
    return { okuyucu, izleyici, otomatik, isleyiciler: veriIsleyicileri(ortam, okuyucu, izleyici, otomatik) }
  })
  const bekleyen = (ad: KopruIslevi): Isleyici => async (...a) => (await hazir).isleyiciler[ad]!(...a)
  kanallariKaydet(ipc, {
    baglantiDurumu: async () => (await baglanti).durum,
    ozetler: () => yerelOzetListesi(yerelKok),
    ...Object.fromEntries(BAGLANTIYI_BEKLEYENLER.map((ad) => [ad, bekleyen(ad)]))
  })
  const temizlik = acilisTemizligi(yerelKok)
  return Promise.all([hazir, temizlik]).then(([{ okuyucu, izleyici, otomatik }]) => ({ okuyucu, izleyici, otomatik }))
}
