import { join } from 'node:path'
import { bellektekileriKlasoreYaz, bosBekleyenDosyalariniSil } from '@arge/veri'
import type { KopruIslevi } from '../kopru'
import type { BaglantiDurumu } from './baglantiAyari'
import { OzetOkuyucu, yerelOzetListesi } from './ozetOkuyucu'
import { OtomatikKayit } from './otomatikKayit'
import { ProgramDurumuIzleyici } from './programDurumu'
import { baglantisizIsleyiciler, izlenenKayit, kanallariKaydet, kapanisiBaslat, kapanistaSurenleriDevral, surenIsleriBekle, veriIsleyicileri, type IpcKaydi, type Isleyici, type SistemIslevleri, type VeriOrtami } from './veriIsleyicileri'

// F2-22: Köprü işlevleri program açılırken hemen kaydedilir; bağlantı ayarının hazırlanması (ağ klasörünün denetimi)
// beklenmez (TASARIM.md "Genel bakış ekranının okuma yöntemi" 1). Yerel özet listesi ağdan ve bağlantı ayarından
// bağımsızdır, hemen döner. Ağ yoluna gereken işlevler bağlantı hazır olunca çalışır (o zamana kadar bekler).

// Bağlantı hazır olunca çalışan işlevler.
// F2-63: Bunlardan biri bağlantıyı beklerken program kapatılırsa kaydedilecek bir şey vardır; kapanış bağlantıyı bekler.
const YAZANLAR: KopruIslevi[] = ['yeniProje', 'bilgiDegistir', 'kartiGeriAl', 'degisiklik', 'hucreleriDegistir', 'cakismaYanitla', 'dokumanHazirla']
const yazmaBekliyorMu = new WeakMap<Promise<Kurulum>, () => boolean>()
const BAGLANTIYI_BEKLEYENLER: KopruIslevi[] = ['projeOku', 'yeniProje', 'projeAcildi', 'projeAyrintisi', 'projeKarti', 'bilgiDegistir', 'kartiGeriAl', 'gecmis', 'dosyaSec', 'dokumanHazirla', 'dokumanVazgec', 'dokumanDurumlari', 'dokumanAc', 'filtreSecenekleri', 'programDurumu', 'degisiklik', 'hucreleriDegistir', 'cakismalar', 'cakismaYanitla', 'aktarimAc', 'aktarimDosyaSec', 'aktarimDosyaEkle', 'aktarimDegistir', 'aktarimOnizle', 'aktarimCevapla', 'aktarimKapat']

export interface Kurulum {
  okuyucu: OzetOkuyucu | null // ağ yolu varsa özet okuyucusu (başlatılmamış)
  izleyici: ProgramDurumuIzleyici // F2-23: uyarıların kaynağı olan durumlar
  otomatik: OtomatikKayit | null // F2-24: otomatik kayıt (ağ yolu yoksa null)
  ortam?: VeriOrtami | null // F2-24 (MIM-54): merkezi yazma işlevinin ortamı (ağ yolu yoksa null)
}

// F2-24 (MIM-55; KARARLAR.md 22.12.2026 16:47): Program kapanırken kapanış üç adımda ve hep bu sırayla yürür:
// (1) dur: ekran düzenlemeye kapanır ve "Kaydediliyor…" gösterilir (MIM-53); tek kapanış işareti konur, yeni yazma
//     isteği ve yeni iş alınmaz; otomatik kaydın zamanlayıcıları durur.
// (2) bekle: süren bütün işler (ağa yazma, geçmiş, özet, bakım denetimi ve gönderim, çakışma birleştirmesi) biter; en
//     fazla sure (15 sn).
// (3) bir kez yaz: bekleme süresi dolduysa süren yazmaların saklanmamış kısımları, sonra otomatik kaydın kalan
//     değişiklikleri sırayla bekleyen\ klasörüne, sonra bellekteki kayıtlar klasöre yazılır. Bu adım yalnızca yerel diske
//     yazar; yerel disk takılırsa diye o da en fazla yazmaSuresi (15 sn) beklenir.
// Bağlantı ayarı hiç hazırlanamadıysa en fazla sure beklenir, kapanış takılmaz. F2-63: Kaydedilecek bir şey yoksa
// beklenmez: bağlantı hazırlanırken yazma isteği gelmediyse ve arkadaki okumalar sürüyorsa (yazmaIsi, arkada) hemen kapanır.
export const KAPANIS_SURESI_MS = 15_000
const enFazla = async <T>(is: Promise<T>, sure: number, yedek: T): Promise<T> => {
  let z: ReturnType<typeof setTimeout> | undefined
  const r = await Promise.race([is.catch(() => yedek), new Promise<T>((c) => (z = setTimeout(() => c(yedek), sure)))])
  clearTimeout(z)
  return r
}
export async function kapanistaKaydet(kurulum: Promise<Kurulum>, yerelKok: string, sure = KAPANIS_SURESI_MS, yazmaSuresi = KAPANIS_SURESI_MS): Promise<void> {
  const k = await enFazla<Kurulum | null>(kurulum, yazmaBekliyorMu.get(kurulum)?.() === false ? 0 : sure, null)
  if (k === null) return
  const { otomatik, izleyici, ortam } = k
  // (1) Dur
  izleyici.kapanisBasladi()
  if (ortam != null) kapanisiBaslat(ortam)
  otomatik?.dur()
  // (2) Bekle
  if (ortam != null) await surenIsleriBekle(ortam, otomatik?.surenIsler() ?? Promise.resolve(), sure)
  // (3) Bir kez yaz
  await enFazla(
    (async () => {
      otomatik?.yazmayaBasla() // devralmayla aynı anda: yazılacaklar belirlenir
      if (ortam != null) await kapanistaSurenleriDevral(ortam)
      await otomatik?.kapat()
      await bellektekileriKlasoreYaz(join(yerelKok, 'bekleyen'))
    })(),
    yazmaSuresi,
    undefined
  )
}

// F2-23a: Açılışta bekleyen\ klasöründeki 0 baytlık dosyalar silinir (ağa ve bağlantı ayarına bağlı değildir).
export function acilisTemizligi(yerelKok: string): Promise<void> {
  return bosBekleyenDosyalariniSil(join(yerelKok, 'bekleyen')).then(
    () => undefined,
    () => undefined
  )
}

// F2-24 (MIM-54): Pencerenin çarpıyla kapatılması ve programın kapatılması. İlk kapanma isteği durdurulur (pencere açık
// kalır, ekranda "Kaydediliyor…" görünür), kapanış kaydı yapılır, bitince program kapanır (cik). Kapanış bittikten
// sonraki kapanma istekleri durdurulmaz. Kapanış sürerken gelen istekler yeni bir kapanış başlatmaz.
export interface KapanmaOlayi {
  preventDefault: () => void
}

export function kapanisDenetimi(kapanis: () => Promise<void>, cik: () => void): (olay: KapanmaOlayi) => void {
  let bitti = false
  let suren: Promise<void> | null = null
  return (olay) => {
    if (bitti) return
    olay.preventDefault()
    suren ??= kapanis()
      .catch(() => undefined)
      .finally(() => {
        bitti = true
        cik()
      })
  }
}

export function kopruyuKur(ipc: IpcKaydi, baglanti: Promise<BaglantiDurumu>, yerelKok: string, bildir: { ozetlerDegisti: () => void; durumDegisti?: () => void }, sistem?: SistemIslevleri): Promise<Kurulum> {
  const hazir = baglanti.then((b) => {
    if (!('agYolu' in b)) {
      const izleyici = new ProgramDurumuIzleyici(null, b.durum)
      return { okuyucu: null, izleyici, otomatik: null, ortam: null, isleyiciler: { ...baglantisizIsleyiciler(), programDurumu: async () => izleyici.durum() } }
    }
    const ortam = { agYolu: b.agYolu, yerelKok }
    const okuyucu: OzetOkuyucu = new OzetOkuyucu(ortam, { degisti: bildir.ozetlerDegisti, yenilendi: () => izleyici.ozetlerYenilendi() })
    const izleyici: ProgramDurumuIzleyici = new ProgramDurumuIzleyici(ortam, b.durum, () => {
      okuyucu.bakimGoruldu(izleyici.durum().bakim) // F2-16f
      bildir.durumDegisti?.()
    })
    const otomatik = new OtomatikKayit({ ...izlenenKayit(ortam, izleyici), saltOkunurDegisti: (projeler) => izleyici.aktarilanlarDegisti(projeler) })
    return { okuyucu, izleyici, otomatik, ortam, isleyiciler: veriIsleyicileri(ortam, okuyucu, izleyici, otomatik, sistem) }
  })
  let canliOzetler: Isleyici | undefined
  void hazir.then((h) => (canliOzetler = h.okuyucu === null ? undefined : h.isleyiciler.ozetler))
  let bekleyenYazma = 0
  const bekleyen = (ad: KopruIslevi): Isleyici => async (...a) => {
    if (YAZANLAR.includes(ad)) bekleyenYazma++
    const h = await hazir
    if (YAZANLAR.includes(ad)) bekleyenYazma--
    return h.isleyiciler[ad]!(...a)
  }
  kanallariKaydet(ipc, {
    baglantiDurumu: async () => (await baglanti).durum,
    ozetler: () => (canliOzetler ?? (() => yerelOzetListesi(yerelKok)))(), // bağlantı hazır olunca programda değişen değerlerle (F2-61)
    ...Object.fromEntries(BAGLANTIYI_BEKLEYENLER.map((ad) => [ad, bekleyen(ad)]))
  })
  const temizlik = acilisTemizligi(yerelKok)
  const kurulum = Promise.all([hazir, temizlik]).then(([{ okuyucu, izleyici, otomatik, ortam }]) => ({ okuyucu, izleyici, otomatik, ortam }))
  yazmaBekliyorMu.set(kurulum, () => bekleyenYazma > 0)
  return kurulum
}
