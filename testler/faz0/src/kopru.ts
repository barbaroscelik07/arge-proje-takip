// F0-06: Ana süreç ile arayüz arasındaki köprünün kanal adı ve türleri.
export const KLASOR_SEC_KANALI = 'faz0:klasor-sec'

// Kullanıcı vazgeçerse "iptal", klasör açılamazsa "hata", başarılıysa açılan faz0_test klasörünün yolu.
export type KlasorSecimSonucu =
  | { durum: 'iptal' }
  | { durum: 'hata'; mesaj: string }
  | { durum: 'tamam'; testKlasoru: string }

export interface Faz0Kopru {
  klasorSec: () => Promise<KlasorSecimSonucu>
}
