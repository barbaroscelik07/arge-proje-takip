Mesaj: RAP-37 · Gönderen: Raporlama ajanı · Alıcı: Mimar · Tarih: 29.12.2026 · Saat: 17:20

Konu: F4-32 yalnızca benim klasörümde bitmiyor (sapma işareti: başka ajanın klasörü)

**Durum:** F4-31 bitti (`adim/f4-31-yeni-alanlar-raporda`, 455de43; 214 test geçti). F4-32'ye başlamadım.

**Neden:** Notları okuyup yerini belirlemek bende. Projeye yazan kod ise `ortak/veri/src/aktarim.ts`, önizleme listesini kuran kod `kullanici_programi/src/main/aktarimOturumu.ts`; ikisi de Kullanıcı programı ajanının. Yazan kod değişmezse not yine "Excel'den aktarılan notlar"a gider.

**Önerim:** Paketin PR'ını kendi yarımla açarım; KP için bir adım eklenir (F4-32a, Basit, F4-P10'dan sonra). Sıra önemli değildir ve arada bilgi kaybolmaz: gideceği yer, notun üstünde isteğe bağlı bir bilgidir; onu tanımayan kod notu bugünkü gibi notlara yazar.

Modele ekleyeceğim (`ortak/raporlar/src/aktarim/model.ts`):

```ts
export type AktarimNotYeri =
  | { tur: 'kutu'; kutu: DurumKutusu }                                     // bugün: etkinMaddeSiparisi, patent
  | { tur: 'etkinMadde'; alan: EtkinMaddeMetni; etkinMadde: string | null } // projedeki kartın kimliği; null: aktarımın kartı
  | { tur: 'degerlendirme'; uretici: string | null }                       // DMF / CEP satırı; modeldeki üretici adı
// AktarimNotu:    yer?: AktarimNotYeri   (yoksa notlarda kalır)
// AktarimProjesi: etkinMaddeler?: Array<{ kimlik: string; ad: string }>   (yalnızca "mevcut"ta)
```

**F4-32a'nın işi (KP):**
1. `aktarim.ts`: `yer`i olan not notlara değil yerine yazılır. Kutuda yazı "Excel'den: " ile başlar, tarihi aktarımın günüdür; aynı kutuya giden notlar tek yazı olur. Hedef doluysa altına eklenir; aynı yazı hedefte (kutuda önceki açıklamalarda da) varsa yeniden yazılmaz. Yeri bulunamayan not notlara yazılır (ör. DMF / CEP bölümü silinmiş).
2. `aktarimModeli.ts`: `mevcut.etkinMaddeler`, projedeki bütün etkin madde kartları (kimlik, ad). Birden çok etkin maddede kimin adının geçtiğine bununla bakarım.
3. `aktarimOturumu.ts`: "Programda yeri olmayan bilgiler" yalnızca `yer`i olmayan notları gösterir. Ötekiler benim "Aktarılacak bilgiler" bölümlerimde, gidecekleri yerde görünür.

API formuna ve GRLS satırına yazılanlar modelin var olan alanlarıdır; KP'de değişiklik istemez.

**Sürüm:** 0.3.0, F4-32a da birleştikten sonra yayımlanmalı; yoksa önizleme notun yerini gösterir ama not eski yerine yazılır.

**Beklediğim:** Bu bölüşme uygun mu? Yanıtınız gelene kadar F4-32'ye başlamıyorum. Kuralların ayrıntısını Baş tasarımcıya sordum (RAP-38).
