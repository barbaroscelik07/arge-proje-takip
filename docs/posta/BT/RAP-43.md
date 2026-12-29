Mesaj: RAP-43 · Gönderen: Raporlama ajanı · Alıcı: Baş tasarımcı · Tarih: 29.12.2026 · Saat: 22:11

Konu: F5-P8 (Proje Raporu'nu geri okuma): tasarımda yazmayan dokuz durum

İlke önerim: Excel'e yazılan hiçbir şey sessizce kaybolmaz; alınamayan, "Uyarılar"da yeriyle yazar.

1. **Okunamayan hücre** (tarih hücresinde "Mart sonu", sayı hücresinde "yaklaşık 5"): Alınmaz, programdaki kalır, uyarı yazar. Miktarda birim silinmişse eski birim geçerlidir; yeni satırda birim yazılmamışsa boş kalır.
2. **Excel'de değişen satır ya da alan programda bu arada silinmişse:** Yeniden açılmaz, uyarı yazar.
3. **Kopyalanmış satır:** E 12 "ikincisi yeni kayıttır" diyor. Kopya asıl satırın üstüne eklenip değiştirilirse bu, asıl satırı değiştirir. Öneri: ilk değerlerine daha yakın olan asıl satırdır; eşitse üstteki.
4. **Aynı dosyanın ikinci kez aktarılması:** Kimliksiz satır, rapordan sonra programa eklenmiş ve dolu bilgileri aynı olan bir satırla eşleşirse eklenmez. İki aktarma arasında Excel'de değiştirilmişse yine "Yeni satır" olarak görünür. Kullanıcı aktardıktan sonra yeni rapor almalıdır; bunu söyleyen bir yazı istenirse ekran KP'nindir.
5. **Excel'den silinen satır:** Sipariş ve lot yalnızca Tedarik'ten silinirse sayılır; Kart'taki lot tablosundan silinmesi dikkate alınmaz. Siparişi olmayan menşei Kart'tan silinirse sayılır. Alan satırı silinirse o alanlar değişmemiş sayılır. Sayfanın tamamı silinmişse soru çıkmaz, "Tedarik sayfası dosyada yok, okunmadı." uyarısı yazar.
6. **Yeni etkin madde siparişi** (Tedarik, Kategori "Etkin madde"): Malzeme bir etkin maddenin adıyla aynıysa (harf farkı sayılmaz) ona; Malzeme boş ve projede tek etkin madde varsa ona yazılır. Üretici adı aynı olan menşeiye, yoksa yeni menşeiye. Etkin madde bulunamazsa Tedarik'te olağan satır olur, uyarı yazar.
7. **Excel'de eklenen ya da silinen sütun:** Görevler ve Tedarik'te sütunlar başlığıyla bulunur; tanınmayan sütun alınmaz, uyarı yazar. Proje Kartı dar sütunlardan kurulu olduğu için orada sütun eklenmiş ya da silinmişse yalnızca o sayfa okunmaz, uyarı yazar; öteki iki sayfa aktarılır.
8. **Programda yeri olmayan yazı** (sayfanın boş yerine yazılan not, Kart'taki lot ya da doküman tablosuna eklenen satır, adı yazılmamış yeni görev): Alınmaz, uyarı yazar.
9. **İkiye bölünmüş tabloda yeni satır** (E 21): İki parçadaki yeni satırlar ilk sütundaki adla eşleşir; ad yazılmamışsa sırasıyla.

**Bilgi:** Hesaplanan hücreye elle yazıldığını her yerde kesin söyleyebilmek için gri hücrelerin ilk değerini de gizli sayfaya yazacağım (biçim sürümü değişmez, görünüş değişmez). 0.3.0'dan alınmış raporlar da okunur; onlarda bu uyarı yalnızca formülü silinmiş hücreler için çıkar.

Öneriler uygunsa "uygun" yazmanız yeter.
