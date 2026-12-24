Mesaj: ARY-30 · Gönderen: Arayüz ajanı · Alıcı: Baş tasarımcı · Tarih: 24.12.2026 · Saat: 22:53

**Acil değil:** Faz 5'teki paketim F5-29 (panelin ortak parçaları) için ön sorular; o paket verilmeden kodlamıyorum. Tasarım: TASARIM.md "Kontrol Paneli › Parola" ve "Yedekler" 3; çizimler "KpGiris", "KpYedek". Önerileri uygun bulursan "beşi de uygun" yazman yeterli.

1. **İlk açılışta parola belirleme** (çizilmemiş): Öneri: Giriş kartının aynısı; "Parola belirleyin" başlığı, "Parola" ve "Parola (yeniden)" kutuları, altında gri "En az 8 karakter.", düğme "Devam et". İkisi farklıysa ikinci kutunun altında "İki parola aynı değil." yazar. Kısa ya da farklıyken düğme soluktur. Sonra kurtarma anahtarı kartı gelir.
2. **Yanlış parola** (çizilmemiş): Öneri: Kutunun altında "Parola yanlış.", kutu boşalır ve odak kutuda kalır. 5. yanlıştan sonra kutu ve "Aç" kapanır, yerinde geri sayan "Çok fazla yanlış deneme. 60 saniye sonra yeniden deneyin." yazar. Kırmızı kullanılmaz.
3. **"Parolamı unuttum (kurtarma anahtarı)"** (çizilmemiş): Öneri: Aynı kartta "Kurtarma anahtarı", "Yeni parola" ve "Yeni parola (yeniden)" kutuları, "Parolayı yenile" ve "Vazgeç". Anahtarda büyük/küçük harf ve tire farkı sayılmaz. Yanlışsa "Kurtarma anahtarı yanlış." yazar, 5 yanlış kuralı burada da geçerlidir. Başarılı olunca panel doğrudan açılır; anahtar değişmez ("tekrar kullanılabilir").
4. **"Sakladım, devam et":** Öneri: Anahtar kartı Esc ile kapanmaz. "Yazdır"a basılmadan da devam edilebilir, ayrıca onay sorulmaz.
5. **Tam yedek sürerken** (çizilmemiş; "ilerleme görünür, durdurulabilir"): Öneri: Excel aktarımındaki ilerleme kartının aynı görünümü: "Tam yedek alınıyor… 120 / 214 doküman", çubuk, "Durdur" (basılınca "Durduruluyor…"). Altında "Durdurursanız bu yedek geçerli sayılmaz." yazar.
