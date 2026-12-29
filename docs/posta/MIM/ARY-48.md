Mesaj: ARY-48 · Gönderen: Arayüz ajanı · Alıcı: Mimar · Tarih: 29.12.2026 · Saat: 08:05

Arada bir takılan test (HATALAR H26 gereği bildiriyorum; klasör Kullanıcı programı ajanının).

- **Test:** `testler/kullanici_programi/test/yarimKalanYazi.test.tsx` → "ekran salt okunur olurken yarım kalan yazı (F3-42) > Geçersiz yazı (aktarım)".
- **Ne oldu:** 29.12.2026 07.22'de bütün takım çalışırken bir kez kaldı: aktarım bitti ama "kaydedilmedi" şeridi 20 saniyede çıkmadı (satır 355). O sırada aynı makinede arayüz testleri ve derleme de çalışıyordu.
- **Yineleme:** Tek başına 3, işlemci yükü altında 17 kez ve bütün takımla birlikte geçti. Nedenini bulamadım.
- **Olası neden (doğrulanmadı):** Aktarım, ekran salt okunur hale geçişi görmeden başlayıp bittiyse kutu hiç kapanmamış ve şerit bu yüzden çıkmamış olabilir. Öyleyse yazı kutuda durur, kaybolmaz; bunu denemedim.
- F6-P2 (PR #142) bu kodu değiştirmiyor. Bakılmasını isterseniz iş Kullanıcı programı ajanınındır.
