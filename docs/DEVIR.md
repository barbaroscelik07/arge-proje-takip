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

1. Faz 2 adımlara bölündü (F2-01 – F2-47 ve F2-41a/b, 17 paket; `docs/YOL_HARITASI.md`). Barbaros planı onaylayıp KODLA derse Mimar onayı KARARLAR.md'ye yazar ve ilk paketi (F2-P1, Arayüz ajanı) verir.
2. BT-021 ile plan güncellendi (F2-04, F2-09, F2-26, F2-44, F2-46 değişti; F2-41a, F2-41b eklendi). KODLA bu güncel plan için istenir.

## Açık noktalar

- (Mimar, 21.12.2026) Faz 2 plan içi kapı (BT-021): F2-P14a birleşince Barbaros'a Dokümanlar ve Geçmiş sekmelerinin tasarlanması hatırlatılır; görünüm TASARIM.md'ye yazılmadan F2-P15 verilmez.
- (Baş tasarımcı, 21.12.2026) Genel Tedarik ekranının görünümü çizilmedi; Faz 6'da o adımdan önce haber verilecek (Faz 6 dikkat notu).
- (Barbaros, 21.12.2026) Rapor çıktıları henüz belirlenmedi; Faz 4 kapısı (MIM-25).
- Kontrol Paneli ekranları henüz tasarlanmadı; Faz 5 kapısı.
- (Mimar, 21.12.2026) İlk şema değişikliğinden önce, özetin şema sürümü kuralı için bir adım eklenecek (KARARLAR.md, 21.12.2026 10:05).
- Ortak ağ klasörü: Şirketin ortak klasörüne yalnızca WebDAV yoluyla erişiliyor (`\\passiflora\DavWWWRoot\firma\…`); IT, WebDAV olmayan bir yol vermiyor (Barbaros, 14.12.2026). Programın kullanacağı asıl klasör henüz belirlenmedi.
- WebDAV'daki gerçek davranış (yeni dosyanın listede görünme süresi, var olan klasörü oluşturmanın hata vermesi, gerçek eşzamanlı yazma) doğrulanmadı. Faz 2'nin ilk şirket sürümüyle görülecek; Barbaros'tan ayrı test istenmez.
- (Baş tasarımcı, 21.12.2026) Faz 2 kapısı tamamlandı (BT-020): Bilgiler, Etkin Madde ve Tedarik sekmeleri ile kişi listesi TASARIM.md'ye yazıldı; Barbaros onaylı. Genel Tedarik ekranının görünümü ayrıca gösterilecek. Mimar Faz 2'yi adımlara bölebilir.
- (Baş tasarımcı, 21.12.2026) MIM-27 cevaplandı (BT-021): Deneme sürümlerinde ağ yolu bir kez sorulur; satır çoğaltma ve sürükle-bırak tanımlandı. Bekleyen tasarım: Dokümanlar ve Geçmiş sekmeleri (F2-P15'ten önce, Mimar hatırlatacak).
