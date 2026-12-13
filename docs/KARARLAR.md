# Karar günlüğü

Yeni kararlar en üste eklenir. Her satırda tarih, karar ve kimin karar verdiği yazılır.

## 13.12.2026 (Barbaros ve Baş tasarımcı)

- Ajanların birbirine yazdığı mesajlar kod bloğu içinde verilir. Bu mesajlar mesaj numarası, gönderen, alıcı, tarih ve saat başlığıyla başlar. Barbaros'a sohbette yazılan yanıtlar başlık taşımaz, ama "Sizden beklenen" satırıyla biter. Mesaj numaraları `docs/MESAJLAR.md` dosyasında tutulur.

- Sistem iki programdan oluşur: ARGE Proje Takip ve ARGE Kontrol Paneli. Kontrol Paneli'ni yalnızca Barbaros kullanır.
- Sunucu yoktur. Veriler şirketin ortak ağ klasöründe tutulur. IT'nin `sistem\` klasörünü salt okunur yapmayacağı varsayılır; yönetici kuralını yalnızca program uygular ve bu risk kabul edilmiştir.
- Programlar `C:\ARGE_Takip\` altında çalışır, ağda çalışmaz.
- Yaklaşık 10'dan fazla kullanıcı ve 50 civarında proje vardır. İlk etapta çok sayıda proje toplu olarak aktarılacaktır.
- Teknoloji olarak Electron, React, TypeScript ve Node.js kullanılır (AeroSize'daki gibi).
- Veriler bölüm başına JSON dosyası olarak tutulur. Kayıt kilit dosyası ve revizyon numarasıyla yapılır; aynı alan iki kişi tarafından değiştirilirse kullanıcıya sorulur.
- Varsayılan olarak 32 görev ve 9 grup vardır. Görevlerin 30'u Timeline.xlsx'ten gelir, 2'si (31 PV ve 32 in vitro) sonradan eklenmiştir.
- Proje ilerlemesi şöyle hesaplanır: tamamlanan görev / uygulanabilir görev.
- Bir Milestone, bağlı görevlerin tamamı tamamlandığında ✔ alır. Gösterilen tarih, gerçekleşen en geç bitiş tarihidir. Görev–Milestone bağlantıları merkezidir ve yönetici tarafından değiştirilebilir; 16 adım ve 5 faz sabittir.
- Milestone 11 (Stabilite) görev 16 ve 20'ye bağlıdır.
- Raporlar: Proje Raporu (Timeline ve durum dosyalarının birleşimi, Excel), Milestone Raporu (MILESTONE.xlsx ile birebir, Excel) ve Durum Raporu (PDF).
- Milestone raporuna formül yerine sabit değerler yazılır. B3 hücresindeki yazım "ÜRÜN ADI:" olarak düzeltilir.
- Durum PDF'i, kurala bağlı hazır cümlelerle oluşturulur; yapay zekâ ya da internet kullanılmaz.
- Excel aktarımında tek dosya, çift dosya ve toplu aktarım desteklenir.
- Şablon değişiklikleri mevcut projelere yalnızca ekleme olarak aktarılır.
- Güncellemeler Kontrol Paneli'nden yayımlanır. EXE'ye GitHub anahtarı gömülmez.
- Durum kontrolü için public `arge-durum` reposundaki OK/OFF dosyası haftada bir okunur.
- Ajan rolleri şunlardır: Baş tasarımcı, Mimar ve Koordinatör (bu üçü kod yazmaz ve okumaz); Kullanıcı programı, Yönetici programı, Arayüz ve Raporlama ajanları; tek bir Denetleme rolü. Her klasörün tek bir sahibi vardır.
- Tasarım kuralları: Sarı ve kırmızı hiçbir yerde yan yana gelmez. Sarı kullanılan yerde mümkünse yanında lacivert olur. "Design by Barbaros ÇELİK" yazısı görünür.
- Seçilen arayüz A4'tür (grafit, camgöbeği, IBM Plex Sans). Proje kartının Görevler ve Milestone ekranları bu stille çizilmiştir.
- Logonun vektör olarak yeniden çizilmiş hali onaylanmıştır.
