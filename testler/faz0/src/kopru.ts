// F0-06: Ana süreç ile arayüz arasındaki köprünün kanal adı ve türleri.
export const KLASOR_SEC_KANALI = 'faz0:klasor-sec'
// F0-08: Okuma/yazma testi seçilen faz0_test klasöründe çalışır.
export const OKUMA_YAZMA_KANALI = 'faz0:okuma-yazma'
// F0-09: Ad değiştirme testi.
export const AD_DEGISTIRME_KANALI = 'faz0:ad-degistirme'
// F0-10: Kilit testi.
export const KILIT_KANALI = 'faz0:kilit'
// F0-11: Kilit süre aşımı testi.
export const KILIT_SURE_ASIMI_KANALI = 'faz0:kilit-sure-asimi'
// F0-12, F0-44: Eşzamanlı yazma testi (düğmeyle başlar; her bilgisayar 30 artış yapar).
export const ESZAMANLI_YAZMA_KANALI = 'faz0:eszamanli-yazma'
// F0-13: 100 özet üretimi.
export const OZET_URETIMI_KANALI = 'faz0:ozet-uretimi'
// F0-14: 100 özet okuma süresi.
export const OZET_OKUMA_KANALI = 'faz0:ozet-okuma'
// F0-15: Durum dosyası testi (internete bağlanılan tek istisna).
export const DURUM_DOSYASI_KANALI = 'faz0:durum-dosyasi'
// F0-39: Durum dosyası Electron'un ağ işleviyle (Windows ara sunucu ayarını kullanır).
export const DURUM_DOSYASI_ELECTRON_KANALI = 'faz0:durum-dosyasi-electron'
// F0-16: Sürüm kontrolü.
export const SURUM_KONTROLU_KANALI = 'faz0:surum-kontrolu'
// F0-17: Yeni sürüm kopyalama.
export const SURUM_KOPYALAMA_KANALI = 'faz0:surum-kopyalama'
// F0-18: Sürüme geçiş.
export const SURUME_GECIS_KANALI = 'faz0:surume-gecis'
// F0-20: MILESTONE testi (düğmeyle başlar; kullanıcı xlsx dosyasını seçer).
export const MILESTONE_TESTI_KANALI = 'faz0:milestone-testi'
// F0-32: Tanı testi (düğmeyle başlar; her deneme ayrı satır).
export const TANI_TESTI_KANALI = 'faz0:tani-testi'
// F0-46: Liste ölçümü (düğmeyle başlar; her ölçüm ayrı satır).
export const LISTE_OLCUMU_KANALI = 'faz0:liste-olcumu'

// Kullanıcı vazgeçerse "iptal", klasör açılamazsa "hata", başarılıysa açılan faz0_test klasörünün yolu.
export type KlasorSecimSonucu =
  | { durum: 'iptal' }
  | { durum: 'hata'; mesaj: string }
  | { durum: 'tamam'; testKlasoru: string }

export interface Faz0Kopru {
  klasorSec: () => Promise<KlasorSecimSonucu>
  okumaYazmaTesti: () => Promise<TestSonucu>
  adDegistirmeTesti: () => Promise<TestSonucu>
  kilitTesti: () => Promise<TestSonucu>
  kilitSureAsimiTesti: () => Promise<TestSonucu>
  eszamanliYazmaTesti: () => Promise<TestSonucu>
  ozetUretimi: () => Promise<TestSonucu>
  ozetOkuma: () => Promise<TestSonucu>
  durumDosyasiTesti: () => Promise<TestSonucu>
  durumDosyasiElectronTesti: () => Promise<TestSonucu>
  surumKontrolu: () => Promise<TestSonucu>
  yeniSurumuKopyala: () => Promise<TestSonucu>
  surumeGecis: () => Promise<TestSonucu>
  // Kullanıcı dosya seçmekten vazgeçerse null.
  milestoneTesti: () => Promise<TestSonucu | null>
  taniTesti: () => Promise<TestSonucu[]>
  listeOlcumu: () => Promise<TestSonucu[]>
}

// F0-07: Bir testin sonucu. Testler (F0-08'den itibaren) ana süreçte çalışır ve bu biçimde döner.
export interface TestSonucu {
  ad: string
  gecti: boolean
  sureMs: number
  bilgi?: string // F0-12: testin ölçtüğü değerler (örneğin artış sayısı ve toplam)
  hata?: string
}
