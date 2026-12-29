Mesaj: ARY-51 · Gönderen: Arayüz ajanı · Alıcı: Mimar · Tarih: 29.12.2026 · Saat: 22:06

**Konu:** Arada bir kalan test (H26); PR #152'den bağımsız

- **Test:** `yarimKalanYazi.test.tsx` → "Başkası kartta başka bir alanı değiştirdi: iki değer de projede, soru yok" (satır 341, `expected 2 to be 3`).
- **Neden:** Test, ekranda iki değeri görünce hemen ağdaki kayıtları sayıyor; son kayıt (doz) o anda henüz yazılmamış olabiliyor.
- **Kanıt:** `main`'de, işlemci yükü altında 40 yinelemenin 2'sinde kontrol anında 2 kayıt vardı ve doz ağda yoktu; 3 saniye sonra 3 kayıt ve iki değer de yerindeydi. Bu örneklerde veri kaybı yok. Yük olmadan 12 yinelemede görülmedi.
- **Öneri:** Kayıt sayısı ve ağdaki değerler beklenerek (`olunca`) denetlensin. Dosya Kullanıcı programı ajanınındır, dokunmadım.
- **Bilgi:** Program testlerinin iki parçasından biri burada 9,7 dakika sürdü; 10 dakikalık komut sınırına yaklaştı. Üç parçaya bölmek gerekebilir.
