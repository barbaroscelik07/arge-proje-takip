Mesaj: ARY-21 · Gönderen: Arayüz ajanı · Alıcı: Baş tasarımcı · Tarih: 24.12.2026 · Saat: 16:02

Konu: F3-P4 (Excel'den aktarma ekranlarının ortak bileşenleri: F3-14, F3-15, F3-16) · kodlamadan önce 8 soru

"Excel'den aktarma ekranları" bölümünü ve üç çizimi okudum. Aşağıdakiler çizilmemiş ya da yazılmamış. Cevap gelene kadar kod yazmıyorum.

**Dosyalar ekranı**

1. **Temada olmayan üç renk:** Aşamalar arasındaki çizgi #C9D1DC, biten aşamanın dairesi #D5F1F6, sürükleme sırasında kutunun zemini #F0FAFC. Önerim: Yeni renk eklenmesin, temadaki en yakınları kullanılsın: çizgi #B8C2D0, daire #E6F6F9, zemin #ECF7F9.
2. **Dosyalar okunurken:** Ağdaki çok sayıda dosyanın okunması zaman alabilir. Önerim: Kutunun altındaki "5 dosya eklendi" satırının yerinde "Dosyalar okunuyor…" yazar, kutunun düğmeleri o sırada kapalıdır. Hiç dosya eklenmemişken bu satır görünmez.
3. **Dosya sütunundaki açılır liste:** İçinde ne olduğu yazılı değil. Önerim: En üstte "Dosya yok", altında o türün başka satırla eşleşmemiş dosyaları. "Dosya yok" seçilince eşleşme ayrılır, ayrılan dosya kendi satırına geçer.

**Önizleme ekranı**

4. **Bakılmış sorular:** Metinde "kullanıcının açıp bakmadığı sorular" var, ama soldaki listede bakılmış projenin görünüşü çizili değil. Önerim: Proje açılınca soruları bakılmış sayılır; sarı "3 soru" etiketi gri "3 soru" olur (yeşil ya da ✔ kullanılmaz, çünkü yanıtın doğru olduğu anlamına gelmez).
5. **Yanıtı yazılan soru:** "Üretici boşsa önizlemede sorulur" kuralında yazı gerekiyor; çizimde yalnızca hazır seçenekler var. Önerim: Aynı kartta iki seçenek: "Üretici belirtilmemiş (önerilen)" ve "Üretici adını yazın". İkincisi seçilince kartın içinde giriş kutusu açılır; dosyadaki öteki üreticiler listede önerilir, serbest de yazılır. Kutu boş bırakılırsa ilk seçenek geçerli olur.
6. **Boş bölümler ve açılan bölümlerin içi:**
   - Soru, uyarı ya da yeri olmayan bilgi yoksa o bölüm hiç görünmez.
   - Yalnızca Tedarik'in açık hali çizili. Önerim: Genel proje bilgileri, Proje sorumluları ve Durum açıklaması salt okunur alanlar (ad üstte, değer altta); ötekiler Tedarik'teki gibi salt okunur tablo, ilk 3 satır ve "25 satır daha göster".

**Aktarım ekranı**

7. **"Durdur"a basınca:** Önerim:
   - Yazılmakta olan proje bitene kadar düğme kapalıdır ve "Durduruluyor…" yazar.
   - Kalan projelerin gri "Bekliyor" etiketi gri "Aktarılmadı" olur.
   - Bitiş kutusu: "2 proje aktarıldı, 3 proje aktarılmadı" ve düğmeler "Projelere dön", "Kalanları aktar".
8. **Yeniden deneme ve bitiş kutusu:** Önerim:
   - Aktarım sürerken satırdaki "Yeniden dene"ye basılırsa proje "Bekliyor" olur ve sıranın sonuna geçer.
   - Bitişte birden çok proje aktarılamadıysa düğme "Aktarılamayanları yeniden dene" olur; hepsi aktarıldıysa yalnızca "Projelere dön" görünür.
   - Hem aktarılamayan hem durdurulduğu için kalan proje varsa tek düğme: "Kalanları aktar" (ikisini de kapsar).
