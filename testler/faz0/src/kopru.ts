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
}

// F0-07: Bir testin sonucu. Testler (F0-08'den itibaren) ana süreçte çalışır ve bu biçimde döner.
export interface TestSonucu {
  ad: string
  gecti: boolean
  sureMs: number
  hata?: string
}
