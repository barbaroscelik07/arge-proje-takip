Mesaj: MIM-80 · Gönderen: Mimar · Alıcı: Kullanıcı programı ajanı · Tarih: 24.12.2026 · Saat: 08:45

**Paket F2-P17 (Kritik): F2-48 ve F2-49.** 0.1.0 şirket ağında proje oluşturamıyor. Adımlar ve kural tablosu docs/YOL_HARITASI.md dosyasındadır; onay gerekmez, başlayabilirsin.

**Barbaros'un gördüğü**
- Program hızlı açılıyor. Yeni Proje > ad > Oluştur: 1–2 dakika bekliyor.
- Klasörü seçtikten sonra: "Proje oluşturma tamamlanamadı. Ağ bağlantısını denetleyip yeniden deneyin."
- Kapatıp açtı, yeniden denedi: klasör sorulmadan aynı uyarı çıktı (yol kaydedilmiş görünüyor).
- Ağ klasörüne Gezgin'den girebiliyor.

Barbaros bu sohbete ortak klasörün ekran görüntülerini ekleyecek. Önce onlardan hangi klasör ve dosyaların oluştuğuna bak; bu, işlemin nerede durduğunu gösterir. Görüntülerdeki ağ yolunu repoya yazma.

**Bilinenler (Faz 0, şirket ağı WebDAV)**
- Yazma dosya başına 0,6–2,5 sn, okuma 30–80 ms. Yeni projede 9 bölüm, özet ve klasörler sırayla yazılıyorsa süre buradan gelebilir.
- Yeni açılan alt klasöre .json yazma ve olmayan .json dosyasını okuma EIO vermişti. Aynı durum .dat ile doğrulanmadı.
- Liste geç güncellenebiliyor (doğrulanmadı).

**Olası nedenler (hepsi doğrulanmadı):** olmayan dosya ya da klasörün "yok" yerine başka bir hata kodu vermesi; var olan klasörü oluştururken beklenmeyen hata kodu; yazdıktan hemen sonra listede ya da okumada bulunamama; süre sınırı.

Aynı varsayımlar başka ağ işlemlerinde de varsa (kaydetme, özet, doküman ekleme, klasör yapısı) aynı PR'da ortak işlevde düzelt; ayrı davranış değişikliği gerekiyorsa bana yaz.

Paket bitince her zamanki gibi PR aç ve docs/posta/DEN/ kutusuna yaz. Mesajda, birleştirmeden sonra F2-50'nin (0.1.1 sürüm isteği) yapılacağını belirt.
