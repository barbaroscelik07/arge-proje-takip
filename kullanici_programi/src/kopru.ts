import type { DokumanBagYeri, DosyaBagi, EklenenAlanTuru, GecmisSatiri, GuncellemeGerekiyor, KartBilgiBolumu, KartDokumani, KartEtkinMadde, KartGorevi, KartGorunumu, KartIslemi, KartMensei, KartTabloSatiri, KartTablosuGorunumu, KartUstBolumu, KayitYazmaSonucu, ProjeAyrintisi, ProjeOzeti, SiparisSutunu, TabloAlani, TabloDegeri, TabloYeri, UreticiSecimi, YedekUyarisi, YeniProjeSonucu } from '@arge/veri'

export type { TabloAlani, TabloDegeri } // F2-29
export type { DokumanBagYeri, DosyaBagi, EklenenAlanTuru, KartBilgiBolumu, KartDokumani, KartEtkinMadde, KartGorevi, KartGorunumu, KartIslemi, KartMensei, KartTabloSatiri, KartTablosuGorunumu, SiparisSutunu, TabloYeri, UreticiSecimi } // F2-34 – F2-42
export type { ProjeOzeti } // F2-26: özetin içeriği (F2-20)

// F2-02: Ana süreç ile arayüz arasındaki köprü (kanal adları ve türler). Arayüz dosyalara doğrudan erişmez; her şey
// bu köprüdeki işlevlerle ana süreçte yapılır. Bu dosya arayüz ve preload tarafından da kullanıldığı için yalnızca
// sabit ve tür içerir (veri katmanından yalnızca tür alınır; Node.js kodu yoktur).
export const PENCERE_BASLIGI = 'ARGE Proje Takip Programı'

// F2-04: Bağlantı durumu (ağ klasörüne ulaşılıyor mu). Arayüz ağ yolunu görmez; yalnızca durumu alır.
export const BAGLANTI_DURUMU_KANALI = 'arge:baglanti-durumu'
export type ArayuzBaglantiDurumu = 'hazır' | 'ulaşılamıyor' | 'yol girilmedi' | 'ayar okunamadı' | 'ayar yazılamadı'

// F2-21: Köprünün kanalları. Her işlev ana süreçte, ipcMain.handle ile karşılanır.
export const KOPRU_KANALLARI = {
  baglantiDurumu: BAGLANTI_DURUMU_KANALI,
  projeOku: 'arge:proje-oku',
  yeniProje: 'arge:yeni-proje',
  ozetler: 'arge:ozetler', // F2-22
  projeAcildi: 'arge:proje-acildi', // F2-22
  projeAyrintisi: 'arge:proje-ayrintisi', // F2-27
  projeKarti: 'arge:proje-karti', // F2-33
  bilgiDegistir: 'arge:bilgi-degistir', // F2-34
  kartiGeriAl: 'arge:karti-geri-al', // F2-41c
  gecmis: 'arge:gecmis', // F2-43
  dosyaSec: 'arge:dosya-sec', // F2-42
  dokumanHazirla: 'arge:dokuman-hazirla', // F2-42
  dokumanVazgec: 'arge:dokuman-vazgec', // F2-42
  dokumanDurumlari: 'arge:dokuman-durumlari', // F2-42
  dokumanAc: 'arge:dokuman-ac', // F2-42
  adresAc: 'arge:adres-ac', // F3-31
  filtreSecenekleri: 'arge:filtre-secenekleri', // F2-27
  programDurumu: 'arge:program-durumu', // F2-23
  degisiklik: 'arge:degisiklik', // F2-24
  hucreleriDegistir: 'arge:hucreleri-degistir', // F2-29
  copKutusu: 'arge:cop-kutusu', // F3-23
  cakismalar: 'arge:cakismalar', // F2-25
  cakismaYanitla: 'arge:cakisma-yanitla', // F2-25
  aktarimAc: 'arge:aktarim-ac', // F3-19
  aktarimDosyaSec: 'arge:aktarim-dosya-sec', // F3-19
  aktarimDosyaEkle: 'arge:aktarim-dosya-ekle', // F3-19
  aktarimDegistir: 'arge:aktarim-degistir', // F3-19
  aktarimOnizle: 'arge:aktarim-onizle', // F3-20
  aktarimCevapla: 'arge:aktarim-cevapla', // F3-20
  aktarimKapat: 'arge:aktarim-kapat', // F3-19
  aktarimBaslat: 'arge:aktarim-baslat', // F3-21
  aktarimDurdur: 'arge:aktarim-durdur', // F3-21
  aktarimYenidenDene: 'arge:aktarim-yeniden-dene', // F3-21
  aktarimBitir: 'arge:aktarim-bitir', // F3-21
  kapanisYanitla: 'arge:kapanis-yanitla', // F3-21
  ayrilanKayitlar: 'arge:ayrilan-kayitlar', // F4-17
  ayrilanlariGizle: 'arge:ayrilanlari-gizle', // F4-17
  yaziVerildi: 'arge:yazi-verildi', // F3-42
  saklananYazilar: 'arge:saklanan-yazilar', // F3-51
  yaziSakla: 'arge:yazi-sakla', // F3-51
  yaziSil: 'arge:yazi-sil', // F3-51
  acikYazilar: 'arge:acik-yazilar', // F3-51
  tercihler: 'arge:tercihler', // F4-26
  tercihYaz: 'arge:tercih-yaz', // F4-26
  klasorSorusu: 'arge:klasor-sorusu', // F4-39
  klasorYanitla: 'arge:klasor-yanitla', // F4-39
  raporKlasoru: 'arge:rapor-klasoru', // F4-12
  raporKlasoruSec: 'arge:rapor-klasoru-sec', // F4-12
  raporAl: 'arge:rapor-al', // F4-12
  raporDurumu: 'arge:rapor-durumu', // F4-12
  raporAc: 'arge:rapor-ac', // F4-12
  raporKapat: 'arge:rapor-kapat', // F4-12
  ortakKlasor: 'arge:ortak-klasor', // F4-40
  klasorDegistir: 'arge:klasor-degistir', // F4-40
  yedekBilgisi: 'arge:yedek-bilgisi', // F5-37
  yedekYeriSec: 'arge:yedek-yeri-sec' // F5-37
} as const
export type KopruIslevi = keyof typeof KOPRU_KANALLARI

// F2-22: Ana süreçten arayüze giden bildirimler.
// F4-16: Açılan sayfanın numarası (preload; kurulum.ts → sayfaKapisi)
export const SAYFA_KANALI = 'arge:sayfa'
export const OLAY_KANALLARI = {
  ozetlerDegisti: 'arge:ozetler-degisti',
  durumDegisti: 'arge:durum-degisti', // F2-23
  yaziIstendi: 'arge:yazi-istendi', // F3-42
  klasorDegisti: 'arge:klasor-degisti', // F3-43
  klasorSorusuDegisti: 'arge:klasor-sorusu-degisti', // F4-39
  raporDegisti: 'arge:rapor-degisti' // F4-12
} as const

// F4-39: Ortak klasör seçilirken ya da açılışta sorulan soru (main/klasorSecimi.ts). yol: sorulan klasör. acilista: kayıtlı klasörde proje
// yok, yakınında var.
export type KlasorSorusu =
  | { no: number; tur: 'bakiliyor' | 'bos' | 'okunamadi'; yol: string }
  | { no: number; tur: 'yakinda'; yol: string; adaylar: { yol: string; projeSayisi: number }[]; acilista?: true }
  | { no: number; tur: 'degistir'; yol: string; projeSayisi: number; bekleyen: number } // F4-40: onay; bekleyen: eski klasöre yazılamamış değişiklik
export type KlasorYaniti = { tur: 'kullan'; yol: string } | { tur: 'baska' | 'bos' | 'kal' | 'yeniden' | 'degistir' | 'kapat' }
export type KlasorDegistirmeSonucu = 'değişti' | 'değişmedi' | 'yazılamadı' // F4-40; değişti: program yeniden açılıyor

// F5-37: Kişisel Ayarlar › "Yedek" bölümü. Zamanlar ISO 8601; null: henüz alınmadı.
export interface YedekBilgisi {
  yer: string | null // null: seçilmemiş
  sonGunluk: string | null
  sonDokuman: string | null // F5-38
  alinamayanlar: string[] // F5-38: son doküman yedeğinde alınamayan dokümanların adları
}
// kaydedilemedi: klasör uygun ama yer ortak klasöre yazılamadı. Öteki adlar YedekBolumu'nun nedenleridir; hepsinde eski yer kalır.
export type YedekYeriSonucu = 'seçildi' | 'vazgeçildi' | 'kaydedilemedi' | 'yazilamiyor' | 'ortakKlasor' | 'kendiDiski'

// F3-42: Ana süreç, ekranı salt okunur yapmadan önce kutuda yarım kalan yazıyı ister (yarimYaziIstegi.ts). Ekran yazıyı olağan
// yoldan verir, sonra yaziVerildi ile bildirir. proje: yalnızca bu projenin kartındaki yazı; null: açık olan her kutu.
export interface YaziIstegi {
  no: number
  proje: string | null
  kapanis?: 'sor' | 'oturum' // F3-51: program kapatılıyor; 'sor': açık penceredeki bilgiler için sorulur, 'oturum': Windows oturumu kapanıyor
}
// false: kullanıcı kapatmaktan vazgeçti. soruluyor: yanıtı beklenir. veriliyor: kullanıcı onayladı, yazı alınıyor; süre yeniden başlar.
export type YaziYaniti = boolean | 'soruluyor' | 'veriliyor'

// F3-51: Kaydedilemeyen yarım yazı; bu bilgisayarda saklanır (main/yarimYazilar.ts).
export interface SaklananYazi {
  no: string
  proje?: string // projenin ekrandaki adı
  alan: string
  metin: string
}

// F2-23: Uyarıların kaynağı olan durumlar (ana süreçte izlenir; uyarı metinleri arayüzde: renderer/src/uyariKurallari.ts).
export interface ProgramDurumu {
  baglanti: ArayuzBaglantiDurumu // ağ klasörüne ulaşılıyor mu (F2-04; düzenli denetlenir)
  bakim: 'kapalı' | 'açık' | 'bilinmiyor' // F1-22; bilinmiyor: sistem\ klasörü okunamıyor, hiçbir şey ağa yazılmıyor
  yerelDiskHatasi: string | null // bekleyen kayıtlar yerel diske yazılamadığı için duruyor (hata kodu)
  guncellemeGerekiyor: boolean // daha yeni şemalı veri görüldü (F1-13)
  bozukDosyaOlanProjeler: string[] // F1-16: açılan projelerde bozuk dosya var
  bekleyenProjeler: string[] // F2-24: ağa yazılamayıp bekleyen kaydı olan projeler ("kaydedilmeyi bekliyor")
  kaydediliyor: boolean // F2-24 (MIM-53): program kapanıyor; ekran düzenlemeye kapalı, "Kaydediliyor…"
  sonYenileme: string | null // F2-26: özetlerin ağdan son başarılı yenilenmesi (ISO 8601); henüz yenilenmediyse null
  listeOkunamadi?: true // F3-45: ortak klasöre ulaşılıyor ama proje özetleri okunamıyor
  aktarilanProjeler?: string[] // F3-18: Excel'den aktarım yazılırken salt okunur olan projeler
  aktarim?: AktarimIlerlemesi | null // F3-21: süren ya da sonucu henüz kapatılmamış aktarım
  ayrilanSayisi?: number // F4-17: önceki ortak klasöre yazılamamış, bu bilgisayarda saklanan değişiklikler (ayrilanKayitlar)
  kimlikYok?: true // F4-16: ortak klasörün kimliği henüz yazılamadı (bakım ya da yazma hatası); program salt okunur
  yedekUyarisi?: YedekUyarisi | null // F5-31: 3 gün ya da daha uzun süredir geçerli günlük yedek yok
  dokumanYedegiUyarisi?: number | null // F5-38: ikinci yedek yeri seçili ve bu kadar gündür (en az 7) doküman yedeği tamamlanmadı
  yedekSurumu?: number // F5-37: Yedek bölümünde görünen bilgi değiştikçe artar; ekran açıksa yeniden okur
  yazilanSayisi?: Record<string, number> // F3-54: proje → bu çalışmada ağa yazılan kayıt sayısı; değişince açık kart yeniden okunur
  kapanisSoruluyor?: boolean // F3-21: aktarım sürerken program kapatılmak istendi; ekran sorar (kapanisYanitla)
}

// F4-17: Önceki ortak klasöre yazılamamış değişiklik: değişen alanın son değeri.
export interface AyrilanKayit {
  kimlik: string
  proje: string // ürün adı; bilinmiyorsa numarası
  alan: string // ör. "Tedarik › Laktoz › Geliş tarihi"
  deger: string
  tarih: string // ISO 8601
}

// F2-22: Projeler listesinin (genel bakış) bir satırı: projenin özeti (F2-20).
export interface OzetSatiri {
  kimlik: string
  ozet: unknown | null // ProjeOzeti; geçerli özet yoksa null. Eski şemalı özette yeni alanlar yoktur
  cakismaVar: boolean
  bozukDosyaVar: boolean
}

// F2-27: Seçilen projenin tablonun altındaki özeti (ana süreçte hazırlanır); proje okunamadıysa hata.
export type ArayuzProjeAyrintisi = ProjeAyrintisi | { hata: string }

// F2-33: Açılan proje kartı (ana süreçte hazırlanır); proje okunamadıysa hata.
// F2-34, F2-36: dosyalar, kartta düzenlenen dosyalardır (Bilgiler, Etkin Madde, Görevler, Tedarik, Dokümanlar; ekranın gördüğü veri ve dayandığı
// kaydın adı); ekran bunları değiştirmeden, yaptığı işlemle birlikte geri gönderir. KartGorunumu: aynı verinin
// sekmelerdeki sıralı görünümü.
export type BilgiDosyalari = Record<string, { dayanak: string; veri: unknown }>
export interface ProjeKartiVerisi extends KartGorunumu {
  ust: KartUstBolumu
  dosyalar: BilgiDosyalari
  okunamayanVar: boolean // projenin bazı dosyaları okunamadı
  cakismaVar: boolean // birleştirilmemiş kayıt var
  copte?: string | null // F3-24: çöp kutusundaysa taşındığı zaman
  ilk?: true // F2-52: açılıştaki hızlı okuma; ağdaki son hali henüz okunmadı
}
export type ArayuzProjeKarti = ProjeKartiVerisi | { hata: string }

export interface BilgiIstegi {
  kimlik: string
  dosyalar: BilgiDosyalari
  islem: KartIslemi
  taban?: BilgiDosyalari // F3-50: kutu ya da pencere açılırken görülen hal; o sırada kart yenilendiyse verilir
}
// alındı: işlem otomatik kayda (F2-24) verildi; dönen değerler ekranın yeni halidir. eklenen: eklenen
// bölümün, alanın ya da satırın kimliği (F2-35, F2-35a, F2-36). F3-50: cakisma: aynı alanı başkası da değiştirmiş, çakışma sorulur;
// degismedi: yazılacak bir şey yoktu.
export type BilgiSonucu = { durum: 'alındı'; dosyalar: BilgiDosyalari; gorunum: KartGorunumu; ust: KartUstBolumu; eklenen?: string; cakisma?: true; degismedi?: true } | { durum: 'yazılmadı'; hata: string }

// F2-41c: Proje kartında Ctrl+Z. islem: geri alınan işlem (ekran değişen yeri gösterir). cakisma: işlemin değiştirdiği
// alanı bu arada başkası da değiştirmiş; geri alma dal olarak yazıldı, çakışma sorusu sorulur (F2-25). yok: geri alınacak
// işlem kalmadı.
export type GeriAlmaSonucu = { durum: 'alındı'; dosyalar: BilgiDosyalari; gorunum: KartGorunumu; ust: KartUstBolumu; islem: KartIslemi; cakisma: boolean } | { durum: 'yok' } | { durum: 'yazılmadı'; hata: string }

// F2-43: Projenin bir yıllık geçmişi, en yeni üstte. eskiYil: geçmişi olan bir önceki yıl; yoksa null.
export type ArayuzGecmisi = { yil: number; eskiYil: number | null; satirlar: GecmisSatiri[] } | { hata: string }

// F2-42: Dokümanlar. Ekleme iki adımdır: dokumanHazirla dosyayı projeye kopyalar ya da ağ adresini bulur; "hazır" ise ekran
// dönen dosyayı dokumanEkle işlemiyle (bilgiDegistir) listeye kaydeder.
export type DokumanDosyasi = Pick<KartDokumani, 'saklama' | 'yol'>
export interface SecilenDosya {
  yol: string
  ad: string
  agda: boolean // ağ klasöründe: bağlantı kurulabilir
  eklenemez: boolean // çalıştırılabilir dosya türü
  // F3-31a: 50.000.000 bayttan büyük ve bu saklamayla WebDAV klasöründe duracak; tıklanınca tarayıcıyla indirilir
  buyuk?: Partial<Record<KartDokumani['saklama'], true>>
}
export interface DokumanHazirlamaIstegi {
  kimlik: string
  kaynak: string // seçilen dosyanın yolu
  saklama: 'kopya' | 'bağlantı'
}
export type DokumanHazirlamaSonucu =
  | { durum: 'hazır'; dosya: Pick<KartDokumani, 'ad' | 'saklama' | 'yol'> }
  | { durum: 'eklenemez'; neden: 'CALISTIRILABILIR' | 'YEREL_DOSYA' | 'ADRES_BULUNAMADI' | 'GECERSIZ_ISTEK' }
  | { durum: 'kopyalanamadı'; hata: string } // yarım dosya silinmeye çalışıldı
  | { durum: 'vazgeçildi' }
  | { durum: 'bakım modu' }
  | { durum: 'ağ yok'; hata: string }
export type DokumanDurumu = 'var' | 'bulunamadı' | 'bilinmiyor' // bilinmiyor: ağa ulaşılamıyor, etiket gösterilmez
export type DokumanAcSonucu = { durum: 'açıldı' | 'açılamadı' | 'açılamaz' | 'bulunamadı' | 'ağ yok' | 'büyük dosya' } // açılamaz: çalıştırılabilir dosya türü; büyük dosya (F3-31a): 50 MB sınırı nedeniyle açılamamış olabilir

// F4-26: Bu bilgisayarda saklanan kişisel tercihler. Projeler listesinin filtresi: menünün adı → seçilen değerler ('': boş).
export type ProjeFiltresi = Record<string, readonly string[]>
export interface Tercihler {
  projeFiltresi?: ProjeFiltresi
  raporKlasoru?: string // F4-12: raporun en son kaydedildiği klasör
}

// F4-11, F4-12: Rapor alma (main/raporIsi.ts).
export type RaporTuru = 'proje' | 'milestone' | 'durum'
export interface RaporIstegi {
  rapor: RaporTuru
  kapsam: 'secili' | 'butun'
  projeler: string[] // kapsam "butun" ise boştur: projeleri program bulur
  icerik: 'sayfalar' | 'ozet' | null // yalnızca Durum Raporu'nda
}
export type RaporDurumu =
  | { durum: 'hazirlaniyor'; sira: number; toplam: number }
  | { durum: 'bitti'; hazir: number; dosyaAdi?: string; alinamayanlar: { ad: string; neden: string }[]; ekYazi?: string } // dosyaAdi: yalnızca tek dosya hazırsa; ekYazi: bu bilgisayardaki kopyadan yazılan projeler (F4-45)

// F2-27: Filtrenin listeden gelen seçenekleri: Proje türü listesi ve kişi listesindeki adlar. Projelerde yazılmış
// türleri ve adları ekran özetlerden ekler.
export interface FiltreSecenekleri {
  turler: string[]
  kisiler: string[] // kişi listesindeki bütün adlar (görev sorumlusu)
  roller: Record<'formulasyon_sorumlusu' | 'analitik_sorumlusu' | 'analist', string[]> // F2-51: alanın önerileri
}

// F2-21: Arayüze giden proje okuması (ağ yolu ve dosya adları dışında; kayıt adları dayanak olarak geri gönderilir).
export interface ArayuzBolumu {
  esas: { ad: string; veri: unknown } | null // en son geçerli kayıt; yoksa null
  cakismaVar: boolean // birleştirilmemiş dal ucu var
  bozukDosyaVar: boolean // F1-16
  sema: number // bölümün şema sürümü (en yüksek)
}

export interface ArayuzProje {
  kimlik: string
  bolumler: Record<string, ArayuzBolumu>
  okunamayanBolumler: string[]
  yereldenOkundu: boolean // ağ klasörüne ulaşılamadı: bölümler bilgisayardaki yerel kopyadan okundu
  hata?: string // proje hiç okunamadı (hata kodu)
}

// F2-21: Kaydetme isteği (ana süreçte; köprüde doğrudan kaydetme yoktur, ekran degisiklik kullanır: MIM-55). dayanak: arayüzün düzenlediği kaydın adı (yeni bölümde null). Kayıt numarası, tarih, şema ve
// değişen alanlar ana süreçte üretilir.
export interface KaydetIstegi {
  kimlik: string // proje (P-0001)
  bolum: string
  dayanak: string | null
  veri: unknown
  // F2-24 (MIM-50; KARARLAR.md 22.12.2026 12:35): bölümün, değişiklikten hemen önce ekranda gösterilen verisi. Program
  // değişikliği (fark) buna göre hesaplar: kullanıcının değiştirmediği alanlara dokunulmaz, eski değere dönüş de bir
  // değişikliktir. Verilmezse dayanak kaydın verisi kullanılır.
  onceki?: unknown
  // F2-29 (D12): kayıt, dayanağından dallanır: programın o bölüme sonradan yazdığı kaydın üstüne taşınmaz. Başkasının
  // değiştirdiği alan böyle ezilmez, çakışma sorusu çıkar.
  dalda?: true
  // F2-43a: bu bölümde adı geçen öteki dosyaların ekrandaki verisi; geçmişe görünen adlar bununla yazılır. Kaydedilmez.
  bagli?: Record<string, unknown>
  // F3-18: kaydın ve geçmişinin tarihi; tek işlemin birden çok bölümdeki kayıtları aynı tarihi taşır. Verilmezse kayıt anı.
  tarih?: string
}

// F2-24: Otomatik kayıt isteği; ekran değişiklikten önce gösterdiği veriyi her istekte gönderir.
// F2-29: Projeler tablosunda bir projenin düzenlenen hücreleri (bir işlemde değişenlerin hepsi tek kayıtta). gorulen:
// değişiklikten önce ekranda duran değer (özetteki haliyle); program başkasının değişikliğini bununla fark eder.
export interface HucreDegisikligi {
  alan: TabloAlani
  gorulen: unknown
  yeni: TabloDegeri
}
export interface HucreIstegi {
  kimlik: string
  hucreler: HucreDegisikligi[]
}
// Listelerde olmayan hücreler otomatik kayda (F2-24) alınmıştır.
export interface HucreSonucu {
  cakisma: TabloAlani[] // bu arada başkası değiştirmiş: değer dal olarak yazıldı, çakışma sorusu sorulur (F2-25)
  yazilmayan: { alan: TabloAlani; hata: string }[]
}
export const hicbiriYazilmadi = (hucreler: readonly { alan: TabloAlani }[], hata: string): HucreSonucu => ({ cakisma: [], yazilmayan: hucreler.map(({ alan }) => ({ alan, hata })) })

export type DegisiklikIstegi = KaydetIstegi & { onceki: unknown }

export type KaydetSonucu =
  | KayitYazmaSonucu
  | GuncellemeGerekiyor
  | { durum: 'geçersiz istek'; hata: string }
  | { durum: 'kaydedilemedi'; hata: string } // F2-23: kaydedilemedi: bekleyen\ klasörüne de yazılamadı

// F3-23: Projeleri çöp kutusuna taşır (copte: true) ya da geri yükler. yapilan: istenen yerde olanlar (zaten orada olanlar
// da). hata: AKTARILIYOR, OKUNAMADI, BAKIM, KAPANIS…
export interface CopIstegi {
  kimlikler: string[]
  copte: boolean
}
export interface CopSonucu {
  yapilan: string[]
  yazilmayan: { kimlik: string; hata: string }[]
}

// F2-24: Otomatik kayıt. Arayüz her değişiklikte bölümün yeni verisini ve dayandığı kaydın adını gönderir; kayıt yaklaşık
// 2 sn sonra ana süreçte yapılır (art arda değişiklikler tek kayıtta toplanır).
export type DegisiklikSonucu = { durum: 'alındı' } | { durum: 'geçersiz istek'; hata: string }

// F2-25: Çakışma sorusu (TASARIM.md "Çakışma sorusunun etiketleri"). Proje açılınca otomatik birleştirilemeyen her
// çakışma için bir soru döner: esas (en yüksek n) ile bir dal ucunun aynı alanlarda farklı değerleri.
// sizinTaraf (alan başına; KARARLAR.md 22.12.2026 12:16): alanın iki değerinden yalnızca birini bu bilgisayar yazdıysa
// o değerin tarafı; bilinmiyorsa null (tarafsız etiketler). Dalda bu bilgisayarın başka bir kaydı olması yetmez.
export interface CakismaAlani {
  alan: string // alanın yolu (ör. "sorumlu.ad"); ekranda gösterilmez
  esasDeger: unknown
  dalDeger: unknown
  gorunen: { ad: string; esas: string; dal: string } // F2-25a: ekrandaki ad ve değer yazıları
  sizinTaraf: 'esas' | 'dal' | null
  tur?: 'sira' // iki satır sırası (Satır sırası iki yerde değiştirildi)
}

export interface CakismaSorusu {
  kimlik: string
  bolum: string
  esas: string // esas kaydın adı
  dal: string // dal ucunun adı
  zamanlar: { esas: string; dal: string } // iki kaydın kayıt zamanı (ISO 8601)
  alanlar: CakismaAlani[]
}

// Kullanıcının seçimi: her alan için hangi tarafın değeri kalacak.
export interface CakismaYaniti {
  kimlik: string
  bolum: string
  esas: string
  dal: string
  secimler: Record<string, 'esas' | 'dal'>
}

export type CakismaYanitSonucu =
  | { durum: 'birleştirildi'; ad: string }
  | { durum: 'soru değişti' } // bu arada başka bir kayıt geldi ya da çakışma çözüldü: soru yeniden alınmalı
  | GuncellemeGerekiyor
  | { durum: 'bakım modu' }
  | { durum: 'geçersiz istek'; hata: string }
  | { durum: 'kaydedilemedi'; hata: string }

// F3-19, F3-20: "Excel'den aktar" (TASARIM.md "Excel'den aktarma ekranları"). Okunan dosyalar, eşleştirme ve cevaplar ana
// süreçte tutulur (aktarimOturumu.ts); ekran her işlemin sonunda yeni hali alır. Bu iki ekranda hiçbir proje değişmez.
export type AktarimKutusu = 'timeline' | 'durum'
export interface AktarimDosyaOgesi {
  kimlik: string
  ad: string // dosya adı; birden çok projesi olan durum dosyasında sayfa adıyla
}
export type AktarimYapilacakIslem = 'yeni' | 'ekle' | 'atla'
export interface AktarimSatiri {
  kimlik: string
  ad: string
  timeline: AktarimDosyaOgesi | null
  durum: AktarimDosyaOgesi | null
  sonuc: 'hazir' | 'yalnizcaTimeline' | 'yalnizcaDurum' | 'adiKontrol' | 'programdaVar'
  sonucAciklamasi?: string
  islem: AktarimYapilacakIslem
  islemler: AktarimYapilacakIslem[]
  proje: string | null // işlem 'ekle' iken seçili proje
  projeUyarisi?: string
}
export interface AktarimDurumu {
  sira: number // her yeni halde artar; ekran geç gelen eski hali kullanmaz
  dosyaSayisi: Record<AktarimKutusu, number>
  uyarilar: string[] // yanlış kutuya bırakılan dosyalar
  satirlar: AktarimSatiri[]
  eslesmemis: Record<AktarimKutusu, AktarimDosyaOgesi[]>
  projeler: { kimlik: string; ad: string }[]
  taninmayan: { ad: string; neden: 'duzen' | 'acilamadi' }[]
  onizlenebilir: boolean
  cevapVar: boolean // bir soru yanıtlandı ya da kategori seçildi: ekrandan çıkarken sorulur
}
export type AktarimDegisikligi =
  | { tur: 'ad'; satir: string; ad: string }
  | { tur: 'dosya'; satir: string; taraf: AktarimKutusu; dosya: string | null } // null: eşleşme ayrılır
  | { tur: 'islem'; satir: string; islem: AktarimYapilacakIslem }
  | { tur: 'proje'; satir: string; proje: string }
  | { tur: 'uyarilariKapat' }

export interface AktarimSoruYaniti {
  secenek: string
  yazi: string
}
export interface AktarimOnizlemeProjesi {
  kimlik: string // eşleştirme satırı
  ad: string
  bakildi: boolean
  cevaplandi: boolean // kullanıcı bir soruyu yanıtladı ya da kategori seçti
  okunamadi: boolean // var olan proje okunamadı; aşağıdakiler boştur
  sorular: { kimlik: string; baslik: string; aciklama: string; secenekler: { kimlik: string; ad: string; aciklama: string; yazi?: { ad: string; oneriler: string[] } }[]; onerilen: string; yanit: AktarimSoruYaniti }[]
  uyarilar: string[]
  bolumler: { ad: string; ozet: string; alanlar: { ad: string; deger: string }[]; sutunlar: string[]; satirlar: string[][] }[]
  tedarik: { anahtar: string; kategori: string | null }[] // "Tedarik" bölümünün satırları, aynı sırayla
  kategoriler: string[]
  yeriOlmayan: { ad: string; deger: string }[]
}
// durum: satırlar bu arada önizlenemez oldu (ör. seçili proje artık yok); Dosyalar aşamasında kalınır.
export type AktarimOnizlemeSonucu = { projeler: AktarimOnizlemeProjesi[] } | { durum: AktarimDurumu } | { hata: string } // hata: şablon ya da kişi listesi okunamadı
export type AktarimCevabi =
  | { tur: 'bakildi' }
  | { tur: 'yanit'; soru: string; yanit: AktarimSoruYaniti }
  | { tur: 'kategori'; anahtar: string; kategori: string }
  | { tur: 'yenidenOku' }

// F3-21: Aktarım aşaması. Ana süreçte yürür (aktarimIsi.ts); ekran değişse de sürer, program durumuyla bildirilir.
export interface AktarimIlerlemesi {
  satirlar: AktarilanProje[] // önizlemedeki sırayla
  suruyor: boolean
  durduruluyor: boolean // "Durdur"a basıldı: yazılmakta olan proje bitiyor
}
export interface AktarilanProje {
  kimlik: string // eşleştirme satırı
  ad: string
  durum: 'bekliyor' | 'aktariliyor' | 'aktarildi' | 'aktarilamadi' | 'aktarilmadi'
  ayrinti: string // aktarılanda dosyadan gelenlerin sayısı, aktarılamayanda nedeni; ötekilerde boş
  proje: string | null // aktarıldığı proje
}

type Olusturuldu = Extract<YeniProjeSonucu, { durum: 'oluşturuldu' }>
export type ArayuzYeniProjeSonucu = Exclude<YeniProjeSonucu, Olusturuldu> | Omit<Olusturuldu, 'ilkKayitlar'> | { durum: 'geçersiz istek'; hata: string }

// Arayüze açılan işlevler (window.arge).
export interface ArgeKopru {
  baglantiDurumu: () => Promise<ArayuzBaglantiDurumu>
  projeOku: (kimlik: string) => Promise<ArayuzProje>
  yeniProje: (urunAdi: string) => Promise<ArayuzYeniProjeSonucu> // F2-28: ürün adı ilk kayda yazılır
  ozetler: () => Promise<OzetSatiri[]> // F2-22: yerel kopyadaki özetler (hemen)
  projeAcildi: (kimlik: string) => Promise<void> // F2-22: açılan projenin özeti hemen denetlenir
  // F2-27. ilk (F2-61): ağ beklenmeden, bu bilgisayardaki haliyle; proje bu bilgisayarda henüz yoksa null
  projeAyrintisi: { (kimlik: string): Promise<ArayuzProjeAyrintisi>; (kimlik: string, ilk: true): Promise<ArayuzProjeAyrintisi | null> }
  projeKarti: (kimlik: string, ilk?: boolean) => Promise<ArayuzProjeKarti> // F2-33; ilk (F2-52): varsa yerel kopyadan, ağ beklenmeden
  bilgiDegistir: (istek: BilgiIstegi) => Promise<BilgiSonucu> // F2-34: kartta düzenleme (otomatik kayıtla)
  kartiGeriAl: (istek: Pick<BilgiIstegi, 'kimlik' | 'dosyalar'>) => Promise<GeriAlmaSonucu> // F2-41c
  gecmis: (kimlik: string, yil?: number) => Promise<ArayuzGecmisi> // F2-43: yıl verilmezse içinde bulunulan yıl
  dosyaSec: () => Promise<SecilenDosya | null> // F2-42: Windows'un dosya seçme penceresi; vazgeçilirse null
  dokumanHazirla: (istek: DokumanHazirlamaIstegi) => Promise<DokumanHazirlamaSonucu> // F2-42
  dokumanVazgec: () => Promise<void> // F2-42: süren kopyalamayı durdurur
  dokumanDurumlari: (kimlik: string, dokumanlar: (DokumanDosyasi & { kimlik: string })[]) => Promise<Record<string, DokumanDurumu>> // F2-42: dosyalar yerinde mi
  dokumanAc: (kimlik: string, dokuman: DokumanDosyasi) => Promise<DokumanAcSonucu> // F2-42
  adresAc: (adres: string) => Promise<boolean> // F3-31: internet adresini varsayılan tarayıcıda açar; açılamadıysa false
  filtreSecenekleri: () => Promise<FiltreSecenekleri> // F2-27
  ozetlerDegisti: (dinleyici: () => void) => () => void // F2-22: liste değişince çağrılır; dönen işlev dinlemeyi bırakır
  programDurumu: () => Promise<ProgramDurumu> // F2-23
  durumDegisti: (dinleyici: () => void) => () => void // F2-23
  hucreleriDegistir: (istek: HucreIstegi) => Promise<HucreSonucu> // F2-29: tabloda düzenleme (otomatik kayıtla)
  copKutusu: (istek: CopIstegi) => Promise<CopSonucu> // F3-23: çöp kutusuna taşıma ve geri yükleme, sırayla
  degisiklik: (istek: DegisiklikIstegi) => Promise<DegisiklikSonucu> // F2-24: otomatik kayıt
  cakismalar: (kimlik: string) => Promise<CakismaSorusu[]> // F2-25: proje açılınca; otomatik birleştirilebilenler birleştirilir
  cakismaYanitla: (yanit: CakismaYaniti) => Promise<CakismaYanitSonucu> // F2-25: seçimle birleşik kayıt
  aktarimAc: () => Promise<AktarimDurumu> // F3-19: ekran açıldı; önceki aktarımdan bir şey kalmaz
  aktarimDosyaSec: (tur: 'dosya' | 'klasor') => Promise<string[]> // F3-19: Windows'un seçme penceresi; vazgeçilirse boş
  aktarimDosyaEkle: (kutu: AktarimKutusu, yollar: string[]) => Promise<AktarimDurumu> // F3-19: dosyalar ve klasörler
  aktarimDegistir: (d: AktarimDegisikligi) => Promise<AktarimDurumu> // F3-19
  aktarimOnizle: () => Promise<AktarimOnizlemeSonucu> // F3-20: "Atla" dışındaki satırlar
  aktarimCevapla: (satir: string, c: AktarimCevabi) => Promise<AktarimOnizlemeProjesi | null> // F3-20; null: satırın önizlemesi artık yok, yeniden hazırlanır
  aktarimKapat: () => Promise<void> // F3-19
  aktarimBaslat: (satirlar: string[]) => Promise<boolean> // F3-21: false: önizleme artık geçerli değil, hiçbir şey yazılmadı
  aktarimDurdur: () => Promise<void> // F3-21
  aktarimYenidenDene: (satir?: string) => Promise<void> // F3-21; satır verilmezse aktarılamayan ve aktarılmayanların hepsi
  aktarimBitir: () => Promise<void> // F3-21: "Projelere dön": biten aktarımın sonucu kapanır
  kapanisYanitla: (kapat: boolean) => Promise<void> // F3-21
  ayrilanKayitlar: () => Promise<AyrilanKayit[]> // F4-17
  ayrilanlariGizle: () => Promise<void> // F4-17: şu an listede olanlar bir daha gösterilmez; kayıtlar silinmez
  yaziIstendi: (dinleyici: (istek: YaziIstegi) => void) => () => void // F3-42
  yaziVerildi: (no: number, yanit?: YaziYaniti) => Promise<void> // F3-42, F3-51
  saklananYazilar: () => Promise<SaklananYazi[]> // F3-51: "Tamam"a basılmamış olanlar
  yaziSakla: (yazi: SaklananYazi) => Promise<void> // F3-51
  yaziSil: (no: string) => Promise<void> // F3-51
  acikYazilar: (liste: SaklananYazi[]) => Promise<void> // F3-51: o an açık kutulardaki ve pencerelerdeki yazılar
  tercihler: () => Promise<Tercihler> // F4-26
  tercihYaz: (t: Tercihler) => Promise<void> // F4-26: yalnızca verilen tercihler değişir
  klasorSorusu: () => Promise<KlasorSorusu | null> // F4-39
  klasorYanitla: (no: number, yanit: KlasorYaniti) => Promise<void> // F4-39
  klasorSorusuDegisti: (dinleyici: () => void) => () => void // F4-39
  ortakKlasor: () => Promise<string | null> // F4-40: kullanılan yol; bilinmiyorsa null
  klasorDegistir: () => Promise<KlasorDegistirmeSonucu> // F4-40: seçme, denetim, onay
  yedekBilgisi: () => Promise<YedekBilgisi | null> // F5-37: null: ortak klasör okunamadı
  yedekYeriSec: () => Promise<YedekYeriSonucu> // F5-37: klasör seçme penceresi, deneme, kayıt
  raporKlasoru: () => Promise<string> // F4-12: pencere açılınca: raporun kaydedileceği klasör, görünecek haliyle
  raporKlasoruSec: () => Promise<string> // F4-12: klasör seçme penceresi; vazgeçilirse aynı klasör
  raporAl: (istek: RaporIstegi) => Promise<boolean> // F4-12: false: rapor zaten hazırlanıyor ya da alınacak proje yok
  raporDurumu: () => Promise<RaporDurumu | null> // F4-12: null: gösterilecek sonuç yok
  raporAc: (ne: 'dosya' | 'klasor') => Promise<void> // F4-12
  raporKapat: () => Promise<void> // F4-12: sonuç satırı kapatıldı
  raporDegisti: (dinleyici: () => void) => () => void // F4-12
  // F3-43: Program başka bir ortak klasöre geçti (yazilamiyor: ortak klasöre yazılamıyor). Bu ekranın istekleri artık yanıtlanmaz;
  // ekran, açık pencere kapanınca kendini baştan yükler.
  klasorDegisti: (dinleyici: (yazilamiyor: boolean) => void) => () => void
  yenidenYukle: () => void // F3-43: ekranı baştan yükler (ana sürece gitmez)
  dosyaYolu: (dosya: File) => string // F3-19: sürüklenen dosyanın ya da klasörün yolu (ana sürece gitmez)
}
