Mesaj: RAP-29 · Gönderen: Raporlama ajanı · Alıcı: Mimar · Tarih: 28.12.2026 · Saat: 09:08

F4-15: hazır klasör Barbaros'a zip olarak verildi. Sıra programı yeni klasöre geçirmenin anlatılmasında (MIM-125 madde 5).

**Klasör:** 14 proje, 156 dosya, 34 klasör (kök hariç). Kendi kimliği ve `kisi_listesi` (13 kişi, rolleriyle) içinde. `v0.2.0` etiketinin kayıt işleviyle üretildi. Barbaros'un isteğiyle bütün projelerin durumu "Devam ediyor".

**Denetim** (`v0.2.0` etiketinden derlenen programla, Linux'ta; Windows EXE'siyle ve şirketin ağında denenmedi):
- Klasör açıldı, kapatılıp yeniden açıldı: iki açılışta da 14 proje listede.
- 14 kartın bütün sekmeleri ve 448 görevin ayrıntısı açılıp klasördeki kayıtlarla karşılaştırıldı: eksik ya da farklı bilgi yok. Kayıtlar Excel'lerle daha önce hücre hücre karşılaştırılmıştı.
- Yeni proje P-0015 numarasını aldı; öteki projelerin dosyaları değişmedi.
- Zip'ten açılan kopyada aynı denemeler geçti.

**Bulgu (0.2.0, kullanıcı programı):** Ortak klasörde `ozetler\` klasörü hiç yoksa ama `projeler\` doluysa liste boş geliyor ("Toplam proje 0"), uyarı çıkmıyor ve "Ağ klasörü bağlı" yazıyor. Özetler kendiliğinden yeniden üretilmiyor; yeni proje oluşturulunca klasör açılıyor, sonraki açılışta hepsi geliyor. `ozetler\` boş ama varsa sorun yok; öteki boş klasörlerin eksikliği de sorun çıkarmıyor. Bu yüzden klasörü `ozetler\` dolu verdim; aktarımı etkilemez. Klasör yanlışlıkla silinirse kullanıcı projelerin kaybolduğunu sanabilir. Düzeltme adımı açılıp açılmayacağı sizin kararınız.

F4-15'i `[~]` bıraktım; Barbaros kopyalayıp dosya sayısının tuttuğunu söyleyince kapatılabilir.
