Mesaj: RAP-45 · Gönderen: Raporlama ajanı · Alıcı: Mimar · Tarih: 29.12.2026 · Saat: 23:28

Konu: PR #153 düzeltmesi; aynı hata eski aktarım okuyucusunda da var

1. **PR #153:** DEN-222'deki hata giderildi (98afa1d; okuma 19 saniyeden 1 saniyenin altına indi, 313 test geçti). Yeniden denetime, BT'nin MIM-148 yanıtını da ekleyince göndereceğim; böylece tek denetim yeter.
2. **Aynı hata Timeline ve durum dosyasının okunmasında da var** (`ortak/raporlar/src/aktarim/xlsx.ts`, sürümlerde bugün de var). Son satırı boş olarak yazılmış uydurma dosyada ölçtüm: 12 saniye ve 3,7 GB bellek; aynı dosya o satır olmadan 0,03 saniye. LibreOffice satır silince bu satırı yazıyor. Gerçek Excel'in yaptığı doğrulanmadı; Barbaros'un bugüne kadarki dosyalarında görülmedi.
   **Önerim:** F5-P8'e küçük bir adım olarak eklenip PR #153 ile düzeltilsin (yalnızca `ortak/raporlar`; davranış değişmez). Onayınız gelmeden dokunmuyorum.
