import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { bakimDurumu, bellektekileriKlasoreYaz, bosBekleyenDosyalariniSil, kimlikYeniYazildi, klasorKimligiBekle, klasorKimligiYaz, klasorKimlikleri, yeniKlasorKimligi } from '@arge/veri'
import { KOPRU_KANALLARI, type AyrilanKayit, type KlasorDegistirmeSonucu, type KlasorYaniti, type KopruIslevi, type RaporIstegi, type SaklananYazi, type Tercihler, type YaziIstegi, type YaziYaniti } from '../kopru'
import { AktarimIsi } from './aktarimIsi'
import { GunlukYedek } from './gunlukYedek'
import { IkinciYedek } from './ikinciYedek'
import { ayrilanKayitlar, ayrilanlariGizle, bekleyenSayisi } from './ayrilanKayitlar'
import type { BaglantiDurumu } from './baglantiAyari'
import { acilisListesi } from './canliOzet'
import { KlasorSoruKutusu } from './klasorSecimi'
import { OzetOkuyucu } from './ozetOkuyucu'
import { OtomatikKayit } from './otomatikKayit'
import { ProgramDurumuIzleyici } from './programDurumu'
import { RaporIsi } from './raporIsi'
import { baglantisizIsleyiciler, bekleyenleriTani, izlenenKayit, kanallariKaydet, kapanisBasladi, kapanisiBaslat, kapanistaSurenleriDevral, surenIsleriBekle, veriIsleyicileri, type IpcKaydi, type Isleyici, type SistemIslevleri, type VeriOrtami } from './veriIsleyicileri'
import { YarimYaziIstegi } from './yarimYaziIstegi'
import { TercihDeposu } from './tercihler'
import { YarimYazilar } from './yarimYazilar'
import { ayniKlasor, etiketOku, GECICI_KLASOR, klasoruEtkinlestir, yoldanEtkinlestir, yoluVar, type Etiket } from './yerelBilgi'

// F2-22: Köprü işlevleri program açılırken hemen kaydedilir; bağlantı ayarının hazırlanması (ağ klasörünün denetimi)
// beklenmez (TASARIM.md "Genel bakış ekranının okuma yöntemi" 1). Yerel özet listesi ağdan ve bağlantı ayarından
// bağımsızdır, hemen döner. Ağ yoluna gereken işlevler bağlantı hazır olunca çalışır (o zamana kadar bekler).

// Bağlantı hazır olunca çalışan işlevler.
// F2-63: Bunlardan biri bağlantıyı beklerken program kapatılırsa kaydedilecek bir şey vardır; kapanış bağlantıyı bekler.
const YAZANLAR: KopruIslevi[] = ['yeniProje', 'bilgiDegistir', 'kartiGeriAl', 'degisiklik', 'hucreleriDegistir', 'cakismaYanitla', 'dokumanHazirla', 'copKutusu']
const yazmaBekliyorMu = new WeakMap<Promise<Kurulum>, () => boolean>()
const BAGLANTIYI_BEKLEYENLER: KopruIslevi[] = ['projeOku', 'yeniProje', 'projeAcildi', 'projeAyrintisi', 'projeKarti', 'bilgiDegistir', 'kartiGeriAl', 'gecmis', 'dosyaSec', 'dokumanHazirla', 'dokumanVazgec', 'dokumanDurumlari', 'dokumanAc', 'adresAc', 'filtreSecenekleri', 'programDurumu', 'degisiklik', 'hucreleriDegistir', 'cakismalar', 'cakismaYanitla', 'aktarimAc', 'aktarimDosyaSec', 'aktarimDosyaEkle', 'aktarimDegistir', 'aktarimOnizle', 'aktarimCevapla', 'aktarimKapat', 'aktarimBaslat', 'aktarimDurdur', 'aktarimYenidenDene', 'aktarimBitir', 'kapanisYanitla', 'copKutusu', 'ayrilanKayitlar', 'ayrilanlariGizle', 'raporAl', 'yedekBilgisi', 'yedekYeriSec']

// F4-16: Program çalışırken başka bir ortak klasöre geçilirse bu nesnenin alanları yenilenir; alanlar saklanmaz, her seferinde
// buradan okunur.
export interface Kurulum {
  okuyucu: OzetOkuyucu | null // ağ yolu varsa özet okuyucusu (başlatılmamış)
  izleyici: ProgramDurumuIzleyici // F2-23: uyarıların kaynağı olan durumlar
  otomatik: OtomatikKayit | null // F2-24: otomatik kayıt (ağ yolu yoksa null)
  ortam?: VeriOrtami | null // F2-24 (MIM-54): merkezi yazma işlevinin ortamı (ağ yolu yoksa null)
  aktarim?: AktarimIsi | null // F3-21: Excel'den aktarım (ağ yolu yoksa null)
  kapanisSorusu?: KapanisSorusu | null // F3-21
  yedek?: GunlukYedek | null // F5-30: günlük yedek (salt okunur çalışırken null)
  gecis?: Promise<void> | null // F4-16: başka bir ortak klasöre geçiliyor
  yarimYazi?: YarimYaziIstegi // F3-42
  yarimYazilar?: YarimYazilar // F3-51
  tercihler?: TercihDeposu // F4-26
  raporlar?: RaporIsi | null // F4-12
  baslat?: () => void // özet okuyucusunu ve günlük yedeği başlatır; geçişte yenileri de başlar
}

// F3-21: Aktarım sürerken program kapatılmak istenirse ekran sorar (TASARIM.md "Excel'den aktarma ekranları" 8). Soru
// yanıtlanmadan aktarım biterse soru kalkar, program açık kalır: kullanıcı kapatmayı onaylamamıştır.
export class KapanisSorusu {
  private yanit: ((kapat: boolean) => void) | null = null
  constructor(
    private readonly aktarim: AktarimIsi,
    private readonly goster: (soruluyor: boolean) => void
  ) {}

  // Sorulacak bir şey yoksa null.
  sor(): Promise<boolean> | null {
    if (!this.aktarim.suruyor) return null
    this.goster(true)
    return new Promise((r) => (this.yanit = r))
  }

  yanitla(kapat: boolean): void {
    if (this.yanit === null) return
    this.yanit(kapat)
    this.yanit = null
    this.goster(false)
  }
}

// F3-51: Program kapatılmadan önce ekrandan istenenler, sırayla: aktarım sorusu, açık penceredeki bilgilerin sorusu, kutudaki
// yarım yazı (TASARIM.md "Ekran salt okunur olurken yarım kalan yazı" 4). Dönen değer: program kapatılsın mı. Yazı, kapanış
// başlamadan verilir; öteki bekleyen değişikliklerle birlikte saklanır.
export async function kapanistanOnce(k: Kurulum): Promise<boolean> {
  const aktarimSorusu = k.kapanisSorusu?.sor() ?? null
  if (aktarimSorusu !== null) {
    if (!(await aktarimSorusu)) return false
    k.aktarim?.durdur() // kullanıcı onayladı: sonraki soru beklenirken kalan projeler aktarılmaz
  }
  return (await k.yarimYazi?.kapanista())?.kapat ?? true
}
// Windows oturumu kapanıyor (bilgisayar kapatılıyor): hiçbir şey sorulmaz. Açık yazılar dönmeden önce saklanmıştır; ekran yazıyı
// verebilirse geçerli olanlar kaydedilir, yalnızca kaydedilemeyenler saklı kalır.
export async function oturumKapaniyor(k: Kurulum): Promise<boolean> {
  k.yarimYazilar?.oturumKapaniyor()
  if ((await k.yarimYazi?.kapanista(true))?.alindi) await k.yarimYazilar?.alindi()
  return true
}

// F2-24 (MIM-55; KARARLAR.md 22.12.2026 16:47): Program kapanırken kapanış üç adımda ve hep bu sırayla yürür:
// (1) dur: ekran düzenlemeye kapanır ve "Kaydediliyor…" gösterilir (MIM-53); tek kapanış işareti konur, yeni yazma
//     isteği ve yeni iş alınmaz; otomatik kaydın zamanlayıcıları durur.
// (2) bekle: süren bütün işler (ağa yazma, geçmiş, özet, bakım denetimi ve gönderim, çakışma birleştirmesi) biter; en
//     fazla sure (15 sn).
// (3) bir kez yaz: bekleme süresi dolduysa süren yazmaların saklanmamış kısımları, sonra otomatik kaydın kalan
//     değişiklikleri sırayla bekleyen\ klasörüne, sonra bellekteki kayıtlar klasöre yazılır. Bu adım yalnızca yerel diske
//     yazar; yerel disk takılırsa diye o da en fazla yazmaSuresi (15 sn) beklenir.
// F3-21: Excel'den aktarım sürüyorsa bu adımlardan önce ekran kapanır ve yazılmakta olan projenin bitmesi beklenir (en fazla
// aktarimSuresi); kalanlar aktarılmaz. Kapanış işareti o sırada konmamıştır: proje yarım kalmaz.
// Bağlantı ayarı hiç hazırlanamadıysa en fazla sure beklenir, kapanış takılmaz. F2-63: Kaydedilecek bir şey yoksa
// beklenmez: bağlantı hazırlanırken yazma isteği gelmediyse ve arkadaki okumalar sürüyorsa (yazmaIsi, arkada) hemen kapanır.
export const KAPANIS_SURESI_MS = 15_000
export const AKTARIM_BEKLEME_MS = 120_000
export const GONDERME_SURESI_MS = 10_000 // F4-40
const enFazla = async <T>(is: Promise<T>, sure: number, yedek: T): Promise<T> => {
  let z: ReturnType<typeof setTimeout> | undefined
  const r = await Promise.race([is.catch(() => yedek), new Promise<T>((c) => (z = setTimeout(() => c(yedek), sure)))])
  clearTimeout(z)
  return r
}
export async function kapanistaKaydet(kurulum: Promise<Kurulum>, yerelKok: string, sure = KAPANIS_SURESI_MS, yazmaSuresi = KAPANIS_SURESI_MS, aktarimSuresi = AKTARIM_BEKLEME_MS): Promise<void> {
  const k = await enFazla<Kurulum | null>(kurulum, yazmaBekliyorMu.get(kurulum)?.() === false ? 0 : sure, null)
  if (k === null) return
  if (k.gecis) await enFazla(k.gecis, sure, undefined) // F4-16
  await kapat(k, yerelKok, sure, yazmaSuresi, aktarimSuresi)
}

async function kapat({ otomatik, izleyici, ortam, aktarim, yedek, yarimYazilar, tercihler, raporlar }: Kurulum, yerelKok: string, sure = KAPANIS_SURESI_MS, yazmaSuresi = KAPANIS_SURESI_MS, aktarimSuresi = AKTARIM_BEKLEME_MS): Promise<void> {
  izleyici.kapanisBasladi()
  yedek?.durdur() // beklenmez; yarım kalan yedek geçersizdir
  if (aktarim?.suruyor) await enFazla(aktarim.durdurVeBekle(), aktarimSuresi, undefined)
  // (1) Dur
  if (ortam != null) kapanisiBaslat(ortam)
  otomatik?.dur()
  // (2) Bekle
  if (raporlar != null) await enFazla(raporlar.bitti(), sure, undefined) // F4-12: yazılmakta olan rapor dosyası yarım kalmasın
  if (ortam != null) await surenIsleriBekle(ortam, otomatik?.surenIsler() ?? Promise.resolve(), sure)
  // (3) Bir kez yaz
  await enFazla(
    (async () => {
      otomatik?.yazmayaBasla() // devralmayla aynı anda: yazılacaklar belirlenir
      if (ortam != null) await kapanistaSurenleriDevral(ortam)
      await otomatik?.kapat()
      await bellektekileriKlasoreYaz(join(yerelKok, 'bekleyen'))
      await yarimYazilar?.bitti()
      await tercihler?.bitti()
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

// F3-21: sor bir soru döndürürse kapanış, kullanıcı onaylarsa başlar; soru açıkken gelen istekler yeni soru açmaz. F3-51: oturum
// kapanıyorsa (oturum) açık soru beklenmez.
export function kapanisDenetimi(kapanis: (oturum: boolean) => Promise<void>, cik: () => void, sor: (oturum: boolean) => Promise<boolean> | null = () => null): (olay: KapanmaOlayi, oturum?: boolean) => void {
  let bitti = false
  let soruluyor = false
  let suren: Promise<void> | null = null
  const kapan = (oturum: boolean): void => {
    suren ??= kapanis(oturum)
      .catch(() => undefined)
      .finally(() => {
        bitti = true
        cik()
      })
  }
  return (olay, oturum = false) => {
    if (bitti) return
    olay.preventDefault()
    if (suren !== null || (soruluyor && !oturum)) return
    const soru = sor(oturum)
    if (soru === null) return kapan(oturum)
    soruluyor = true
    void soru.then((kapat) => {
      soruluyor = false
      if (kapat) kapan(oturum)
    })
  }
}

// F4-16: Ortak klasör değişince ekran baştan yüklenir (ekrandaki proje ve geri alma bilgisi önceki klasöründür). Eski sayfanın
// o arada gönderdiği istekler yeni klasöre uygulanmasın diye her istek, sayfasının numarasını taşır; eskininki yanıtsız kalır.
// Yarım yazıyla ilgili istekler ortak klasöre bağlı değildir ve hep işlenir (F3-51): pencere açıkken klasör değiştiyse eski sayfa
// durur; kapanış sorusunun yanıtı ve kaydedilemeyen yazı ondan gelir. Kişisel tercih de klasöre bağlı değildir (F4-26).
const SAYFADAN_BAGIMSIZ: readonly string[] = [KOPRU_KANALLARI.yaziVerildi, KOPRU_KANALLARI.yaziSakla, KOPRU_KANALLARI.yaziSil, KOPRU_KANALLARI.acikYazilar, KOPRU_KANALLARI.tercihYaz]
export function sayfaKapisi(): { sayfa: () => number; ilerlet: () => void; ipc: (asil: IpcKaydi) => IpcKaydi } {
  let sayfa = 1
  return {
    sayfa: () => sayfa,
    ilerlet: () => void sayfa++,
    ipc: (asil) => ({ handle: (kanal, f) => asil.handle(kanal, (olay, istekSayfasi: unknown, ...a) => (istekSayfasi === sayfa || SAYFADAN_BAGIMSIZ.includes(kanal) ? f(olay, ...a) : new Promise(() => undefined))) })
  }
}

export interface KopruBildirimleri {
  ozetlerDegisti: () => void
  durumDegisti?: () => void
  // F4-16: Program çalışırken başka bir ortak klasöre geçti; ekran baştan yüklenir. ekranHazir (F3-43): ekran az önce yanıt verdi, yüklemeyi
  // kendisi yapar (açık penceredeki yazı kaybolmasın). yazilamiyor: ortak klasöre yazılamıyor.
  klasorDegisti?: (d: { ekranHazir: boolean; yazilamiyor: boolean }) => void
  yaziIstendi?: (istek: YaziIstegi) => void // F3-42
  raporDegisti?: () => void // F4-12
}

// F4-16: Yerel bilgiler ortak klasöre göre ayrılır (yerelBilgi.ts; TASARIM.md "Ortak klasörün kimliği ve yerel bilgiler").
// - Bu yoldan daha önce bağlanıldıysa o klasörün yerel bilgileri ağ beklenmeden açılır; klasör ilk denetimde doğrulanır.
//   Doğrulanmadan ağa hiçbir şey yazılmaz (bakimDurumu her yazmada kimliğe de bakar).
// - Yol yeniyse önce klasörün kimliği okunur (yoksa yazılır). Klasöre ulaşılamıyorsa yerel bilgi açılmaz.
// - Kimlik yazılamıyorsa (bakım ya da yazma hatası) program salt okunur çalışır; yerel bilgilere dokunulmaz.
// - Her düzenli denetimde ve liste yenilemesinden önce kimliğe yeniden bakılır. Klasör değiştiyse süren işler kapanıştaki
//   gibi bitirilir, yerel bilgiler ayrılır, program yeni klasörle sürer.
// ayardakiYol: ayar dosyasındaki yol, ağ denetimi beklenmeden (açılıştaki liste için).
export function kopruyuKur(ipc: IpcKaydi, baglanti: Promise<BaglantiDurumu>, yerelKok: string, bildir: KopruBildirimleri, sistem?: SistemIslevleri, ayardakiYol: Promise<string | null> = baglanti.then((b) => ('agYolu' in b ? b.agYolu : null)), klasorSorusu = new KlasorSoruKutusu()): Promise<Kurulum> {
  type Parcalar = Pick<Kurulum, 'okuyucu' | 'izleyici' | 'otomatik' | 'ortam' | 'aktarim' | 'kapanisSorusu' | 'yedek'> & { isleyiciler: Partial<Record<KopruIslevi, Isleyici>> }
  let isleyiciler: Parcalar['isleyiciler'] = {}
  const yarimYazi = new YarimYaziIstegi(bildir.yaziIstendi) // F3-42
  const yarimYazilar = new YarimYazilar(yerelKok) // F3-51
  const tercihler = new TercihDeposu(yerelKok) // F4-26
  const raporlar = sistem?.rapor === undefined ? null : new RaporIsi(tercihler, { ...sistem.rapor, ac: sistem.ac }, bildir.raporDegisti) // F4-12
  let basladi = false
  const k: Kurulum = {
    okuyucu: null,
    izleyici: new ProgramDurumuIzleyici(null, 'hazır'),
    otomatik: null,
    yarimYazi,
    yarimYazilar,
    tercihler,
    raporlar,
    baslat: () => {
      basladi = true
      k.okuyucu?.baslat()
      k.yedek?.baslat()
    }
  }
  const kullan = ({ isleyiciler: i, ...parcalar }: Parcalar): void => {
    Object.assign(k, parcalar)
    isleyiciler = i
  }
  const ortamsiz = (durum: BaglantiDurumu['durum'], klasoruDenetle?: () => Promise<unknown>): Parcalar => {
    const izleyici = new ProgramDurumuIzleyici(null, durum, bildir.durumDegisti, { klasoruDenetle })
    return { okuyucu: null, izleyici, otomatik: null, ortam: null, aktarim: null, kapanisSorusu: null, yedek: null, isleyiciler: { ...baglantisizIsleyiciler(), programDurumu: async () => izleyici.durum() } }
  }

  const hazir = baglanti.then(async (b) => {
    if (!('agYolu' in b)) return kullan(ortamsiz(b.durum))
    const { agYolu } = b
    let nesil = 0
    let etiket: Etiket | null = null // yerel bilgilerin klasörü; null: henüz bilinmiyor ya da kimlik yazılamıyor
    let yazilacakKimlik: string | null = null
    let sonDogrulama = 0
    let suren: Promise<boolean> | null = null

    const ortamli = (durum: BaglantiDurumu['durum']): Parcalar => {
      const ortam: VeriOrtami = { agYolu, yerelKok: etiket === null ? join(yerelKok, GECICI_KLASOR) : yerelKok, nesil: nesil++ }
      klasorKimligiBekle(agYolu, etiket?.kimlikler ?? [], etiket?.yazildi)
      const okuyucu: OzetOkuyucu = new OzetOkuyucu(ortam, {
        degisti: bildir.ozetlerDegisti,
        yenilendi: () => izleyici.ozetlerYenilendi(),
        okunamadi: () => izleyici.ozetlerOkunamadi(),
        once: async () => Date.now() - sonDogrulama < 5_000 || denetle()
      })
      const izleyici: ProgramDurumuIzleyici = new ProgramDurumuIzleyici(
        ortam,
        durum,
        () => {
          okuyucu.bakimGoruldu(izleyici.durum().bakim) // F2-16f
          bildir.durumDegisti?.()
        },
        { klasoruDenetle: denetle, ...(etiket === null ? { kimlikYok: true } : {}) }
      )
      const otomatik = new OtomatikKayit({ ...izlenenKayit(ortam, izleyici), saltOkunurDegisti: (projeler) => izleyici.aktarilanlarDegisti(projeler) })
      const aktarim: AktarimIsi = new AktarimIsi(ortam, otomatik, {
        degisti: (d) => {
          izleyici.aktarimDegisti(d)
          if (!aktarim.suruyor) kapanisSorusu.yanitla(false)
        },
        ozetEklendi: (ozet) => okuyucu.ozetEklendi(ozet),
        yaziyiAl: (kimlik) => yarimYazi.al(kimlik)
      })
      const ikinci = new IkinciYedek(ortam, { kimlikler: () => etiket?.kimlikler ?? [], degisti: (u) => izleyici.yedekBilgisiDegisti(u) }) // F5-37
      const kapanisSorusu = new KapanisSorusu(aktarim, (s) => izleyici.kapanisSoruluyor(s))
      return {
        okuyucu,
        izleyici,
        otomatik,
        ortam,
        aktarim,
        kapanisSorusu,
        yedek: etiket === null ? null : new GunlukYedek(ortam, { uyari: (u) => izleyici.yedekUyarisiDegisti(u), ikinci: (alindi) => void ikinci.bak(alindi) }),
        isleyiciler: {
          ...veriIsleyicileri(ortam, okuyucu, izleyici, otomatik, sistem, aktarim, ikinci),
          yedekBilgisi: () => ikinci.bilgi(), // F5-37
          yedekYeriSec: async () => (sistem?.yedekYeri === undefined ? 'vazgeçildi' : ikinci.sec(sistem.yedekYeri)),
          kapanisYanitla: async (kapat: boolean) => kapanisSorusu.yanitla(kapat === true),
          ayrilanKayitlar: ayrilanlar, // F4-17
          raporAl: async (istek: RaporIstegi) => {
            const kaynak = { o: ortam, oto: otomatik, kimlikler: () => etiket?.kimlikler ?? [], agYok: () => izleyici.durum().baglanti !== 'hazır' || izleyici.durum().listeOkunamadi === true, aktariliyor: (p: string) => izleyici.durum().aktarilanProjeler?.includes(p) === true }
            return (await raporlar?.al(kaynak, istek)) ?? false
          },
          ayrilanlariGizle: async () => {
            if (etiket !== null) await ayrilanlariGizle(yerelKok, etiket).catch(() => undefined)
            await ayrilanlariSay()
          }
        }
      }
    }

    // F4-17: Önceki klasörlere yazılamamış değişiklikler. Bağlı olunan klasör doğrulanınca sayılır.
    const ayrilanlar = async (): Promise<AyrilanKayit[]> => (etiket === null ? [] : ayrilanKayitlar(yerelKok, etiket).catch(() => []))
    const ayrilanlariSay = async (): Promise<void> => {
      const izleyici = k.izleyici
      izleyici.ayrilanSayisi((await ayrilanlar()).length)
    }

    // Bağlı olunan klasörün kimlikleri; yoksa yazılır. null: yazılamadı.
    const kimlikleriBul = async (): Promise<{ kimlikler: string[]; yazildi?: number } | null> => {
      const kimlikler = await klasorKimlikleri(agYolu)
      if (kimlikler.length > 0) return { kimlikler }
      if (etiket !== null && kimlikYeniYazildi(etiket.yazildi ?? null)) return { kimlikler: etiket.kimlikler } // listede henüz görünmüyor
      if ((await bakimDurumu(agYolu, { kimliksiz: true })).durum !== 'kapalı') return null
      yazilacakKimlik ??= yeniKlasorKimligi() // yanıtı gelmeyen yazma aynı adla yinelenir
      try {
        await klasorKimligiYaz(agYolu, yazilacakKimlik)
      } catch {
        return null
      }
      const yazildi = { kimlikler: [yazilacakKimlik], yazildi: Date.now() }
      yazilacakKimlik = null
      return yazildi
    }

    // Kullanılan ortam bağlı olunan klasörün mü. Değilse doğrusuna geçer.
    const denetle = (): Promise<boolean> =>
      (suren ??= (async () => {
        if (k.ortam && kapanisBasladi(k.ortam)) return false
        const b = await kimlikleriBul().catch(() => undefined)
        if (b === undefined) return false // klasör okunamadı
        const listedeYok = etiket !== null && kimlikYeniYazildi(etiket.yazildi ?? null) && b !== null && !ayniKlasor(etiket, b.kimlikler)
        if (b !== null && etiket !== null && (listedeYok || ayniKlasor(etiket, b.kimlikler))) {
          if (!listedeYok && (sonDogrulama === 0 || !b.kimlikler.every((x) => etiket!.kimlikler.includes(x)))) {
            etiket = await klasoruEtkinlestir(yerelKok, agYolu, b.kimlikler).catch(() => etiket)
            klasorKimligiBekle(agYolu, etiket!.kimlikler, etiket!.yazildi)
            void ayrilanlariSay()
          }
          sonDogrulama = Date.now()
          return true
        }
        if (b === null && k.ortam && etiket === null) return true // salt okunur çalışma sürüyor
        await (k.gecis = gec(b).finally(() => (k.gecis = null)))
        return false
      })().finally(() => (suren = null)))

    // F3-44: Önceki çalışmada bekletilmiş değişiklikler ekran açılmadan tanınır.
    const ortamiAc = async (p: Parcalar): Promise<void> => {
      const bekleyenVar = await bekleyenleriTani(p.ortam!, p.otomatik!)
      kullan(p)
      if (bekleyenVar) bildir.ozetlerDegisti()
    }

    const gec = async (b: { kimlikler: string[]; yazildi?: number } | null): Promise<void> => {
      const eski = { ...k }
      const eskiEtiket = etiket
      let ekranHazir = false
      if (eski.ortam && eskiEtiket !== null) {
        ekranHazir = await yarimYazi.al()
        await kapat(eski, yerelKok) // önceki klasörün değişiklikleri kendi yerine yazılır
      }
      etiket = null
      if (b !== null) {
        // Yerel diske yazılamadı ya da eski bilgilerin klasörü bulunamadıysa sonraki denetimde yeniden denenir.
        etiket = await klasoruEtkinlestir(yerelKok, agYolu, b.kimlikler, b.yazildi).catch(() => null)
        if (etiket !== null) sonDogrulama = Date.now()
      }
      if (etiket === null && eskiEtiket === null && eski.ortam) return // salt okunur çalışma sürüyor
      if (eski.ortam) kapanisiBaslat(eski.ortam)
      eski.okuyucu?.durdur()
      if (etiket === null) await rm(join(yerelKok, GECICI_KLASOR), { recursive: true, force: true }).catch(() => undefined) // önceki kullanımdan kalan, başka klasörün olabilir
      await ortamiAc(ortamli('hazır'))
      void ayrilanlariSay()
      if (basladi) k.baslat?.()
      if (eskiEtiket !== null) bildir.klasorDegisti?.({ ekranHazir, yazilamiyor: etiket === null })
      bildir.ozetlerDegisti()
      bildir.durumDegisti?.()
    }

    etiket = await yoldanEtkinlestir(yerelKok, agYolu).catch(() => null)
    if (etiket !== null) {
      await ortamiAc(ortamli(b.durum))
      // F4-39: Klasör açılırken seçildiyse ekrandaki ilk liste önceki yolundur (boştur); özetler sonradan değişmezse yenilenmezdi.
      const ilkYol = await ayardakiYol
      if (ilkYol === null || !yoluVar(etiket, ilkYol)) bildir.ozetlerDegisti()
      return
    }
    kullan(ortamsiz('ulaşılamıyor', denetle))
    if (b.durum === 'hazır') await denetle()
  })

  // Açılışta liste ağ beklenmeden gösterilir: yerel bilgiler ayardaki yolun klasörününse.
  const ilkListe = async (): Promise<unknown> => {
    const [yol, e] = await Promise.all([ayardakiYol, etiketOku(yerelKok).catch(() => null)])
    return yol !== null && e !== null && yoluVar(e, yol) ? acilisListesi(yerelKok) : []
  }
  // F4-40: Klasör değişmeden önce bekleyenler son kez gönderilir (en fazla GONDERME_SURESI_MS); gönderilemeyenler sayılır.
  const gonderVeSay = async (): Promise<number> => {
    await enFazla((async () => (await k.otomatik?.hepsiniKaydet(), await k.izleyici.denetle()))(), GONDERME_SURESI_MS, undefined)
    return k.ortam == null || k.otomatik == null ? 0 : bekleyenSayisi(k.ortam.yerelKok).catch(() => 0)
  }
  let klasorDegisiyor = false
  const klasorDegistir = async (): Promise<KlasorDegistirmeSonucu> => {
    if (klasorDegisiyor || k.aktarim?.suruyor || sistem?.ortakKlasor === undefined) return 'değişmedi'
    klasorDegisiyor = true
    try {
      return await sistem.ortakKlasor.degistir(gonderVeSay)
    } finally {
      klasorDegisiyor = false
    }
  }
  let bekleyenYazma = 0
  const bekleyen = (ad: KopruIslevi): Isleyici => async (...a) => {
    if (YAZANLAR.includes(ad)) bekleyenYazma++
    await hazir
    if (YAZANLAR.includes(ad)) bekleyenYazma--
    return isleyiciler[ad]!(...a)
  }
  kanallariKaydet(ipc, {
    baglantiDurumu: async () => (await baglanti).durum,
    yaziVerildi: async (no: number, yanit?: YaziYaniti) => yarimYazi.verildi(no, yanit),
    saklananYazilar: () => yarimYazilar.oku(),
    yaziSakla: (yazi: SaklananYazi) => yarimYazilar.sakla(yazi),
    yaziSil: (no: string) => yarimYazilar.sil(no),
    acikYazilar: async (liste: SaklananYazi[]) => yarimYazilar.acikYazilar(liste),
    tercihler: () => tercihler.oku(),
    tercihYaz: (t: Tercihler) => tercihler.yaz(t),
    klasorSorusu: async () => klasorSorusu.soru(), // F4-39: bağlantı hazırlanırken sorulur
    klasorYanitla: async (no: number, yanit: KlasorYaniti) => klasorSorusu.yanitla(no, yanit),
    ortakKlasor: async () => sistem?.ortakKlasor?.yol() ?? null, // F4-40
    klasorDegistir,
    raporKlasoru: async () => raporlar?.klasor() ?? '', // F4-12
    raporKlasoruSec: async () => raporlar?.klasorSec() ?? '',
    raporDurumu: async () => raporlar?.durum() ?? null,
    raporAc: async (ne: 'dosya' | 'klasor') => void (await (ne === 'dosya' ? raporlar?.dosyaAc() : raporlar?.klasorAc())),
    raporKapat: async () => raporlar?.kapat(),
    ozetler: () => (k.okuyucu === null ? ilkListe() : isleyiciler.ozetler!()), // bağlantı hazır olunca programda değişen değerlerle (F2-61)
    ...Object.fromEntries(BAGLANTIYI_BEKLEYENLER.map((ad) => [ad, bekleyen(ad)]))
  })
  const temizlik = acilisTemizligi(yerelKok)
  const kurulum = Promise.all([hazir, temizlik]).then(() => k)
  yazmaBekliyorMu.set(kurulum, () => bekleyenYazma > 0)
  return kurulum
}
