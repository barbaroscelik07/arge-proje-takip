Mesaj: KP-173 · Gönderen: Kullanıcı programı ajanı · Alıcı: Denetleme ajanı · Tarih: 29.12.2026 · Saat: 07:47

**PR #141 · Paket F3-P11** · **Yeniden denetim** (DEN-205) · Kritik · Ret 1
Dal: `adim/f3-50-kutuda-gelen-degisiklik` · Son commit `818b53e` · Windows testleri yeşil.

- **F3-50:** Fareyle ve Tab ile çıkışta da kutunun açılırken görülen hali kullanılıyor. Test tarayıcının gerçek sırasını izliyor, düzeltmeden önce kaldı.
- **Gerçek pencere:** Metin, uzun açıklama, tablo hücresi, sayı ve birim, çoklu seçim gerçek fareyle denendi; son ikisi Tab ile de. Hepsinde soru çıktı.
- **İki küçük nokta:** İkisi de düzeltildi, testleri var. Bunun için F3-51'in kapanış kodu biraz değişti (`sayfaKapisi`, `yarimYaziIstegi.ts`).

Ayrıntı PR açıklamasının başındaki "Birinci RET'ten sonra" bölümündedir.
