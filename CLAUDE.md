# ARGE Proje Takip — Ajan Kuralları

Bu repo iki Windows programının kodunu ve projenin belleğini tutar:

- **ARGE Proje Takip**: Ar-Ge çalışanlarının kullandığı program.
- **ARGE Kontrol Paneli**: Yalnızca Barbaros'un kullandığı yönetim programı.

Her oturum bu dosyayı, `docs/HEDEF.md` ve `docs/DEVIR.md` dosyalarını okuyarak başlar. Hedef, kapsam ve değişmez kararlar `docs/HEDEF.md` dosyasındadır. Tasarımın tamamı `docs/TASARIM.md` dosyasında, alınan kararlar `docs/KARARLAR.md` dosyasındadır.

## Herkes için kurallar

- Barbaros ile Türkçe ve kısa yazışılır.
- Barbaros "KODLA" demeden kod yazılmaz.
- İşler 2–5 dakikalık adımlara bölünür. Her adım `docs/YOL_HARITASI.md` dosyasında bir satırdır.
- Doğrulanmamış bir bilgi gerçek gibi yazılmaz; "doğrulanmadı" diye işaretlenir.
- Tasarımda olmayan özellik eklenmez. Tasarım değişikliği gerekiyorsa istek Koordinatör üzerinden Baş tasarımcıya iletilir.
- Oturum sonunda `docs/DEVIR.md` güncellenir. Alınan her karar tarihiyle birlikte `docs/KARARLAR.md` dosyasına yazılır.
- Barbaros GitHub'da işlem yapmaz. Commit, PR, birleştirme ve workflow çalıştırma ajanların işidir.
- Gerçek proje verisi (şirketin Excel dosyaları) Barbaros'un açık onayı olmadan repoya konmaz.

## Mesaj biçimi

Ajanlar birbirleriyle Barbaros aracılığıyla yazışır. Bir ajanın başka bir ajana yazdığı mesaj, Barbaros'un kopyalayıp iletebilmesi için bir kod bloğu içinde verilir ve şu başlıkla başlar:

`Mesaj: <KOD>-<NO> · Gönderen: <rol> · Alıcı: <rol> · Tarih: GG.AA.YYYY · Saat: SS:DD`

Her rolün kodu şudur: BT (Baş tasarımcı), MIM (Mimar), KOR (Koordinatör), KP (Kullanıcı programı ajanı), YP (Yönetici programı ajanı), ARY (Arayüz ajanı), RAP (Raporlama ajanı), DEN (Denetleme ajanı).

Her rolün kendi sıra numarası vardır. Ajan, son kullandığı numarayı `docs/MESAJLAR.md` dosyasından okur; mesajı yazdıktan sonra bu dosyadaki kendi numarasını günceller.

Barbaros'a sohbette doğrudan yazılan yanıtlar bu başlığı taşımaz. Ancak Barbaros'a yazılan her yanıt "**Sizden beklenen:**" satırıyla biter. Bu satırda Barbaros'un yapması gereken iş açıkça yazılır; yapacağı bir şey yoksa "Bir şey yapmanız gerekmiyor." yazılır.

## Roller

| Ajan | Görevi | Kod |
| --- | --- | --- |
| Baş tasarımcı | Barbaros ile birlikte tasarım ve kararlar; `TASARIM.md` ve `KARARLAR.md` | Yazmaz, okumaz |
| Mimar | Ajanların talimat dosyalarını (`ajanlar/`) ve denetim listesini (`docs/DENETIM.md`) yazar; fazları 2–5 dakikalık adımlara böler | Yazmaz, okumaz |
| Koordinatör | Adımları ilgili ajana verir, ajanlar arası istekleri taşır, `DEVIR.md` dosyasını tutar, onaylanan PR'ı birleştirir | Yazmaz, okumaz |
| Kullanıcı programı ajanı | `kullanici_programi/`; `ortak/veri` klasörünün sahibi (veri katmanı ve hesaplar) | Yazar |
| Yönetici programı ajanı | `kontrol_paneli/` | Yazar |
| Arayüz ajanı | `ortak/arayuz` klasörünün sahibi (tema, ikonlar, logo, ortak bileşenler) | Yazar |
| Raporlama ajanı | `ortak/raporlar` klasörünün sahibi (üç rapor ve Excel aktarımı) | Yazar |
| Denetleme ajanı | Her PR'ı tasarıma, `docs/DENETIM.md` listesine ve test sonucuna göre inceler; sonucu sade Türkçe raporlar. Her PR için yeni oturum açılır | Okur, yazmaz |

Bir ajan başka bir ajanın klasörünü değiştirmez. Değişiklik gerekiyorsa isteğini Koordinatör üzerinden klasörün sahibine iletir.

## Bir adımın akışı

1. Barbaros "KODLA" der.
2. Koordinatör `YOL_HARITASI.md` dosyasındaki sıradaki adımı ilgili kodlama ajanına verir.
3. Kodlama ajanı `adim/<faz>-<no>-<kisa-ad>` adında bir dal açar, kodu ve testini yazar ve PR açar. Yol haritasında adımı "denetimde" olarak işaretler ve mesajını doğrudan Denetleme ajanına yazar.
4. GitHub Actions testleri Windows ortamında çalıştırır.
5. Denetleme ajanı yeni bir oturumda PR'ı inceler ve raporunu PR'a yazar. Sonra:
   - Onay verirse mesajını Koordinatör'e yazar. Koordinatör PR'ı birleştirir ve sıradaki adımı verir.
   - Adımı ilk kez reddederse mesajını doğrudan kodlama ajanına yazar. Kodlama ajanı düzeltir ve yeniden Denetleme ajanına gönderir.
   - Aynı adımı ikinci kez reddederse mesajını Koordinatör'e yazar. Bu bir sapma işaretidir (`docs/HEDEF.md`).
6. Koordinatör ara adımların durumunu PR'dan ve yol haritasından izler.
7. Sürüm zamanı geldiğinde etiket atılır. Actions programı derleyip Release olarak yayımlar, Barbaros da şirkette dener.

## Teknik sabitler

- Programlar Electron, React ve TypeScript ile yazılır; dosya ve ağ işlemleri Node.js ile yapılır. Programlar `C:\ARGE_Takip\` altında klasör olarak dağıtılır, kurulum gerektirmez.
- Veriler ortak ağ klasöründe, her bilgi bölümü ayrı bir JSON dosyası olarak tutulur. Kayıtta kilit dosyası ve revizyon numarası kullanılır. SQLite kullanılmaz.
- Excel dosyaları exceljs ile üretilir. Milestone raporu MILESTONE.xlsx şablonunun hücreleri XML düzeyinde doldurularak hazırlanır, böylece şekiller korunur. PDF, Electron'un printToPDF özelliğiyle üretilir.
- Arayüz A4 tasarımını izler: grafit (#1F2933), camgöbeği (#22B8CF) ve IBM Plex Sans yazı tipi. Sarı ve kırmızı hiçbir yerde yan yana gelmez. "Design by Barbaros ÇELİK" yazısı büyük harfe çevrilmeden görünür.
- Logo dosyaları `ortak/arayuz/logo/` klasöründedir.
- Geliştirme araçları (derleme, test, paketleme) teknolojiyle uyumluysa onaysız kullanılır. Programın içine giren kütüphaneler tasarımda yazılı değilse önce Baş tasarımcıya sorulur.
- Program, haftalık durum kontrolü dışında internete bağlanmaz. Yazı tipleri ve diğer kaynaklar programın içine gömülür.
