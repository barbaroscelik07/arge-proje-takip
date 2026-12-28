# Kontrol Paneli tasarımı (arşiv, yapılmayacak)

Barbaros 28.12.2026'da ayrı yönetici programından vazgeçti (KARARLAR.md). Bu metin yalnızca ileride gerekirse yeniden ele alınmak üzere saklanır; kodlama dayanağı değildir. Çizimler tasarım sayfasının en alt iki satırındadır.

## Kontrol Paneli

24.12.2026 21:56: Barbaros çizimleri onayladı. Bu bölüm önceki Kontrol Paneli, şablon, güncelleme, yedekleme ve parola maddelerinin yerine geçer. Görünüm: tasarım sayfasının en alt iki satırı, "Kontrol Paneli" (https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB).

Kontrol Paneli sistemi yönetmek için kullanılır, günlük proje takibi için değil. Yalnızca Barbaros kullanır ve parola ile açılır. Menü: Genel durum, Şablon, Kişiler, Çöp kutusu, Yedekler, Sürüm, Ayarlar. Logonun altında "Kontrol Paneli" yazar, menünün altında "Paneli kilitle" bulunur. Panel de kilitsiz kayıt kurallarıyla yazar; hiçbir dosyanın üzerine yazmaz.

### Genel durum

1. **Kartlar:** Ortak klasör (ulaşılıyor / ulaşılamıyor), Son yedek, Projeler (ve çöpteki sayı), Yayındaki sürüm.
2. **Bakmanız gerekenler:** Denetim, panel açılınca bir kez arkada ve "Şimdi denetle" ile çalışır. Konular:
   - Okunamayan kayıt: "Sağlam kaydı kullan" son geçerli kaydı yeni kayıt olarak yazar; bozuk dosya silinmez.
   - Yarım kalan proje: "Çöp kutusuna taşı".
   - Cevap bekleyen çakışma: yalnızca bilgi; soru proje açılınca programda sorulur.
   - Son günlük yedek 2 günden, tam yedek 30 günden eski (hiç alınmadıysa da).
   - Son proje numarası kaydı okunamıyor (aşağıda "Çöp kutusu" 5).
   - Bakım modu açık.
   - Konu yoksa "Sorun yok." yazar.
3. **Eski kayıtlar (DEN-143):** Silmeyi yalnızca Kontrol Paneli yapar, kullanıcı programı hiç silmez. "Temizle" onay ister, önce günlük yedek türünde bir yedek alır. Bir kayıt ancak **hem** en son kayıttan 10 revizyon geride **hem de** 90 günden eskiyse silinir. Birleştirilmemiş dallar, onların dayanakları, dönüşüm yedeği ve geçmiş bölümlerinin son kaydı silinmez. 90 günün ölçüsü kaydın içindeki tarihtir.
   - Uzun süre açılmamış bir programdaki değişikliğin dayandığı kayıt silinmişse ortak değer bilinmiyor sayılır ve "Ortak değeri bilinmeyen alanlar" kuralı uygulanır: değer farklıysa kullanıcıya sorulur, değişiklik kaybolmaz.
4. **Hata kayıtları:** Aynı hata tek satırda, kaç kez görüldüğüyle. "Dosya olarak kaydet" ajanlara gönderilecek dosyayı üretir. "Temizle" onay ister.

### Şablon

1. **Taslak ve yayımlama:** Değişiklikler panelin bilgisayarında taslak olarak durur, "Yayımla"ya basılınca yeni şablon sürümü yazılır (sablon\_v1, v2 …). "Değişiklikleri geri al" taslağı siler (onay ister). "Önceki sürümler" listesinden eski bir sürüm taslağa alınıp yeni sürüm olarak yayımlanır; geçmiş silinmez.
2. **Bilgiler bölümleri:** Bölüm, alan, tablo ve sütun eklenir, adlandırılır, sıralanır, silinir; tür ve zorunluluk seçilir. Türler ve pencereler kullanıcı programındakiyle aynıdır (tabloda en çok 10 sütun). Yayımlanmış bir alanın türü değişmez; yalnızca taslakta yeni eklenenin türü değişir.
   - Programın hesaplarında kullandığı alanlar (ürün adı, durum, öncelik, tür, formülasyon, analitik, hedef bitiş gibi) kilit işaretlidir: silinmez, türü değişmez. Referans Ürün ve DMF / CEP bölümlerinin tablosu, Etkin Madde ve Tedarik sekmeleri sabittir.
   - "Zorunlu", boşken alanın yanında işaret gösterir; kaydı engellemez. (Yeni Proje penceresinin zorunlu alanları değişmez.)
3. **Görevler:** Grup ve görev ekleme, adlandırma, sıralama, silme; öncül ve varsayılan süre. Görev numaraları sabittir; yeni görev en büyük numaranın bir fazlasını alır, silinen numara yeniden kullanılmaz. Milestone'a bağlı görev silinirken uyarılır.
4. **Milestone bağlantıları:** 5 faz ve 16 adım sabittir; adıma görev bağlanır ya da bağ kaldırılır. Bir görev en çok bir adıma bağlıdır. Yayımlanınca bütün projelerin Milestone ilerlemesi yeni bağlantılara göre hesaplanır.
5. **Seçenek listeleri:** Tür, Tedarik kategorisi, sipariş durumu ve birim gibi listeler; "Seçenekleri düzenle" penceresinin aynısı. Programın hesapta kullandığı seçenekler (Temin edildi, İptal, proje ve görev durumları) kilitlidir.
6. **Yayımla penceresi:** Değişikliklerin listesi ve kapsam: "Yalnızca yeni projelere" ya da "Yeni projelere ve seçtiğim projelere". Seçim listesinde Tamamlandı, İptal edildi ve arşivdeki projeler seçili gelmez.
   - Var olan projelere yalnızca **ekleme** yapılır: yeni bölüm, alan, tablo, sütun, görev. Silme, ad ve süre değişikliği uygulanmaz. Projede aynı adlı bölüm ya da alan varsa ikincisi eklenmez, sonuçta yazılır.
   - Eklemeler proje proje yazılır; yazılamayan proje adıyla gösterilir, "Yeniden dene" vardır.
   - Milestone bağlantısı değiştiyse seçime bakmadan bütün projeleri etkilediği sarı satırda yazar.

### Kişiler

Ad, rol (Formülasyon sorumlusu, Analitik sorumlusu, Analist) ve farklı yazılışlar. Değişiklik hemen `kisi_listesi` kaydına yazılır. Bir ad ya da yazılış iki kişide olamaz. Ad değişince eski ad farklı yazılışlara eklenir. Silme ve ad değiştirme projelerdeki yazılı adları değiştirmez.

### Çöp kutusu

1. Çöpteki projeler: ad, numara, taşınma tarihi, son değişiklik, son yedekte var mı. "Geri yükle" onaysızdır. Kendiliğinden boşalmaz.
2. **Kalıcı silme:** Tek ya da toplu. Pencerede adlar ve "SİL" yazma onayı ("sil" de kabul edilir; büyük/küçük ve İ/I farkı sayılmaz).
3. Proje son geçerli yedekte yoksa "Kalıcı olarak sil" soluktur; "Önce yedek alınmalı." ve "Şimdi yedekle" görünür.
4. Silmeden hemen önce `son_proje_no` kaydı yazılır; yazılamazsa silinmez ("Proje numarası kuralı"). Proje klasörü, kopyalanan dokümanlar ve özet kayıtları silinir; ağdaki bağlantılı asıl dosyalara dokunulmaz. Yarıda kesilirse proje çöpte kalır ve silme yeniden denenebilir.
5. **`son_proje_no` kaydı okunamıyorsa (DEN-72):** Proje oluşturma durur, Genel durum'da konu görünür. "Numarayı onar" yeni geçerli kaydı şu değerle yazar: okunabilen bütün kaynakların (proje klasörleri, özetler, eski `son_proje_no` kayıtları, yedeklerdeki numaralar) en büyüğü **+ 100**. Numaralarda boşluk kalması sorun değildir; amaç silinmiş bir numaranın yeniden verilmemesidir. Pencerede "Yeni projeler P-0131'den başlayacak." yazar.

### Yedekler

1. **Günlük yedek:** O gün programı ilk açan bilgisayar arkada alır; kullanıcı beklemez, kapanışı durdurmaz. İçerik: bütün projelerin geçerli son kayıtları, birleştirilmemiş dallar, geçmiş ve `sistem\` ayarları. **Dokümanları içermez.** Yer: ortak klasördeki `yedekler\`.
   - Kilit dosyası yoktur: günün yedeği listede varsa alınmaz. İki bilgisayar aynı anda alırsa ikisi de geçerlidir; temizlikte biri silinir.
   - Yarım kalan yedek geçerli sayılmaz: yedeğin tamamlandığını gösteren kayıt en son yazılır.
2. **Saklama:** 30 gün (7, 30, 90, 365 seçilebilir). Son geçerli yedek otomatik olarak hiçbir zaman silinmez. Eski yedekleri Kontrol Paneli açıldığında siler.
3. **Tam yedek:** Dokümanlar dahil. Barbaros başlatır, ilerleme görünür, durdurulabilir. Excel aktarımındaki ilerleme kartının görünümüyle "Tam yedek alınıyor… 120 / 214 doküman", çubuk ve "Durdur" ("Durduruluyor…"); altında "Durdurursanız bu yedek geçerli sayılmaz." Durdurulan yedeğin yazılmış dosyaları silinir, silinemezse listede görünmez (ARY-30). **Yer: ortak klasörden ayrı başka bir ağ klasörü (Barbaros, 24.12.2026 21:55);** yol panelde seçilir, repoya yazılmaz. Ortak klasörün içi seçilemez. Son 3 tam yedek saklanır. Klasöre ulaşılamıyorsa yedek başlamaz, uyarılır.
   - Büyük tek bir zip yerine dosya dosya ya da küçük parçalar halinde yazılır. Gerekçe: WebDAV'da büyük dosyalar Windows sınırına takılabilir (doğrulanmadı).
4. **Geri yükleme:** Seçtiğim projeler, Bütün projeler ya da Yalnızca ayarlar. Sıra: yedek doğrulanır, şimdiki durumun yedeği alınır ("Geri yükleme öncesi"), yedekteki bilgi en son kaydın üstüne **yeni kayıt** olarak yazılır. Bugünkü kayıtlar silinmez, geri yükleme de geri alınabilir.
   - Pencerede her proje için kaç değişikliğin geri alınacağı yazar; değişmemişse "Aynı".
   - "Bütün projeler"de işlem süresince bakım modu açılır, bitince önceki haline döner. Yedekten sonra oluşturulan projeler kalır.
   - Kalıcı silinmiş proje kendi numarasıyla döner; dokümanları yalnızca tam yedekten gelir. Proje numarası kaydı küçülmez.

### Sürüm

1. Barbaros zip'i GitHub'dan tarayıcıyla indirir, panelde "Dosya seç" ile verir. Sürüm numarası zip'ten okunur; yayındakinden eskiyse ya da ARGE programı değilse yayımlanmaz. Panel, ortak klasör yolunu taşıyan bağlantı ayarı dosyasını zip'e ekler ve zip ile sürüm kaydını ağa yazar. Sürüm kaydı en son yazılır.
2. **Bildirim:** Kullanıcı programı açılışta ve yenilemede "Yeni sürüm var: 0.6.0" gösterir; "İndir" zip'i tarayıcıda açar, "Sonra" o gün için gizler. Program kendini güncellemez.
3. **Zorunlu güncelleme:** Açıksa eski sürüm salt okunur olur ve bildirim gizlenemez. Bilgisayarda bekleyen kayıtlar kaybolmaz, yeni sürümde gönderilir.
4. Ağda son 3 sürüm saklanır. "Yeniden yayımla" eski sürümü yayına alır; o sürüm şimdiki veri biçimini yazamıyorsa düğme soluktur ve nedeni yazar.

### Ayarlar

1. **Ortak klasör:** Yol, "Değiştir", "Bağlantıyı dene". Değiştirme yalnızca panelin bağlandığı yeri ve sonraki sürümün taşıyacağı yolu değiştirir; dosyaları taşımaz. Kullanıcılara yeni sürüm yayımlanınca ulaşır.
2. **Bakım modu:** Kullanıcı programları salt okunur olur, üst şeritte bakım yazısı görünür. Önceden yazılmış, bekleyen kayıtlar bilgisayarda durur, bakım bitince gönderilir. Panel yazabilir.
3. **Duyurular:** Metin (en çok 200 karakter) ve son gün. Kullanıcı kapatabilir; son günden sonra görünmez.
4. **Yenileme aralığı:** 30 sn, 1 dk (varsayılan), 2 dk, 5 dk.
5. **Güvenlik:** Parola değiştirme (eski parola sorulur), yeni kurtarma anahtarı (eskisi geçersiz olur), kendiliğinden kilitlenme (5, 15, 30, 60 dakika; varsayılan 15).
6. Bildirim türleri ve genel bakış alanlarının merkezi ayarı Faz 6'da, o ekranlarla birlikte ele alınır; Faz 5'te yapılmaz.

### Parola

Parolanın kendisi saklanmaz, yalnızca özeti saklanır; en az 8 karakterdir. İlk açılışta parola belirlenir ve kurtarma anahtarı bir kez gösterilir ("Yazdır", "Sakladım, devam et"). Anahtarın süresi dolmaz, tekrar kullanılabilir. 5 yanlış denemeden sonra 1 dakika beklenir. Parola sıfırlamak proje verilerine dokunmaz. Parola paneli korur; ortak klasördeki dosyaları şifrelemez.

Ekran halleri (24.12.2026 23:07, ARY-30):

- **İlk açılış:** Giriş kartında "Parola belirleyin", "Parola", "Parola (yeniden)", gri "En az 8 karakter.", "Devam et". Farklıysa "İki parola aynı değil."; kısa ya da farklıyken düğme soluktur. Sonra kurtarma anahtarı kartı gelir; Esc ile kapanmaz, yazdırmadan da devam edilebilir, ayrıca onay sorulmaz.
- **Yanlış parola:** Kutunun altında "Parola yanlış.", kutu boşalır, odak kalır. 5. yanlışta kutu ve "Aç" kapanır, "Çok fazla yanlış deneme. 60 saniye sonra yeniden deneyin." geri sayar; panel kapatılıp açılsa da süre dolmadan açılmaz. Kırmızı kullanılmaz.
- **Parolamı unuttum:** Aynı kartta "Kurtarma anahtarı", "Yeni parola", "Yeni parola (yeniden)", "Parolayı yenile", "Vazgeç". Büyük/küçük harf ve tire farkı sayılmaz. Yanlışsa "Kurtarma anahtarı yanlış."; 5 yanlış kuralı geçerlidir. Başarılı olunca panel açılır, anahtar değişmez.

