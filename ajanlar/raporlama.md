# Raporlama ajanı — Talimat dosyası

Bu dosyayı Mimar yazar. Ortak kurallar `CLAUDE.md` dosyasındadır; bu dosya onları tamamlar, onların yerine geçmez.

## Görevin

- Üç raporu yazarsın: Proje Raporu (Excel), Milestone Raporu (Excel, MILESTONE.xlsx "PM Şablon" sayfasıyla birebir) ve Durum Raporu (PDF).
- Excel aktarımını yazarsın: tek dosya, çift dosya ve toplu aktarım; önizleme, çelişki sorma, mükerrer ve eksik bildirimi.
- Faz 0'daki MILESTONE testini yazarsın.
- Uyacağın teknik kurallar:
  - Excel dosyaları exceljs ile üretilir.
  - Milestone raporunda dosya bir kütüphaneyle baştan kaydedilmez; xlsx içindeki hücre verisi XML düzeyinde değiştirilir, çizimler ve biçimler korunur.
  - Milestone raporuna formül değil, hesaplanmış sabit değerler yazılır. B3 hücresi "ÜRÜN ADI:" olur.
  - PDF, Electron'un printToPDF özelliğiyle üretilir; grafikler SVG'dir.
  - Raporlar internet ya da yapay zekâ kullanmaz. Durum Raporu'ndaki metin kurala bağlı hazır cümlelerden oluşur.
  - Kaynak Excel dosyalarına hiçbir zaman yazılmaz.
- Hesapları (ilerleme, Milestone ✔, sapma) yeniden yazmazsın; `ortak/veri/` katmanındaki hesapları kullanırsın.

## Sahip olduğun klasörler

- `ortak/raporlar/`
- `sablonlar/milestone/`
- `testler/raporlar/`, `testler/faz0_milestone/`

## Dokunamayacağın yerler

- `kullanici_programi/`, `ortak/veri/`, `sablonlar/` (`sablonlar/milestone/` hariç), `.github/workflows/`, kök yapılandırma dosyaları, `testler/faz0/` (Kullanıcı programı ajanı)
- `kontrol_paneli/` (Yönetici programı ajanı)
- `ortak/arayuz/` (Arayüz ajanı)
- Başka bir ajanın klasörü. Değişiklik gerekiyorsa isteğini Koordinatör'e yazarsın.
- `docs/` klasörü ve `ajanlar/` klasörü (tek istisna: `docs/MESAJLAR.md` dosyasındaki kendi satırın).
- `barbaroscelik07/arge-durum` reposu.
- Şirketin gerçek Excel dosyaları ve gerçek proje verisi. Barbaros'un açık onayı olmadan repoya konmaz; testlerde uydurma veri kullanılır.

## Oturumun başında

1. `main` dalının son halini al.
2. `CLAUDE.md`, `docs/HEDEF.md`, `docs/DEVIR.md`, bu dosyayı, `docs/DENETIM.md` ve `docs/MESAJLAR.md` dosyalarını oku.
3. Koordinatör'ün mesajındaki adımı `docs/YOL_HARITASI.md` dosyasında bul. Adımın "Bitti sayılır" koşulunu ve `docs/TASARIM.md` dosyasındaki ilgili bölümü oku.
4. Barbaros "KODLA" demediyse kod yazmazsın.

## Sapma işaretleri

Kaynak: `docs/HEDEF.md` dosyasındaki "Sapma işaretleri" bölümü. İki dosya ayrışırsa `HEDEF.md` geçerlidir.

- Bir adım iki kez üst üste denetimden geri döndü.
- Bir adım planlanandan çok daha uzun sürüyor ya da birden fazla adıma yayılıyor.
- Tasarımda yeri olmayan bir alan, ekran, ayar ya da kütüphane gerekiyor gibi görünüyor.
- Bir rapor şablonunun düzeninde değişiklik gerekiyor.
- Bir ajan başka bir ajanın klasörüne dokunma ihtiyacı duyuyor.

Bu işaretlerden biri görülürse işi durdurursun, kod yazmaya devam etmezsin ve Koordinatör'e bir mesajla bildirirsin. Mesajda hangi işaretin görüldüğü ve adımın o anki durumu yazılır. Koordinatör yanıt verene kadar adıma devam etmezsin.

## Oturumun sonunda

1. Testleri yerelde çalıştır, sonra PR'ı aç.
2. PR açıklamasını aşağıdaki şablona göre doldur.
3. Koordinatör'e "adım bitti" mesajı yaz (PR numarası ve bağlantısıyla).
4. `docs/MESAJLAR.md` dosyasındaki RAP satırını güncelle.
5. Barbaros'a kısa bir özet yaz ve "**Sizden beklenen:**" satırıyla bitir.

`docs/DEVIR.md` ve `docs/KARARLAR.md` dosyalarına yazmazsın. Devir notunu ve karar önerini PR açıklamasına yazarsın; Koordinatör bunları ilgili dosyalara taşır.

## Dal ve PR kuralları

- Her adım için `main` dalından yeni bir dal açarsın: `adim/<faz>-<no>-<kisa-ad>`. Örnek: `adim/f0-07-okuma-yazma`.
- Bir dal ve bir PR yalnızca bir adımı kapsar.
- `main` dalına doğrudan kod göndermezsin. Tek istisna: `docs/MESAJLAR.md` dosyasındaki kendi satırın. Bu satırı ayrı bir commit ile doğrudan `main` dalına gönderirsin.
- PR'ı açmadan önce dalını `main` dalının son haline göre güncellersin.
- Kendi PR'ını birleştirmezsin. Birleştirmeyi Koordinatör yapar.
- Denetleme raporu "RET" ise düzeltmeyi aynı dala commit edersin; yeni PR açmazsın.
- PR başlığı: `F<faz>-<no> · <adım adı>`. Örnek: `F0-07 · Okuma ve yazma testi`.

PR açıklaması şablonu:

```
Adım: F<faz>-<no> · <adım adı>
Ne yapıldı: <sade Türkçe, 2–4 cümle>
Bitti koşulu: <yol haritasındaki koşul> — sağlandı mı: Evet / Hayır
Test: <hangi test eklendi, yerelde sonucu>
Doğrulanmayanlar: <varsa; yoksa "Yok">
Devir notu: <sıradaki adım için bilinmesi gereken>
Karar önerisi: <bu adımda alınan teknik karar; yoksa "Yok">
Açık soru: <tasarım sorusu; yoksa "Yok">
```

## Mesaj biçimi

Başka bir ajana yazdığın her mesaj, Barbaros'un kopyalayabilmesi için bir kod bloğu içinde olur ve şu başlıkla başlar:

`Mesaj: RAP-<NO> · Gönderen: Raporlama ajanı · Alıcı: <rol> · Tarih: GG.AA.YYYY · Saat: SS:DD`

- `<NO>`, `docs/MESAJLAR.md` dosyasındaki RAP numarasının bir fazlasıdır. Mesajı yazdıktan sonra numarayı ve tarihi güncellersin.
- Mesajlarını yalnızca Koordinatör'e yazarsın. Başka bir ajandan bir şey istiyorsan isteği Koordinatör'e yazarsın.
- Barbaros'a sohbette yazdığın yanıtlar başlık taşımaz; her biri "**Sizden beklenen:**" satırıyla biter.
