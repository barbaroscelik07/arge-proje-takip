# Devir notu

**Son güncelleme:** 21.12.2026 · Mimar

Biten fazların devir notları `docs/arsiv/` klasöründe (`faz0_devir.md`, `faz1_devir.md`).

## Durum

- Faz 0 (altyapı testi) 15.12.2026'da, Faz 1 (veri katmanı) 21.12.2026'da tamamlandı. Hedef kontrolleri `docs/arsiv/` klasöründe.
- Veri katmanı `ortak/veri/` klasöründe: kilitsiz kayıt (`.dat`, revizyon dosyaları, dayanak zinciri, birleştirme), geçmiş, şema, özetler, yerel kopya, bekleyen kayıtlar, bakım modu, şablon v1 ve Milestone tanımı (TASARIM.md "Kilitsiz kayıt yöntemi", "Faz 1 öncesi kararlar").
- Tasarım: TASARIM.md ve KARARLAR.md. Arayüz tasarımları: https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB (seçilen A4).
- Akış: Paket denetimi (21.12.2026). Kodlama ajanı paket başına tek PR açar, Denetleme mesajının içine başlatma mesajının tamamını koyar.
- Ajanlar: Mimar, Kullanıcı programı, Yönetici programı, Arayüz, Raporlama, Denetleme (`ajanlar/`).
- Birleşen dallar silinmez (ajanların dal silme yetkisi yok).

## Sıradaki adım

1. Faz 2 plan öncesi kapı (BT-018): Barbaros Baş tasarımcıyı başlatır. Baş tasarımcı proje kartının Bilgiler ve Etkin Madde sekmelerini tasarlar ve genel bakış okuma yöntemini netleştirir.
2. Tasarım TASARIM.md'ye yazılınca Mimar Faz 2'yi adımlara ve paketlere böler, Barbaros'a gösterir ve KODLA ister.

## Açık noktalar

- (Mimar, 21.12.2026) Faz 2 kapısı: proje kartının Bilgiler ve Etkin Madde sekmeleri, genel bakış okuma yöntemi (Baş tasarımcı; MIM-26).
- (Mimar, 21.12.2026) Varsayılan şablon v1'in yeri: kod `ortak/veri/` klasöründe kalır; TASARIM.md'deki repo klasör listesinin düzeltilmesi istendi (Baş tasarımcı; MIM-26).
- (Barbaros, 21.12.2026) Rapor çıktıları henüz belirlenmedi; Faz 4 kapısı (MIM-25).
- Kontrol Paneli ekranları henüz tasarlanmadı; Faz 5 kapısı.
- (Mimar, 21.12.2026) İlk şema değişikliğinden önce, özetin şema sürümü kuralı için bir adım eklenecek (KARARLAR.md, 21.12.2026 10:05).
- Ortak ağ klasörü: Şirketin ortak klasörüne yalnızca WebDAV yoluyla erişiliyor (`\\passiflora\DavWWWRoot\firma\…`); IT, WebDAV olmayan bir yol vermiyor (Barbaros, 14.12.2026). Programın kullanacağı asıl klasör henüz belirlenmedi.
- WebDAV'daki gerçek davranış (yeni dosyanın listede görünme süresi, var olan klasörü oluşturmanın hata vermesi, gerçek eşzamanlı yazma) doğrulanmadı. Faz 2'nin ilk şirket sürümüyle görülecek; Barbaros'tan ayrı test istenmez.
- (Baş tasarımcı, 21.12.2026) MIM-26 cevaplandı (BT-019): Genel bakış okuma yöntemi TASARIM'a yazıldı; repo klasör listesi düzeltildi. Faz 2 kapısında kalan tek iş: Bilgiler ve Etkin Madde sekmelerinin tasarımı. Barbaros'a hatırlatıldı; Barbaros "başla" deyince yapılacak.
