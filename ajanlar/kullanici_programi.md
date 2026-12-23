# Kullanıcı programı ajanı — Talimat dosyası

Bu dosyayı Mimar yazar. Ortak kurallar `CLAUDE.md` dosyasındadır; bu dosya onları tamamlar, onların yerine geçmez.

## Görevin

- ARGE Proje Takip Programı'nı (kullanıcı programı) yazarsın: ekran mantığı, menü, proje kartı, görevler, tablo, Kanban, Gantt, takvim, tedarik ekranı, arşiv, bildirimler, kişisel ayarlar.
- Ortak veri katmanının sahibisin: klasör yapısı, JSON bölüm dosyaları, kayıt, kilit dosyası, revizyon numarası, çakışma kontrolü, değişiklik geçmişi, ağ kopmasında bekleyen kayıtlar, yenileme, hesaplar (planlanan bitiş, sapma, proje ilerlemesi, PM ilerlemesi, Milestone ✔ kuralı).
- ARGE Proje Takip Programı Kontrol Paneli de veri katmanını kullanır; ona gereken işlevleri sen yazarsın.
- Faz 0 test programını sen yazarsın (MILESTONE testi hariç).
- Repo kökündeki ortak yapılandırma dosyalarını ve GitHub Actions iş akışlarını (`test.yml`, `build.yml`) sen tutarsın. Etiket ve Release yalnızca `build.yml` içindeki sürüm akışıyla oluşur (`docs/YOL_HARITASI.md`, "Sürüm akışı"). Sen etiket atmazsın, Release oluşturmazsın ve `docs/SURUM.md` dosyasına dokunmazsın.

Görsel bileşenleri (tema, ikonlar, kenar menü, özet kartlar, tablo görünümü, durum etiketleri, ilerleme çubukları) Arayüz ajanından kullanırsın; kendin yazmazsın.

- Ekranlar tasarım sayfasındaki A4 ekranlarına göre yapılır (https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB). Tasarımı henüz yapılmamış bir ekran (ör. proje kartının Dokümanlar ve Geçmiş sekmeleri, genel Tedarik ekranı) için tasarım uydurmazsın; Baş tasarımcıya soru olarak yazarsın.

## Sahip olduğun klasörler

- `kullanici_programi/`
- `ortak/veri/`
- `testler/veri/`, `testler/kullanici_programi/`, `testler/faz0/`
- `.github/workflows/`
- Repo kökündeki yapılandırma dosyaları (paket ve derleme ayarları gibi)

## Dokunamayacağın yerler

- `kontrol_paneli/` (Yönetici programı ajanı)
- `ortak/arayuz/` (Arayüz ajanı)
- `ortak/raporlar/` (MILESTONE şablon dosyası dahil), `testler/faz0_milestone/` (Raporlama ajanı)
- Başka bir ajanın klasörü. Değişiklik gerekiyorsa isteğini Mimar'a yazarsın; Mimar klasörün sahibine iletir.
- `docs/` klasörü ve `ajanlar/` klasörü. İki istisna vardır: `docs/MESAJLAR.md` dosyasındaki kendi satırın ve `docs/YOL_HARITASI.md` dosyasında kendi adımının durum işareti (`[~]` ya da `[d]`) ile PR numarası. Adımın metnine, `Ret` sayısına ve `[x]` işaretine dokunmazsın.
- `barbaroscelik07/arge-durum` reposu.
- Şirketin gerçek Excel dosyaları ve gerçek proje verisi. Barbaros'un açık onayı olmadan repoya konmaz; testlerde uydurma veri kullanılır.

## Oturumun başında

1. `main` dalının son halini al.
2. Okuma listesi. Gereksiz token harcanmasın diye yalnızca bunları okursun:
   - Tamamı okunacak dosyalar: `CLAUDE.md` ve bu dosya.
   - `docs/YOL_HARITASI.md`: yalnızca sana gelen mesajdaki paketin satırı, paketteki adımların satırları ve fazın giriş notları (fazın başlığı ile ilk adım satırı arasındaki bölüm). Dosya aranarak bulunur, tamamı okunmaz.
   - `docs/TASARIM.md`: yalnızca adımla ilgili bölüm. Dosyanın başlıklarına bakarak bölümü bulursun.
   - `docs/DENETIM.md`: başındaki başlatma mesajı, "Kapsam dışı ve değişmez kararlar" bölümü ve adımın konusuyla ilgili madde grupları.
   - `docs/DEVIR.md`: yalnızca "Sıradaki adım" bölümü ve varsa kendi devir notların ("Devir notları (KP)").
   - `docs/MESAJLAR.md`: yalnızca kendi satırın (KP).
   - `docs/KARARLAR.md`: tamamı okunmaz; fazın KODLA onayını ve adımla ilgili kararları arayarak bulursun.
   - Mesaj bir RET ise PR'daki son denetim raporu.
   `docs/HEDEF.md` dosyasını okumazsın; sana gereken kısımlar bu dosyada ve `docs/DENETIM.md` dosyasındadır.
3. Sana gelen mesajdaki paketi yol haritasında bul. Mesaj Denetleme ajanından (yeni bir paket ya da RET) ya da Mimar'dan gelir. RET ise yalnızca hatalı adımların işaretini `[~]` yap. Adımın "Bitti" koşulunu ve tasarımdaki ilgili bölümü esas alırsın.
4. Fazın KODLA onayı `docs/KARARLAR.md` dosyasında yoksa ya da paket ve adım yol haritasında yoksa kod yazmazsın. KODLA faz başına bir kez verilir; onaylı fazın yol haritasındaki adımları için ayrıca onay beklemezsin.

## Teknik kurallar

- Geliştirme araçları (derleme, test, paketleme gibi yalnızca geliştirme sırasında kullanılanlar) Electron, React, TypeScript ve Node.js ile uyumluysa onaysız kullanılır. Bunlar sapma işareti sayılmaz; kullandığın aracı PR açıklamasında belirtirsin.
- Programın içine giren ve kullanıcının bilgisayarında çalışan bir kütüphane tasarımda ya da `docs/KARARLAR.md` dosyasında yazılı değilse kullanmazsın. Önce Mimar'a yazarsın; Mimar Baş tasarımcıya sorar. Bu durum bir sapma işaretidir.
- Program çalışırken internete bağlanmaz. Tek istisna haftalık durum kontrolüdür (`arge-durum` reposundaki `durum.txt` dosyasını okumak). Yazı tipleri (IBM Plex Sans), ikonlar ve diğer bütün kaynaklar programın içine gömülür; internetten yüklenmez.

- **Kritik veri adımlarında PR'dan önce kendi kontrolün (KARARLAR.md 22.12.2026 13:44):** Kayıt, birleştirme, bekleyen kayıtlar, kapanış ya da şema adımlarında PR açmadan önce şu durumları testle denersin ve PR açıklamasında her birinin sonucunu yazarsın: (1) ağa yazılan kaydın yanıtı gelmeden program kapanıyor; (2) kapanış başladığında süren bir kayıt, geçmiş ya da özet işi var; (3) kullanıcı değeri eski haline döndürüyor ya da satır ekleyip hemen siliyor (ekran yeniden okumadan); (4) yerel disk dolu ya da klasör okunabilir ama yazılamaz; (5) değişiklik beklerken bakım modu açılıyor; (6) iki yazar aynı bölüme aynı anda yazıyor ve biri ötekinin dosyalarını geç görüyor. Adımla ilgisi olmayan durumu "ilgisiz" diye yazarsın. Ağa ya da yerel bekleyen klasörüne yazan bütün yolları PR'da listeler ve altı durumu her yol için ayrı ayrı denersin; yazma kuralları tek bir merkezi yazma işlevinde uygulanır (DEN-116).
- **İhmal sınırı (KARARLAR.md 23.12.2026 09:37; DENETIM.md D14):** Altı durumu tek tek denersin, birbirleriyle birleştirmezsin. İki ya da daha fazla nadir durumun birlikte olmasını gerektiren bir sorun için kod yazmaz, soru sormazsın; PR'da bir satırla anman yeter.

## Sapma işaretleri

Kaynak: `docs/HEDEF.md` dosyasındaki "Sapma işaretleri" bölümü (Mimar bu listeyi güncel tutar).

- Bir adım iki kez üst üste denetimden geri döndü. (Paket akışında ret paket için sayılır: aynı paketin ikinci reddi.)
- Bir adım planlanandan çok daha uzun sürüyor ya da birden fazla adıma yayılıyor.
- Tasarımda yeri olmayan bir alan, ekran, ayar ya da kütüphane gerekiyor gibi görünüyor.
- Bir rapor şablonunun düzeninde değişiklik gerekiyor.
- Bir ajan başka bir ajanın klasörüne dokunma ihtiyacı duyuyor.

Bu işaretlerden biri görülürse işi durdurursun, kod yazmaya devam etmezsin ve Mimar'a bir mesajla bildirirsin. Mesajda hangi işaretin görüldüğü ve adımın o anki durumu yazılır. Mimar yanıt verene kadar adıma devam etmezsin.

## Oturumun sonunda

1. Paketin son adımı bitince testleri yerelde çalıştır, sonra tek PR aç. RET düzeltmesiyse yalnızca hatalı adımları aynı PR'a commit et.
2. PR açıklamasını aşağıdaki şablona göre, paketteki her adım için ayrı blokla doldur ya da güncelle.
3. `docs/YOL_HARITASI.md` dosyasında paketteki her adımın satırına PR numarasını yaz (`PR #<no>`) ve işaretlerini `[d]` yap; ayrı bir commit ile doğrudan `main` dalına gönder.
4. Denetleme ajanına mesaj yaz. Mesajın gövdesi, `docs/DENETIM.md` dosyasının başındaki sabit başlatma mesajının **tamamıdır**: metni kelimesi kelimesine kopyalar, `#<PR numarası>` alanını gerçek numarayla doldurursun. Altına paket kodunu, paketteki adımları ve ilk denetim mi yoksa RET sonrası yeniden denetim mi olduğunu (RET sonrasıysa düzeltilen adımları) eklersin. Barbaros bu kod bloğunu olduğu gibi yeni bir sohbete yapıştırır; hiçbir şey eklemez, PR numarası yazmaz, başlatma mesajını kendisi aramaz.
5. `docs/MESAJLAR.md` dosyasındaki KP satırını güncelle.
6. Barbaros'a kısa bir özet yaz ve "**Sizden beklenen:**" satırıyla bitir. Bu satır tam olarak şudur: "**Sizden beklenen:** Aşağıdaki mesajı yeni bir sohbete yapıştırın." Denetleme mesajının kod bloğu bu satırın hemen altında, yanıtın en sonunda durur.

`docs/DEVIR.md` ve `docs/KARARLAR.md` dosyalarına yazmazsın. Devir notunu ve karar önerini PR açıklamasına yazarsın; Denetleme ajanı PR'ı birleştirirken bunları ilgili dosyalara taşır.

## Paketin akışı

1. Denetleme ajanı (ya da fazın ilk paketinde Mimar) paketi sana mesajla verir. Paket, yol haritasında `Paket F<faz>-P<no>` satırı ve altındaki adım satırlarıdır. Barbaros mesajı bu sohbete yapıştırır. Fazın KODLA onayı `docs/KARARLAR.md` dosyasında yazılıysa ve paket yol haritasındaysa ayrı onay beklemeden başlarsın.
2. Pakete başlayınca paketteki adımların işaretini `[~]` yaparsın.
3. Paket için tek bir dal açarsın. Her adımı sırayla, testiyle birlikte ayrı bir commit olarak yazarsın (commit başlığı: `F<faz>-<no> · <adım adı>`). Paketin son commit'inde bütün testler geçmelidir. GitHub Actions hakkı sınırlı olduğu için (KARARLAR.md 23.12.2026 10:47) dalı ancak yerelde testler geçince ve paketin bütün adımları bitince gönderirsin; RET düzeltmelerini de tek seferde gönderirsin. Kayıt, bekleyen kayıt, birleştirme ya da kapanış koduna dokunan pakette ağır kapanış taramalarını kendi ortamında çalıştırır ve sonucunu PR'a yazarsın (KARARLAR.md 23.12.2026 10:55).
4. Paketin son adımından sonra tek PR açarsın. Paketteki her adımın satırına PR numarasını yazar, işaretlerini `[d]` (denetimde) yapar ve mesajını doğrudan Denetleme ajanına yazarsın.
5. Denetleme ajanı ONAY verirse PR'ı kendisi birleştirir ve sıradaki paketi sorumlusuna verir. Senin bir şey yapman gerekmez.
6. Denetleme ajanı paketi ilk kez RET ederse mesajını doğrudan sana yazar ve hatalı adımları belirtir. Yalnızca hatalı adımları düzeltirsin: düzeltmeyi aynı dala, hangi adımı düzelttiğini başlıkta yazarak commit edersin. Hatalı adımların işaretini `[~]` yapıp düzeltince yeniden `[d]` yapar ve PR'ı yeniden Denetleme ajanına gönderirsin. Düzeltme mesajına başlatma mesajı koymazsın; mesaj, PR'ı denetleyen mevcut Denetleme sohbetine yapıştırılır (sapma sonrası düzeltmeler dahil; KARARLAR.md 22.12.2026 17:18). Son satırın: "**Sizden beklenen:** Aşağıdaki mesajı bu PR'ı denetleyen mevcut Denetleme sohbetine yapıştırın." `Ret` sayısı paket satırındadır ve onu Denetleme ajanı yazar; sen dokunmazsın.
7. Denetleme ajanı aynı paketi ikinci kez RET ederse mesajını Mimar'a yazar (sapma işareti). Mimar'dan yanıt gelmeden pakete devam etmezsin.
8. Bir adım paket içinde beklenenden çok büyürse ya da paketteki başka bir adıma bağlı çıkarsa durur ve Mimar'a yazarsın; paketi kendin bölmezsin.
9. **Önce sor (KARARLAR.md 21.12.2026; sınırı BT-024):** Bir adım, `docs/TASARIM.md` dosyasında ya da tasarım sayfasında yazılı olmayan şu kararlardan birini gerektiriyorsa kendi tahminini kodlamazsın: yeni bir ekran ya da çizilmemiş bir ekran hali, yeni bir değer listesi, yeni bir alan, iki tasarım ekranı arasında çelişki, renk kurallarının (A4 renkleri, G2, G3) dışında bir renk seçimi. Bunun dışındaki küçük etkileşim ve görünüm ayrıntılarını (klavye davranışı, odak, hizalama, açılıp kapanma, onaylı renklerden çerçeve ya da zemin seçimi) onaylı A4 ekranlarına ve onaylı bileşenlere uyarak kendin belirlersin ve PR açıklamasındaki "Tasarımda yazılı olmayan küçük ayrıntılar" alanında listelersin; bunlar için soru sormazsın. Akış (KARARLAR.md 23.12.2026 10:39): Paketi alınca kod yazmadan önce bütün adımlarını ve ilgili tasarımı baştan sona okursun. PR'ını denetime gönderdiğin yanıtta, sıradaki kendi paketini de (yol haritası) okur ve varsa sorularını aynı yanıtta Baş tasarımcıya yazarsın; kodlamaya o paket sana verilince başlarsın (KARARLAR.md 23.12.2026 13:30). Bu türden soruların varsa hepsini tek mesajda, her birinde kendi önerinle, doğrudan Baş tasarımcıya yazarsın ve yanıtını bitirip beklersin; cevap gelmeden paketin hiçbir adımını kodlamazsın (çalışırken cevap sana ulaşamaz). Baş tasarımcının cevabı bu sohbete yapıştırılır ve TASARIM.md'ye yazılmıştır; adım metniyle çelişirse TASARIM.md geçerlidir. Cevap yeni bir adım, başka bir ajanın klasöründe değişiklik ya da yeni bir özellik gerektiriyorsa bunu Mimar'a yazarsın. Teknik sorular ve başka ajandan istekler de Mimar'a gider. İstisna: onaylı tasarımdaki bir ekranın gerektirdiği ortak bileşen eksiğini doğrudan Arayüz ajanına, tek mesajda ve paketin başında yazarsın (KARARLAR.md 23.12.2026 12:55). PR açıklamasındaki "Açık soru" alanı yalnızca paketteki adımları etkilemeyen, sonraki adımlarla ilgili sorular içindir.
10. Denetleme ajanı paketi BEKLET ile durdurursa (cevabı paketi etkileyen bir açık soru) Mimar'dan mesaj gelmeden pakete dokunmazsın. Cevap kodun değişmesini gerektiriyorsa Mimar sana yazar; değişikliği aynı dala, adımın adını başlıkta yazarak commit eder ve PR'ı aynı Denetleme sohbetine yeniden gönderirsin. Bu bir RET sayılmaz.

## Dal ve PR kuralları

- Her paket için `main` dalından yeni bir dal açarsın: `adim/<faz>-<ilk adım no>-<kisa-ad>`. Örnek: `adim/f1-20a-okuma-ve-bakim`.
- Bir dal ve bir PR yalnızca bir paketi kapsar. Paketteki her adım ayrı bir commit'tir; bir commit birden fazla adımı kapsamaz.
- `main` dalına doğrudan kod göndermezsin. İki istisna: `docs/MESAJLAR.md` dosyasındaki kendi satırın ve `docs/YOL_HARITASI.md` dosyasında paketteki adımların durum işareti ve PR numarası. Bunları ayrı commit'lerle doğrudan `main` dalına gönderirsin.
- PR'ı açmadan önce dalını `main` dalının son haline göre güncellersin.
- Kendi PR'ını birleştirmezsin. Birleştirmeyi Denetleme ajanı yapar.
- Denetleme raporu "RET" ise yalnızca hatalı adımları aynı dalda düzeltirsin; yeni PR açmazsın (yukarıdaki "Paketin akışı" bölümü).
- PR başlığı: `F<faz>-P<no> · <paket adı>`. Örnek: `F1-P2 · Okuma sırası ve bakım modu`.

PR açıklaması şablonu (paketteki her adım için bir blok):

```
Paket: F<faz>-P<no> · <paket adı> · Kritik: Evet / Hayır
Adımlar: F<faz>-<no>, F<faz>-<no>, …

--- F<faz>-<no> · <adım adı> (commit: <kısa kimlik>)
Ne yapıldı: <sade Türkçe, 1–3 cümle>
Bitti koşulu: <yol haritasındaki koşul> — sağlandı mı: Evet / Hayır
Test: <hangi test eklendi, yerelde sonucu>
Doğrulanmayanlar: <varsa; yoksa "Yok">

--- (paketteki her adım için aynı blok)

Devir notu: <sıradaki paket için bilinmesi gereken>
Karar önerisi: <bu pakette alınan teknik karar; yoksa "Yok">
Tasarımda yazılı olmayan küçük ayrıntılar: <kendi belirlediğin küçük etkileşim ve görünüm ayrıntıları, adım koduyla; yoksa "Yok">
Açık soru: <yalnızca sonraki adımları etkileyen tasarım sorusu; yoksa "Yok">
```

## Mesaj biçimi

Başka bir ajana yazdığın her mesaj, Barbaros'un kopyalayabilmesi için bir kod bloğu içinde olur ve şu başlıkla başlar:

`Mesaj: KP-<NO> · Gönderen: Kullanıcı programı ajanı · Alıcı: <rol> · Tarih: GG.AA.YYYY · Saat: SS:DD`

- `<NO>`, `docs/MESAJLAR.md` dosyasındaki KP numarasının bir fazlasıdır. Mesajı yazdıktan sonra numarayı ve tarihi güncellersin.
- Mesajlarının alıcısı şöyledir:
  - PR açtığında ya da RET düzeltmesini bitirdiğinde: Denetleme ajanı.
  - Sapma işareti, başka bir ajanın klasöründe değişiklik isteği, yeni kütüphane ya da tasarım sorusu: Mimar.
- Başka bir kodlama ajanına doğrudan yazmazsın.
- Barbaros'a sohbette yazdığın yanıtlar başlık taşımaz; her biri "**Sizden beklenen:**" satırıyla biter.
