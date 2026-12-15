# Faz 0 — Hedef kontrolü (F0-31)

Mimar, 15.12.2026. Baş tasarımcıya MIM-15 ile gönderildi, Barbaros'a özet olarak verildi. Kaynak: `docs/arsiv/faz0_yol_haritasi.md`, Denetleme raporları, `docs/KARARLAR.md`.

1. **Faz işini yaptı mı?** Yedi sorunun beşi cevaplandı:
   - Program `C:\ARGE_Takip\` klasöründen açılıyor.
   - Ağda `.json` dışındaki uzantılarla dosya işlemleri çalışıyor.
   - MILESTONE.xlsx'te faz okları korunuyor.
   - Durum dosyası Electron'un ağ işleviyle okunuyor.
   - 100 dosya 7–8 sn'de okunuyor.

   Güncelleme sorusu, yöntem değiştiği için iptal edildi (yarı otomatik güncelleme). İki bilgisayardan eşzamanlı yazmada kilit yöntemi başarısız oldu; kilitsiz yönteme geçildi. Eksik kalanlar (doğrulanmadı): kilitsiz yöntem şirkette denenmedi; WebDAV'da yeni bir dosyanın listede ne kadar sürede göründüğü ölçülmedi; yarı otomatik güncelleme denenmedi.
2. **Tasarımda olmayan bir şey eklendi mi?** Asıl programlara bir şey eklenmedi; Faz 0 kodu `testler/` altında kaldı. Plan dışı 21 adım eklendi (F0-18a, F0-32 – F0-51); hepsi Barbaros'un onayıyla, ortaya çıkan sorunları ölçmek için.
3. **Değişmez kararlardan biri zorlandı mı?** S2 (ortak ağ klasörü, hiçbir veri sessizce ezilmez) zorlandı: Klasör WebDAV çıktı, kayıt yöntemi iki kez değişti (`.dat`, kilitsiz revizyon). Karar korundu: sunucu yok, veri ezilmiyor. Barbaros'un eşzamanlı yazma tedbirlerini kaldırma önerisi S2 ile çeliştiği için uygulanmadı. Diğer değişmez kararlar zorlanmadı.
4. **Süre sapması:** İlk plan 31 adımdı. Faz 52 adımla bitti (21 ek adım, 1 iptal); 13.12.2026 akşamından 15.12.2026 öğlesine kadar sürdü. İki adım birer kez reddedildi (F0-01, F0-44); ikinci ret olmadı. Şirket denemeleri Barbaros için zahmetli oldu; Barbaros iki bilgisayarlı test istemiyor.
5. **Sonraki faz hedefe hizmet ediyor mu?** Evet. Faz 1, Faz 0'ın ortaya çıkardığı en büyük riske, yani WebDAV'da güvenli kayda, kilitsiz yöntemle yöneliyor. Testleri Barbaros'tan deneme istemeden, ağ olmadan yapılıyor. Kalan risk: Yeni dosyanın listede geç görünmesi çakışmaları artırabilir; yöntem bunu kayıpsız çözecek biçimde tasarlandı ve gerçek davranış Faz 2 sürümüyle gözlenecek.
