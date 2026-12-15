# Devir notu

**Son güncelleme:** 15.12.2026 · Denetleme ajanı

Faz 0'ın devir notları ve kapanmış açık noktaları `docs/arsiv/faz0_devir.md` dosyasında.

## Durum

- Tasarımın ana kararları tamamlandı (`docs/TASARIM.md`, `docs/KARARLAR.md`). Arayüz tasarımları: https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB (seçilen A4).
- Faz 0 tamamlandı (15.12.2026). Sonuçlar ve hedef kontrolü `docs/arsiv/` klasöründe. Ortak klasör WebDAV. Veri dosyaları `.dat`. Kayıt kilitsiz ve revizyon numaralı dosyalarla yapılıyor; dayanak zinciri ve alan düzeyinde birleştirme var (TASARIM.md "Kilitsiz kayıt yöntemi"). Durum kontrolü Electron'un ağ işleviyle yapılıyor. Dağıtım klasör sürümüyle, güncelleme yarı otomatik.
- Faz 1 adımları (F1-01 – F1-26) yol haritasına yazıldı ve BT-012 kararlarına göre güncellendi. Barbaros KODLA dedi (15.12.2026 10:58).
- Ajanlar: Mimar, Kullanıcı programı, Yönetici programı, Arayüz, Raporlama, Denetleme (`ajanlar/`). Koordinatör rolü 14.12.2026'da kaldırıldı.
- Birleşen dallar silinmez (ajanların dal silme yetkisi yok).

## Sıradaki adım

- F1-05 birleşti (PR #41, 15.12.2026). `ortak/veri/src/bolumOkuma.ts`: `bolumuOku(klasor, bolum)` bölümün kayıt dosyalarını listeler (yalnızca `kayitAdiCoz` ile bu bölüme ait adlar), okur, ağacı kurar ve en yüksek n'li geçerli kaydı esas alır. Okunamayan ya da biçimi geçersiz dosya bozuk sayılıp atlanır; en üstteki bozuksa bir önceki geçerli kayıt esas olur (D2). Aynı en yüksek n'de birden çok kayıt varsa esas ada göre ilk olandır (her okumada aynı sonuç; bu durum çakışmadır). Sonuç: `{ bolum, esas, kayitlar, cocuklar, kokler, eksikDayanaklar, bozuklar }`. `atalar(sonuc, ad)` bir kaydın dayanak zinciriyle ulaşılan bütün atalarını n'e göre büyükten küçüğe verir (birleştirme kaydında iki dal da dahil; klasörde olmayan dayanakta durur). Klasör yoksa hata olduğu gibi verilir. Yalnızca okuma; yeni kütüphane yok.
  - Devir notu: F1-06 için esas kayıt `sonuc.esas`. Esasa bağlı olanlar: esasın kendisi ve `atalar(sonuc, esas.ad)`; bunların dışında kalan her geçerli kayıt D4'e göre çakışma adayıdır. Eksik dayanaklar (`eksikDayanaklar`) zinciri kesebilir; temizlik adımı birleştirilmemiş dalın dayanağını silmemeli.
  - Doğrulanmayanlar: WebDAV'da klasör listesi ve okuma süresi (bölümde çok kayıt dosyası olunca); yeni dosyanın listede ne kadar sürede göründüğü (Faz 2 sürümüyle gözlenecek).
- F1-06 (KP), DEN-44 ile Kullanıcı programı ajanına verildi.

## Açık noktalar

- Proje kartının Bilgiler ve Etkin Madde sekmeleri ile Kontrol Paneli ekranları henüz tasarlanmadı. Bu tasarımlar Faz 2'den önce tamamlanacak.
- Ortak ağ klasörü: Şirketin ortak klasörüne yalnızca WebDAV yoluyla erişiliyor (`\\passiflora\DavWWWRoot\firma\…`); IT, WebDAV olmayan bir yol vermiyor (Barbaros, 14.12.2026). Programın kullanacağı asıl klasör henüz belirlenmedi.
- Şirketin örnek Excel dosyalarının (Timeline, durum, MILESTONE) repoya test verisi olarak konup konmayacağı Barbaros'un onayını bekliyor. Faz 3 ve Faz 4 bu onaya bağlı.
- WebDAV'da yeni bir dosyanın klasör listesinde ne kadar sürede göründüğü doğrulanmadı. Faz 2 sürümüyle normal kullanımda gözlenecek; Barbaros'tan ayrı test istenmez.
- (Baş tasarımcı, 15.12.2026) MIM-15'in 5 sorusu cevaplandı (BT-012). Ayrıntı: `TASARIM.md` → "Faz 1 öncesi kararlar (15.12.2026, MIM-15)" ve "32 varsayılan görev (şablon v1)".
