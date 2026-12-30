# Hata listesi

Amaç (Barbaros, 24.12.2026): Projede yaptığımız hataları tek yerde toplamak, proje bitince incelemek ve sonraki projelerde yinelememek.

**Kurallar**
- Listeyi Mimar tutar. Şu durumlarda bir satır eklenir: bir paketin ikinci RET'i, başarısız sürüm ya da şirket denemesi, Barbaros'un zamanını boşa harcayan bir süreç hatası, veri ya da gizlilik sorunu.
- Bir hata bir satırdır. Aynı hata yinelenirse yeni satır açılmaz, var olan satıra eklenir.
- Yalnızca kayıtlarda görülen yazılır. Kesin olmayan neden "doğrulanmadı" diye işaretlenir.
- Kodlama ajanları bu dosyayı okumaz (token harcamamak için).

**Proje bitince:** Mimar listeyi gruplar, her grubun kök nedenini ve onu önleyecek tek kuralı yazar. Birbirini kapsayan kurallar birleştirilir. Yalnızca başka projelerde de işe yarayacak olanlar, olabildiğince az satırla Barbaros'a sunulur; onayladıkları belleğe kaydedilir.

## Planlama ve tasarım

| No | Tarih | Ne oldu | Neden | Bedeli | Alınan önlem |
| --- | --- | --- | --- | --- | --- |
| H01 | 14–15.12 | Şirket ağında `.json` yazma ve kilit dosyası çalışmadı | Ağ klasörünün türü (WebDAV) tasarımdan önce denenmemişti | Kayıt yöntemi yeniden tasarlandı, 4 test sürümü | Faz 0 denemesi; `.dat` ve kilitsiz revizyon yöntemi |
| H02 | 21–23.12 | Faz 2, 49 adımla başladı, 86 adıma çıktı | Proje kartının ekranları ve ara halleri kodlamadan önce ayrıntılı çizilmemişti | Sürekli soru, onay ve ek paket | Faz 3'ten itibaren bütün tasarım soruları KODLA'dan önce tek turda sorulur |
| H03 | 21.12 | PR #68 açık tasarım sorularıyla birleşti, düzeltme için F2-P4a gerekti | Ajan, yazılı olmayan kararı kendi tahminiyle kodladı | Ek paket | "Önce sor" kuralı |
| H04 | 22.12 | F2-P8 ve F2-P8a toplam 6 RET aldı | Yerel disk uyarısının kuralı eksik yazılmıştı; her RET'te kural yamalandı | Yaklaşık yarım gün | Kritik adımdan önce "Durum → Beklenen sonuç" tablosu |
| H05 | 22.12 | F2-P9 (kayıt ve kapanış) 7 RET aldı | Büyük ve riskli iş tek küçük adım olarak planlandı; kurallar her yazma yoluna ayrı ayrı uygulandı | Yaklaşık 6 saat | Tek merkezi yazma işlevi; kural tablosu; D13 listesi |
| H06 | 22.12 | Eksik ortak bileşenler ekran adımlarını durdurdu (KP-99) | Bileşenler, onları kullanacak ekranlardan önce planlanmamıştı | Bekleme | Arayüz paketleri ekranlardan önce hazırlanır; eksik doğrudan Arayüz ajanına yazılır |
| H07 | 24.12 | 0.1.0 şirkette proje oluşturamadı | Klasör yapısını kuran işlev yazılmıştı ama programın onu ne zaman çağıracağı hiçbir adımda yoktu | Şirket denemesi boşa gitti, ek sürüm | F2-P17; yazılan her işlevin çağrıldığı yer de adıma yazılmalı (kural olması analizde karara bağlanır) |
| H21 | 24.12 | Referans ürün ve DMF / CEP önce iki yerden düzenlenir yapıldı, aynı gün tek yere indirildi | Bilgiler'e eklenen kaydın öteki sekmede görünmeyeceği istek alınırken Barbaros'a örnekle gösterilmedi | F2-57 ve F2-59'un bir kısmı boşa gitti | Bir bilgi birden çok ekranda görünüyorsa giriş yeri tek olur (kural olması analizde karara bağlanır) |

## Test ve denetim

| No | Tarih | Ne oldu | Neden | Bedeli | Alınan önlem |
| --- | --- | --- | --- | --- | --- |
| H08 | 24.12 | H07'yi hiçbir test yakalamadı | Bütün testler klasörleri önceden kuruyordu; gerçek ilk açılış hiç denenmemişti | H07 ile aynı | DENETIM.md I5: her sürümden önce boş klasörle baştan sona test |
| H22 | 24.12 | 0.1.2'de değişiklik öteki ekranlara geç yansıdı; tek kullanıcı kendi değişikliğiyle çakışma sorusu aldı ve seçenekler tıklanamadı | Testler ekranları tek tek ve hızlı taklit ağda deniyordu; ekranlar arası geçiş yavaş ağla denenmemişti. Ağ, yeni yazılan dosyayı listede 2–4 sn geç gösteriyor; program bu gecikmeyi hesaba katmıyordu (KP-132) | Ek paket ve sürüm | F2-P20: ekranlar arası testler yavaş ağ taklidiyle |
| H25 | 24.12 | Birleşen PR #106 (Excel okuma) gerçek dosyada bazı bilgileri yanlış okuyacaktı; testler ve denetim görmedi | Uydurma test dosyasının düzeni gerçek dosyadan farklıydı; denetim gerçek dosyayı göremediği için bunu yalnızca "doğrulanamadı" diye yazdı | PR #109'da düzeltme | Ajan, gerçek dosyada her dolu hücrenin yerini bulduğunu kendi ortamında dener ve sonucu PR'a yazar (F3-12). 25.12: altı gerçek dosyayla denemede 15 bulgu daha çıktı (RAP-19); gerçek örnekler tasarımdan önce, çeşitli ve çok sayıda istenmeli |
| H26 | 24.12 | İki bölüm aynı anda kaydedilince kayıt bitmiyor, geçmiş klasörüne durmadan dosya yazılıyordu; 0.1.2'de de vardı (şirkette görülüp görülmediği doğrulanmadı) | Test arada bir takılıyordu ama takılma bildirilmeden geçilmişti; Arayüz ajanı bildirince arandı | Bir ek adım | Arada bir takılan test hata sayılır, yeniden çalıştırıp geçilmez, nedeni bulunur |
| H09 | 22–23.12 | Birkaç nadir durumun üst üste gelmesini gerektiren açıklar RET sebebi oldu | Denetimin nerede duracağı yazılı değildi | Çok sayıda RET ve ek kural | İhmal sınırı (D14) |
| H10 | 23.12 | PR #91, programda hata yokken yalnızca commit bölünüşü yüzünden reddedildi | Biçim kuralı RET sebebi sayılıyordu | Bir ek denetim | Biçim kusuru RET sebebi değildir (A1). Yinelendi 24.12: PR #103, Mimar'ın verdiği izin bulunamadığı için reddedildi; izin git geçmişinden aranır, süreç sorusu BEKLET olur |
| H24 | 24.12 | PR #104, çizimde bulunan bir düğme "tasarımda yok" denerek reddedildi | Denetleme ajanı yalnızca yazılı tasarıma baktı, çizimi açmadı | Bir denetim turu | A3: çizime bakılmadan "tasarımda yok" denmez |
| H11 | 15.12 | Eşzamanlı yazma testini Barbaros iki bilgisayarda elle yapmak zorunda kaldı | Otomatik yapılabilecek test insana verilmişti | Barbaros'un zamanı | Barbaros'tan yalnızca normal kullanım denemesi istenir |

## Süreç ve iletişim

| No | Tarih | Ne oldu | Neden | Bedeli | Alınan önlem |
| --- | --- | --- | --- | --- | --- |
| H12 | 13–23.12 | Mesajları Barbaros elle taşıdı; mesajlar gecikti, karıştı, biri eksik ulaştı (MIM-64) | Ajanlar arası iletişim insana bağlıydı | Uzun beklemeler, yanlış yönlendirme | Repo içi posta kutusu |
| H13 | 14.12 | Koordinatör rolü yalnızca mesaj aktardı | Gereksiz ara rol | Her adımda ek mesaj | Rol kaldırıldı |
| H14 | 21–23.12 | Onaylı bir kuralın uygulanması için de Barbaros'tan onay istendi | Onay gerektiren ve gerektirmeyen işler ayrılmamıştı | Çok sayıda "onaylıyorum" ve bekleme | Onay sınırı (KARARLAR.md 23.12.2026 10:39) |
| H15 | 22.12 | Her RET'te yeni Denetleme sohbeti açtırıldı | Mimar kendi kuralını yanlış uyguladı | Aynı PR baştan okundu | Yeniden denetim aynı sohbette |
| H16 | 23.12 | Barbaros'a karışık ve gereksiz yönerge verildi (DEN-134, MIM-77) | Mimar repodaki güncel duruma bakmadan yazdı | Kafa karışıklığı | Önce repoya bakılır, sonra tek ve kısa yönerge verilir |

## Araçlar, maliyet ve gizlilik

| No | Tarih | Ne oldu | Neden | Bedeli | Alınan önlem |
| --- | --- | --- | --- | --- | --- |
| H17 | 14.12 | Ajanların etiket ve Release oluşturamadığı iş sırasında anlaşıldı | Araç yetkileri baştan denenmemişti | Sürüm akışı yeniden kuruldu | Etiket ve Release'i iş akışı oluşturur |
| H23 | 24.12 | Denetleme sohbeti PR #104'ü inceledi ama sonucu yazamadı | Repo herkese açılınca oturum salt okunur açıldı; başlatma metni yazma erişimi istemiyordu | Bir denetim yarıda kaldı | Başlatma metni push erişimi ister |
| H18 | 20–23.12 | GitHub test kotası ay bitmeden dolmak üzereydi | Her gönderimde bütün testler çalışıyordu; sürenin çoğu üç ağır taramadaydı | Kota sıkıntısı, uzun bekleme | Yalnızca değişen klasör test edilir; ağır taramalar ayrıldı; dal bitince bir kez gönderilir |
| H19 | 23.12 | Kota konusunda herkese açık depo seçeneği ve sakıncaları Barbaros'a geç söylendi | Mimar seçeneklerin tamamını araştırmadan sundu | Güven kaybı | Maliyet sorununda bütün seçenekler sakıncalarıyla baştan sunulur |
| H20 | 23.12 | Depo açılınca çalışan adları da herkese açık oldu; zip'i tanınmayan biri indirdi | Mimar'ın taraması yalnızca ağ yolu, parola ve Excel'e bakmıştı | Dört çalışanın adı ve görevi sızdı, geri alınamaz | Adlar güncel dosyalardan çıkarılıyor (F2-55); açık depoda kişi adı bulunamaz. Yinelendi 24.12: üç ürün adı 17.37–17.45 arasında PR'sız dalda göründü, dal temizlendi |
| H27 | 28.12 | 0.2.1 kurulunca program ortak klasörü yeniden sordu, seçimden sonra liste boş geldi ve uyarı çıkmadı | Bağlantı ayarı program klasöründe duruyor, yeni sürüm ayrı klasöre açılınca gelmiyor. Bu, Faz 2 devir notunda yazılıydı ama adıma çevrilmedi; Mimar kurulum anlatımında da söylemedi. Önceki sürümün `baglanti.json` dosyası kopyalanınca 14 proje hemen geldi; yani seçilen klasör yanlıştı | Barbaros projelerini kaybettiğini sandı | Kurulum anlatımına ayarın taşınması eklendi; kalıcı çözüm Baş tasarımcıya yazıldı (MIM-138) |
| H28 | 28.12 | Sayfa en alttayken projeye tıklanınca sayfa kaydı ve birçok proje birlikte seçildi | Doğrulanmadı (F4-42) | 0.2.1 kullanımında yanıltıcı; uzun listeyle ilk kez gerçek veride görüldü | Listeler az satırla değil, sayfaya sığmayan sayıda satırla ve kaydırılmış halde denenir |
| H29 | 28.12 | Kutuya yazarken başkasının aynı alana yazdığı değer sorusuz eziliyordu (F2'den beri) | Çakışma testleri kaydedilmiş değişikliklerle yapıldı; kutu açıkken gelen yenileme tablolarda yoktu | Tek kullanıcı olduğu için gerçek kayıp yaşanmadı | Eşzamanlılık tablolarına "kutu açık, henüz girilmemiş" hali eklenir |
| H30 | 29.12 | PR #151 başka bir klasörün testini kırdı, Actions göstermedi; Raporlama ajanı elle çalıştırınca buldu | `testler/veri` Raporlama kodunu da kullanıyor ama yalnızca `ortak/veri` değişince çalışıyordu | Bir test kısa süre `main`'de kırık kaldı | Test koşuluna, testin kullandığı bütün klasörler yazılır (F4-43) |
| H31 | 30.12 | 0.3.0 kurulunca exe'ye tıklanıyor, hiçbir şey açılmıyordu | Zip'ten yalnızca dosyalar kopyalanmış, `resources` ve `locales` klasörleri kalmıştı | Kısa süre açılmadı, veri etkilenmedi | Kurulum anlatımında "klasörler dahil hepsi" ve klasördeki öğe sayısı yazılır (19) |
