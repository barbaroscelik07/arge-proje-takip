# Faz 1 — Yol haritası (arşiv)

Mimar 21.12.2026'da `docs/YOL_HARITASI.md` dosyasından taşıdı. Bu dosya değiştirilmez.

## Faz 1 – Veri katmanı `[x]`
Bu fazda klasör yapısı, kilitsiz kayıt ve çakışma kuralları, değişiklik geçmişi ve varsayılan şablon v1 kurulur.

Dikkat (TASARIM.md "Ek kararlar", 14.12.2026; Mimar bu fazı adımlara bölerken kullanır):

- Şema sürümü ve sürüm dönüşümü (dönüşümden önce yedek; başarısızlıkta eski veri kalır; eski program yeni şemaya yazmaz).
- Hata yalıtımı (bozuk proje diğerlerini engellemez; bozuk verinin üzerine otomatik yazılmaz).
- Durum açıklaması geçmişi (önceki haller tarihleriyle saklanır).


### Faz 1 adımları

Mimar 15.12.2026'da yazdı (TASARIM.md "Kilitsiz kayıt yöntemi" ve "Faz 1 öncesi kararlar"; BT-011, BT-012). KODLA onayı 15.12.2026 10:58'de verildi.

Giriş notu:

- Kod `ortak/veri/` klasöründe, testleri `testler/veri/` klasöründedir (KP). Veri katmanı yalnızca Node.js ile çalışır, Electron'a bağlı değildir. Ağ klasörünün yolu ve yerel klasörün yolu işlevlere parametre olarak verilir.
- Kayıt yöntemi: Kilit yoktur. Her kayıt `<bölüm>_r<n>_<rastgele>.dat` adlı yeni bir dosyadır ve içeriği JSON'dur. Hiçbir dosyanın üzerine yazılmaz, hiçbir dosyanın adı değiştirilmez. Her kayıt dayanağını (üzerine yapıldığı kaydın adını) taşır; birleştirme kaydı iki dayanak taşır.
- Klasör yapısı TASARIM.md "Klasör yapısı" bölümündedir (`ozetler\` var, `kilitler\` yok). Uzantılar `.dat`'tır; her bölüm tek bir dosya değil, kayıt dosyalarından oluşan bir dizidir.
- Testler ağ olmadan, yerel geçici klasörlerde çalışır. Eşzamanlılık iki senaryoyla denenir: aynı klasöre aynı anda yazan iki "yazar" ve diğerinin dosyalarını geç gören "gecikmeli liste". Barbaros'tan şirket denemesi istenmez. WebDAV'da yeni dosyanın listede görünme süresi doğrulanmadı; Faz 2 sürümüyle normal kullanımda gözlenecek.
- Kullanıcıya soru gereken çakışmalar bu fazda yalnızca işlevin sonucudur ("soru gerekiyor" ve iki değer). Soruyu soran ekran Faz 2'dedir.

**Altyapı**

- [x] **F1-01** · KP · PR #37 · Ret 0 · `ortak/veri/` için TypeScript paketi ve `testler/veri/` test iskeleti (vitest); örnek bir test. — *Bitti:* Yerelde `npm test` geçiyor.
- [x] **F1-02** · KP · PR #38 · Ret 0 · `test.yml`'e `testler/veri/` için Windows işi (Node 22, `npm ci`, `npm test`). — *Bitti:* Bu adımın PR'ında yeni iş çalışmış ve geçmiş.

**Kayıt dosyası ve okuma**

- [x] **F1-03** · KP · PR #39 · Ret 0 · Kayıt dosyası biçimi. Ad: `<bölüm>_r<n>_<rastgele>.dat`. İçerik: şema sürümü, bölüm adı, n, dayanak (bir ya da iki dosya adı), tarih, veri, değişen alanlar. Ad üretme ve addan bölüm, n ve rastgele eki çözme işlevleri. — *Bitti:* Testte ad üretilip geri çözülüyor; biçime uymayan adlar (ör. `.json`, eksik parça) reddediliyor.
- [x] **F1-04** · KP · PR #40 · Ret 0 · Kayıt yazma: Kayıt yeni adla yazılır. Aynı adda dosya varsa üzerine yazılmaz, yeni bir rastgele ek seçilir. — *Bitti:* Testte var olan dosyanın içeriği hiçbir durumda değişmiyor.
- [x] **F1-05** · KP · PR #41 · Ret 0 · Bölüm okuma: Bölümün kayıt dosyaları listelenir, dayanak zinciri (ağaç) kurulur ve en yüksek n'li kayıt esas alınır. — *Bitti:* Testte r1–r5 zincirinde r5 esas alınıyor; zincir doğru kuruluyor.

**Çakışma ve birleştirme**

- [x] **F1-06** · KP · PR #42 · Ret 0 · Çakışma bulma: En son kayda dayanak zinciriyle bağlanmayan her dosya çakışmadır. — *Bitti:* Üç senaryo testte çakışma olarak bulunuyor: aynı n'li iki dosya; A r6 ve r7'yi yazarken B'nin r6'yı görmeden yazdığı kendi r6'sı (en yüksek n A'nın r7'si olsa da); daha düşük n'li birleştirilmemiş bir dal.
- [x] **F1-07** · KP · PR #43 · Ret 0 · Ortak dayanak: Çakışan iki kaydın en yakın ortak dayanağı bulunur. — *Bitti:* Testte dallanan zincirlerde doğru ortak dayanak bulunuyor; birleştirme kaydından sonraki dallanma da dahil.
- [x] **F1-08** · KP · PR #44 · Ret 0 · Otomatik birleştirme: Ortak dayanağa göre iki tarafta farklı alanlar değiştiyse, ikisini içeren ve iki dayanak taşıyan yeni bir kayıt yazılır. — *Bitti:* Testte A'nın ve B'nin farklı alan değişiklikleri birleşik kayıtta birlikte var; çakışma kalmıyor.
- [x] **F1-09** · KP · PR #45 · Ret 1 · Aynı alan çakışması: Aynı alan iki tarafta farklı değiştiyse işlev "soru gerekiyor" sonucunu iki değerle döndürür ve kayıt yazmaz. Seçim verilince birleşik kayıt yazılır. — *Bitti:* Testte soru sonucu iki değeri doğru taşıyor; seçimden sonra çakışma kalmıyor ve birleşik kayıt seçilen değeri taşıyor. (15.12.2026: "seçilmeyen değer geçmişte" şartı F1-12'ye taşındı; Barbaros onayı.)
- [x] **F1-09a** · KP · PR #47 · Ret 0 · Ortak değeri bilinmeyen alanlar (TASARIM.md "Faz 1 öncesi kararlar", 6. madde; BT-013). Bir alanın ortak dayanaktaki değeri bilinmiyorsa: iki taraf aynıysa o değer alınır; alan yalnızca bir tarafta doluysa dolu olan alınır; iki taraf farklıysa "soru gerekiyor" sonucu döner. Ortak değer şu durumlarda bilinmez: ortak dayanak yoksa (iki ayrı başlangıç ya da bozuk veya okunamayan ara kayıt); birden fazla en yakın ortak dayanak varsa ve bunlar o alanda farklı değer taşıyorsa (hepsi aynıysa o değer ortak değerdir). En yüksek n'li dayanağı seçme yöntemi kullanılmaz. Geçmiş bölümünde birleşim, özetlerde yeniden üretme kuralı aynen geçerlidir. Bozuk kayıt otomatik silinmez ve üzerine yazılmaz. — *Bitti:* Dört test geçiyor: iki ayrı başlangıç; bozuk ara kayıt; A1/B1 aynı alanı a ve b yapar, A2 a'yı, B2 b'yi seçerek birleştirir, A2 ile B2 birleşirken soru çıkar; en yakın dayanakların aynı değeri taşıdığı çapraz birleştirmede soru çıkmaz. (15.12.2026 eklendi; Barbaros onayı, BT-013.)
- [x] **F1-10** · KP · PR #46 · Ret 1 · Eski kayıt temizliği: En son kayıttan 10 revizyondan fazla geride kalan kayıtlar silinir. Birleştirilmemiş dallar ve dayanakları bu kurala bağlı değildir. Şema dönüşümünden önceki son kayıt da silinmez (F1-15). — *Bitti:* Testte silinmesi gerekenler siliniyor; korunması gerekenler duruyor.
- [x] **F1-11** · KP · PR #48 · Ret 0 · Eşzamanlılık senaryo testleri (yalnızca test): Ağ olmadan iki yazar aynı bölüme sırayla ve iç içe birer düzine kayıt yazar. Gecikmeli liste senaryosunda bir yazar diğerinin dosyalarını belirli bir süre görmez. A r6–r7 / B r6 örneği de bu adımda yer alır. — *Bitti:* Bütün senaryolarda sonunda hiçbir değişiklik kaybolmamış, otomatik birleştirilebilen her şey birleşmiş, aynı alan çakışmaları "soru gerekiyor" olarak kalmış.

**Geçmiş, şema ve hata yalıtımı**

- [x] **F1-12** · KP · PR #49 · Ret 0 · Değişiklik geçmişi: Geçmiş, proje başına yıl başına ayrı bir bölümdür (`gecmis_<yıl>`, ör. `gecmis_2026`) ve aynı yöntemle yazılır. Her kayıtta değişen alanların önceki ve yeni değeri ile tarih yazılır; kişi ya da bilgisayar kimliği yazılmaz. Çakışmada iki listenin birleşimi alınır, soru sorulmaz. Kullanıcı seçimiyle yapılan birleştirmede (F1-09) seçilmeyen değer de geçmişe yazılır. — *Bitti:* Testte geçmiş girişleri doğru yılın bölümüne yazılıyor; iki yazarın geçmişleri birleşince hiçbir giriş kaybolmuyor ve soru sonucu çıkmıyor; F1-09 seçiminde seçilmeyen değer geçmişte var.
- [x] **F1-13a** · KP · PR #51 · Ret 0 · Derleme kotası (DEN-56): `build.yml`'de PR derlemesi yalnızca `testler/faz0/` ya da `build.yml` değişince çalışır. PR'da derleme çıktısı yüklenmez; yalnızca derlemenin geçtiği görülür. Sürüm akışı (`docs/SURUM.md` ile Release) değişmez. — *Bitti:* Bu adımın PR'ında derleme işi çıktı yüklemeden yeşil. Birleştikten sonra `ortak/veri/` değiştiren bir PR'da derleme işi çalışmıyor (PR #50 ile görülür). (20.12.2026 eklendi; Barbaros onayı.)
- [x] **F1-13** · KP · PR #50 · Ret 1 · Şema sürümü: Program kendisinden yeni şemalı bir bölüme yazmaz ve "güncelleme gerekiyor" sonucunu döndürür; okumayı engellemez. — *Bitti:* Testte yeni şemalı bölüme yazma reddediliyor, okuma çalışıyor.
- [x] **F1-13b** · KP · PR #52 · Ret 0 · Eski derleme çıktılarını silme: Her gün kendiliğinden çalışan bir iş akışı, 1 günden eski Actions çıktılarını (artifact) GitHub'ın kendi iş akışı yetkisiyle siler. Release dosyalarına dokunmaz. — *Bitti:* İş akışı PR'da sözdizimi kontrolünden geçiyor; birleştikten sonraki ilk çalışmada eski çıktılar siliniyor (doğrulanmadı; ilk çalışmanın sonucu DEVIR.md'ye yazılır). (20.12.2026 eklendi; Barbaros onayı.)
- [x] **F1-14** · KP · PR #53 · Ret 0 · Şema dönüşümü: Eski şemalı bir kayıt, dönüştürülmüş yeni bir kayıt olarak yazılır. Dönüşüm başarısız olursa yeni kayıt yazılmaz ve eski veri kalır. — *Bitti:* Testte uydurma bir eski şemayla dönüşüm çalışıyor; dönüşüm hatası yaratılınca eski veri değişmiyor.
- [x] **F1-15** · KP · PR #54 · Ret 0 · Dönüşüm yedeği: Şema dönüşümünden önceki son kayıt yedek sayılır ve F1-10 temizliğinde silinmez; ayrı yedek dosyası yazılmaz. — *Bitti:* Testte dönüşüm öncesi kayıt, 10'dan fazla yeni kayıt ve temizlikten sonra da duruyor.
- [x] **F1-16** · KP · PR #55 · Ret 0 · Hata yalıtımı: Okunamayan ya da JSON'u bozuk bir kayıt dosyası atlanır ve bir önceki geçerli kayıt kullanılır. Bölüm "bozuk dosya var" diye işaretlenir. Bozuk dosyaya yazılmaz, otomatik silinmez. — *Bitti:* Testte bir projenin bozuk dosyası varken o projenin diğer bölümleri ve öteki projeler okunuyor.

**Klasör yapısı, özetler ve yerel kopya**

- [x] **F1-17** · KP · PR #56 · Ret 0 · Klasör yapısı: `sistem\`, `projeler\`, `cop_kutusu\`, `yedekler\` ve `hata_kayitlari\` klasörlerini (yoksa) oluşturan işlev. — *Bitti:* Testte boş bir kökte yapı oluşuyor; var olan klasörlere dokunulmuyor.
- [x] **F1-18** · KP · PR #57 · Ret 0 · Yeni proje: `projeler\P-<no>\` klasörü, `dokumanlar\` alt klasörü ve her bölümün ilk kaydı oluşturulur. Bölümler: genel, etkin_madde, referans, patent, dmf_cep, grls, formulasyon, tedarik, gorevler. Proje numarası çakışırsa yeni numara alınır. — *Bitti:* Testte iki yazar aynı anda proje oluşturunca iki ayrı proje oluşuyor.
- [x] **F1-19** · KP · PR #58 · Ret 1 · Proje özetleri: Bütün özetler `ozetler\` klasöründe, proje başına bir bölüm olarak (`P-<no>`) aynı yöntemle yazılır ve okunur. Özette çakışma olursa soru sorulmaz; özet proje verisinden yeniden üretilip yeni kayıt olarak yazılır. — *Bitti:* Testte özet yazılıp okunuyor; iki yazarın özet kaydı çakışınca proje verisinden yeniden üretilmiş tek bir güncel özet kalıyor.
- [x] **F1-18a** · KP · PR #59 · Ret 1 · Proje numarası kuralı (TASARIM.md "Proje numarası kuralı"; BT-014, BT-015): Yeni numara; `projeler\`, `cop_kutusu\` ve `ozetler\` içindeki numaralar ile `sistem\` altındaki `son_proje_no` kaydının en büyüğünün bir fazlasıdır. Henüz olmayan kaynak 0 sayılır. Var olduğu halde okunamayan bir kaynak varsa numara verilmez, proje oluşturulmaz ve "okunamadı" sonucu döner. Kullanıcı programı `son_proje_no` kaydını yalnızca okur. Proje klasörü "zaten varsa hata ver" biçiminde oluşturulur; var olan klasör hiçbir zaman kullanılmaz, bir sonraki numara denenir. — *Bitti:* Testlerde: çöp kutusunda en büyük numara olan P-0005 varken yeni proje P-0006 oluyor; `son_proje_no` 9 iken P-0010 oluyor; yalnızca `ozetler\` içinde P-0007 varken P-0008 oluyor; okunamayan bir kaynak varken proje oluşmuyor; aynı numaralı klasör önceden varsa o klasöre hiçbir şey yazılmıyor. (21.12.2026 eklendi; Barbaros onayı. F1-19'dan sonra yapılır.)
- [x] **F1-19a** · KP · PR #60 · Ret 0 · Özetin güncel kalması (DEN-69): Her özet kaydı, üretildiği proje kayıtlarının adlarını taşır. Özet okunurken bu kayıtlar ilgili bölümlerin en son kayıtları değilse özet proje verisinden yeniden üretilip yeni kayıt olarak yazılır. Aynı program içinde aynı projenin özet güncellemeleri sırayla yapılır, aynı anda iki güncelleme çalışmaz. — *Bitti:* Testte X → Y → X değişikliği ve geciken ilk güncelleme taklit edilince özet sonunda X oluyor; iki yazar senaryosunda özet, en son proje verisine göre üretilmiş halde kalıyor. (21.12.2026 eklendi; Barbaros onayı. F1-18a'dan sonra, F1-20'den önce yapılır.)
- [x] **F1-20** · KP · PR #61 · Ret 0 · Yerel kopya ve değişiklik bulma: Okunan kayıtlar yerel klasörde saklanır. Sonraki okumada klasör listesi alınır ve yalnızca adı yeni olan dosyalar ağdan okunur; değişme tarihine bakılmaz. Yerel kopya bozuk ya da eksikse ağdan baştan okunur. — *Bitti:* Testte ikinci okumada ağdan yalnızca yeni dosyalar okunuyor (okuma sayısı ölçülüyor).

**Paket F1-P1** · KP · Kritik · Ret 2 · Bekleyen kayıtlar: F1-21 (paket akışından önce tek adım olarak başladı; PR başlığı `F1-21 · …` olabilir)

- [x] **F1-21** · KP · PR #62 · Bekleyen kayıtlar: Ağa yazma başarısız olursa kayıt yerel `bekleyen\` klasörüne yazılır. Bağlantı gelince aynı kurallarla (yeni ad, dayanak, çakışma kontrolü) ağa yazılır, sonra yerelden silinir. Özetin güncel okunması (F1-19a) sırasında yeni özet ağa yazılamazsa eldeki özet "güncel değil" işaretiyle döner; okuma hata vermez. — *Bitti:* Testte ağ yazması bilerek başarısız yapılıyor; kayıt bekliyor ve sonra kayıpsız ağa geçiyor. Ağ yazması başarısızken özet okuması "güncel değil" işaretli özeti döndürüyor. (21.12.2026 eklendi; Barbaros onayı.)

**Paket F1-P2** · KP · Kritik · Ret 1 · Okuma sırası ve bakım modu: F1-20a, F1-22

- [x] **F1-20a** · KP · PR #63 · Yerel kopyada iki düzeltme (DEN-76). Aynı program içinde aynı bölümün okumaları sırayla yapılır; aynı anda iki okuma bir kaydı eksik gösteremez. Yerel kopya diske yazılamazsa (ör. disk dolu) okuma hata vermez, veri doğrudan ağdan okunur. — *Bitti:* Testte aynı bölümün yüzlerce eşzamanlı okumasında hiçbir okuma kayıt eksik göstermiyor ve çakışma bulmuyor. Yerel yazma bilerek başarısız yapılınca okuma ağdan doğru sonucu veriyor. (21.12.2026 eklendi; Barbaros onayı. F1-21'den sonra yapılır.)
- [x] **F1-22** · KP · PR #63 · Bakım modu: `sistem\` altındaki bakım kaydı açıksa yazma işlevleri "bakım modu" sonucunu döndürür; okuma çalışır. Bakım modunda özetin güncel okunması yeni özet yazmaz; eldeki özet "güncel değil" işaretiyle döner. — *Bitti:* Testte bakım açıkken hiçbir dosya yazılmıyor. Bakım modunda özet okuması hata vermiyor. (21.12.2026 eklendi; Barbaros onayı.)

**Paket F1-P3** · KP · Basit · Ret 0 · İçerik: F1-23, F1-24, F1-25

- [x] **F1-23** · KP · PR #64 · Durum açıklaması geçmişi: `genel` bölümünde durum açıklaması değişince önceki hali tarihiyle bölümün içinde saklanır. — *Bitti:* Testte üç değişiklikten sonra iki eski hal tarihleriyle duruyor; güncel açıklama ayrı okunuyor.
- [x] **F1-24** · KP · PR #64 · Milestone tanımı: `sistem\` altında 16 Milestone, 5 faz ve görev bağlantıları TASARIM.md "16 Milestone ve bağlı görevler" tablosundaki gibi yazılır. — *Bitti:* Testte 16 adım, 5 faz ve 20 bağlı görev tablodakiyle aynı (Milestone 11 → görev 16 ve 20).
- [x] **F1-25** · KP · PR #64 · Varsayılan şablon v1: 9 görev grubu ve 32 görev (adları TASARIM.md "32 varsayılan görev (şablon v1)") `sistem\sablonlar\` altında yazılır; yeni proje oluşturulunca görevler `gorevler` bölümüne kopyalanır. — *Bitti:* Testte 9 grup, 32 görev ve görev adları TASARIM.md'deki tablolarla aynı; yeni projede 32 görev var.

**Paket F1-P4** · KP · Basit · Ret 0 · Yerel kopya okunamazsa: F1-20b

- [x] **F1-20b** · KP · PR #65 · Yerel kopya okunamazsa (DEN-82): Yerel kopyadaki bir dosya yazıldıktan sonra okunamazsa (ör. başka bir program dosyayı o an kilitlerse), o kayıt bozuk sayılmaz; veri doğrudan ağdan okunur. Ağdaki dosya da okunamıyorsa hata yalıtımı kuralı (F1-16) geçerlidir. — *Bitti:* Testte yerel okuma bilerek başarısız yapılınca okuma ağdan doğru sonucu veriyor, kayıt "bozuk" işaretlenmiyor ve çakışma bulunmuyor. (21.12.2026 eklendi; Barbaros onayı.)

**Kapanış**

- [x] **F1-26** · MIM · PR — · Ret 0 · Faz 1 hedef kontrolü ve arşiv. — *Bitti:* Rapor Baş tasarımcıya ve Barbaros'a gönderildi; Faz 1 arşivlendi.
