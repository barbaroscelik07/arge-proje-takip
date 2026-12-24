Mesaj: RAP-3 · Gönderen: Raporlama ajanı · Alıcı: Baş tasarımcı · Tarih: 24.12.2026 · Saat: 15:05

**Faz 3 Excel aktarımı: tasarım soruları (MIM-89 ön incelemesi, tek mesaj).** Kod yazılmadı. Her sorunun yanında önerim var; "Önerim kabul" demeniz yeterli.

Kaynak: örnek Timeline ve durum dosyaları ile MILESTONE şablonu. Yalnızca sayfa, sütun ve başlık yapısı yazıldı.

**1. Ürün adı ve eşleştirme anahtarı.** Timeline'ın "Ürün Bilgisi" sayfasında ürün adı alanı boş; başlıkta yalnızca yer tutucu var. Ürün adı durum dosyasının A1 hücresinde (etken adı), MILESTONE'da C3 hücresinde var.
Önerim: Toplu aktarımda eşleştirme ürün adıyla yapılır. Timeline'da ad yoksa Timeline'ı ancak durum dosyasıyla birlikte ya da kullanıcının adı onaylamasıyla aktarırız. Tek Timeline aktarımında ad önizlemede kullanıcıya sorulur.

**2. Planlanan süre formülü kırık.** Süreç Takibi sayfasının "Planlanan Süre" sütunundaki formül bir silinmiş sayfaya (#REF!) bağlı; kayıtlı değerler boş. Bu yüzden planlanan bitiş, sapma ve zincirli planlanan başlangıçlar dosyada hesaplanmış değil.
Önerim: Süre dosyadan boş gelirse planlanan süre boş kalır, planlanan bitiş hesaplanmaz, önizlemede "süre yok" uyarısı çıkar. Süreyi kullanıcı programda girer.

**3. "Tamamlandı" kuralı ile yüzde kuralı çelişiyor.** Bir adımda gerçekleşen bitiş dolu ama tamamlanma yüzdesi 0 (adım 8). TASARIM'a göre bitiş girilince "Tamamlandı" olur; Excel aktarım kuralına göre %0 ve başlangıç yoksa "Başlamadı" olur.
Önerim: Gerçekleşen bitiş doluysa "Tamamlandı" (TASARIM'daki görev kuralı). Önizlemede yüzde ile çelişki "çelişki" olarak sorulur.

**4. Milestone ✔ kuralı şablonla çelişiyor.** MILESTONE şablonunun ✔ işaretleri, adımın planlanan tarihi bugünden önce mi diye bakan formüllerle çıkıyor. TASARIM'da ✔, bağlı görevlerin hepsi tamamlanınca konuyor. Milestone raporunda sabit değer yazacağımız için biri seçilmeli.
Önerim: TASARIM kuralı (bağlı görevler tamamlanınca ✔ ve en geç gerçekleşen bitiş). Şablondaki formüller değil, programın hesapladığı değer yazılır.

**5. Patent alanları.** Timeline'da "Talep Edildiği Tarih" ve "Cevaplanma Tarihi" var; TASARIM'da bu iki alan yok. İncelenme durumu serbest metin; TASARIM'da değer listesi ("İncelendi", "Cevap bekleniyor").
Önerim: İki tarih alanı Patent bölümüne eklensin. Durum metni listeye eşlenir; eşleşmeyen metin serbest yazılır (gri).

**6. DMF satırlarında üretici adı yok.** TASARIM'da DMF/CEP satırı üretici başına tutulur, Timeline'da DMF satırlarında üretici sütunu yok.
Önerim: Üretici boşsa satır "üretici belirsiz" uyarısıyla önizlemeye girer; kullanıcı üreticiyi seçer. Aktarım o satırı atlamaz.

**7. Kategorisiz malzeme listesi.** Timeline'da "API hammadde / referans standart / kolon / reaktif" tek bölümde, kategori sütunu yok. Etkin madde (API) ile Tedarik ayrımı yapılamaz.
Önerim: Kategori tahmin edilmez. Önizlemede kategori kullanıcıya sorulur; toplu aktarımda "Diğer" ile girilip uyarı çıkar.

**8. Aynı tablo iki kez.** Ürün Bilgisi sayfasında aynı malzeme tablosu iki kez var (ikinci kopya ayrı başlıkla).
Önerim: Mükerrer kayıt önizlemede bildirilir; ikinci kopya atlanır, kullanıcı onaylar.

**9. Ürün Bilgisi'ndeki bazı alanların hedefi.** Doz/farmasötik form, proje kodu, proje başlangıç tarihi (Süreç Takibi'nin ilk adımını besliyor) için TASARIM'da açık bir alan yok. Proje kodu, Proje numarası kuralıyla (MIM-21) çakışabilir.
Önerim: Doz/form Referans Ürün bölümündeki ürün bilgisine yazılır. Proje kodu aktarılmaz, yalnızca önizlemede gösterilir. Proje başlangıç tarihi ilk görevin planlanan başlangıcı olarak alınır.

**10. Durum dosyasındaki alanlar.** "Üretim Yöntemi", "Format Bilgileri", "Etken Sipariş Durumu" için hedef bölüm yok. "Proje Durumu" metni de dosyada etiketli değil; A19:J26 birleşik alan boş görünüyor.
Önerim: Üretim yöntemi ve format bilgisi Formülasyon ve Üretim bölümüne; etken sipariş durumu Etkin Madde kartının durum alanına (yoksa not olarak açıklamaya) yazılır. Proje durumu metni, bu alan doluysa Formülasyon kutusuna gider.

**11. Lot tablosu.** Durum dosyasında "Lot No / Geliş Bilgisi" tek sütun; sipariş tarihi, tahmini geliş ve geliş tarihi ayrı değil; miktar biriminin sütunu yok.
Önerim: Lot ve geliş tarihi ayrıştırılabiliyorsa ayrılır, ayrışmıyorsa lot alanına yazılır ve önizlemede uyarılır. Birim listeden kullanıcı seçer.

**Çizilmemiş ekranlar (Excel aktarımı, TASARIM'da yok):** dosya/klasör seçme (tek, çift, toplu), eşleştirme listesi, önizleme, çelişki sorma, mükerrer kayıt bildirimi, eksik bilgi bildirimi, toplu aktarım listesi, sonuç. Bunların tasarım sayfasında çizilmesini istiyoruz; önce bu ekranlar çizilmeden Faz 3 adımlara bölünmez (TASARIM "Excel aktarımı" bölümü).

**Doğrulandı (sapma yok):** Gerçekleşen süre (bitiş − başlangıç + 1), planlanan bitiş (başlangıç + süre − 1), planlanan başlangıç (önceki bitiş + 1) ve sapma (gerçekleşen − planlanan, artı gecikme) formülleri TASARIM ile aynı. Adım adları 1–30 TASARIM ile birebir.

**Sizden beklenen:** Bu 11 soruya kısaca "kabul" ya da değişiklik yazın. Yanıt gelince Mimar'a ayrıca iletirim.
