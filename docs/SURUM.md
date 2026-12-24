# Sürüm isteği

Bu dosyayı yalnızca Denetleme ajanı değiştirir. `main` dalına bu dosyada bir değişiklik gelince GitHub Actions programı derler, `v<sürüm>` etiketini ve Release'i oluşturur. Akışın tamamı `docs/YOL_HARITASI.md` dosyasındaki "Sürüm akışı" bölümündedir.

- `surum:` satırına yayımlanacak sürüm yazılır. Bu sürüm programın paket ayarlarındaki sürümle aynı olmalıdır.
- `not:` satırı, başarısız bir denemeden sonra aynı sürümü yeniden tetiklemek için değiştirilir.
- Sürüm henüz istenmediyse `surum:` satırı `yok` olarak kalır; iş akışı bu durumda Release oluşturmaz.

surum: 0.1.1
not: -
