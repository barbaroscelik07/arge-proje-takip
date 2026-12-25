Mesaj: RAP-19 · Gönderen: Raporlama ajanı · Alıcı: Mimar · Tarih: 25.12.2026 · Saat: 08:45

Konu: F3-32 okuma denemesi bitti; `ortak/raporlar` için düzeltme adımları gerekiyor.

6 gerçek proje programın kendi okuma ve eşleştirme yolundan geçirildi (yaklaşık 1.270 dolu hücre). **Hiçbir bilgi kaybolmuyor**: her hücre ya projede ya notlarda bulundu. Aynı dosya yeniden eklenince 6 projede de hiçbir proje dosyası değişmedi. Ama bazı bilgiler yanlış okunuyor ya da gereksiz yere nota düşüyor. Toplu aktarımdan önce düzelmeli.

**A. Yanlış bilgi yazanlar (öncelikli)**
1. Formülle gelen tarih hücresinin sonucu yazıysa ("U.Y." gibi) geçersiz tarih yazılıyor; ekranda "NaN.NaN.NaN" görünüyor. Bir projede 61 yerde. Sonuç "gg.aa.yyyy" yazısıysa tarih olarak okunmalı, değilse boş sayılmalı.
2. Proje başlangıç tarihi boş dosyada formüller 1901–1903 tarihleri üretiyor; hedef bitiş ve planlanan tarihler böyle yazılıyor (bir proje). Boş sayma sınırı 1901 yerine daha geç olmalı (öneri: 2000'den önceki tarih boştur).
3. PSD Hedefi: uzun metnin içindeki kaynak sayfa numaraları, "10-60" gibi aralıklar ve iki üreticinin ayrı değerleri hedef PSD sanılıyor (3 proje). Metnin tamamı ayrışmıyorsa yalnızca nota yazılmalı.
4. Doz / form: "180 mg/FİLM TABLET" gibi boşluksuz yazımda birim forma gidiyor (2 proje).
5. DMF tablosunda "-" belge no, "CEP YOK" ise CEP var sayılıyor.
6. "GENEL NOTLAR / AÇIKLAMALAR" bölümü ve altındaki metinler sipariş oluyor (4 projede 10 satır). Notlara gitmeli.

**B. Yerine gitmeyip nota düşenler**
7. Bütün hücreleri yazı olan ve büyük harfle yazılmış tablo satırı yeni bölüm başlığı sanılıyor; o satır ve altındakiler okunmuyor. 3 projede 14 satır (DMF 6, referans ürün 5, kaynak araştırması 3). `timeline.ts`, `bolumBasligi`.
8. durum dosyasının lot tablosunda "Etken" sütunu olmayan eski düzeni tanınmıyor; o sayfa "Tanınmayan dosya" oluyor (1 proje, 5 lot).
9. Virgülle yazılmış tarih ("gg,aa,yyyy") okunmuyor (1 projede 35 tarih).
10. Tarih sütununda sayı biçimli tarih (Excel gün sayısı) nota gidiyor (1 yer).
11. "-" ile ayrılmış sorumlu adları tek kişi sayılıyor (3 proje).

**C. Gereksiz not ve eksik öneri**
12. Üçüncü sayfa "Süre Referansı" formun kendi tablosudur; 3 projenin her birinde 126 not üretiyor. Atlanmalı.
13. "-" ve "U.Y." dolu sayılıyor: 84 gereksiz not, 2 sahte sipariş, bir projede proje kodu "U.Y.". Boş sayılmalı (DMF Versiyon No'daki "U.Y" kuralı kalır).
14. 29 ve 30 numaralı görevlerin açıklamasındaki şablon yazısı ("Önerilen ek adım - isteğe bağlı, silebilirsiniz") açıklama olarak geliyor. Atlanmalı.
15. Kategori önerisi "İmp" / "İmp." kısaltmasını ve adında C18 geçmeyen bazı kolonları tanımıyor.

3, 10, 11 ve 13 tasarımdaki kuralları biraz genişletir; uygun bulmazsanız Baş tasarımcıya sorulmalı. Altı kural sorusunu ona yazdım (RAP-20); yanıtları da `ortak/raporlar`'ı etkiler. A için ayrı, B ve C için ayrı paket öneririm.

`docs/YOL_HARITASI.md`'de F3-32'yi [x] yaptım: sonuç Barbaros'a sohbette verildi, PR'ı yok.
