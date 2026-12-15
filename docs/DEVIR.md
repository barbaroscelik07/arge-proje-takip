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

- F1-04 birleşti (PR #40, 15.12.2026). `ortak/veri/src/kayitYazma.ts`: `kayitYaz(klasor, kayit)` kaydı yeni adla yazar ve adı döndürür. Dosya "yalnızca yoksa oluştur" kipiyle (`wx`) açılır; aynı ad varsa yeni rastgele ekle yeniden denenir (en fazla 10 deneme, `KAYIT_YAZMA_DENEME_SAYISI`), hepsi doluysa hata verir ve hiçbir şey yazmaz. Biçim geçersizse yazmadan hata verir. Ad değiştirme ve kilit yok. Klasörü çağıran verir ve var olmalıdır.
  - Devir notu: F1-05 için bölümün dosyaları `kayitAdiCoz` ile süzülebilir; okunamayan dosyalar ve `kayitIceriginiCoz` sonucu `null` olanlar bozuk sayılıp atlanmalı; aynı n'de birden çok dosya olabilir (iki yazar).
  - Doğrulanmayanlar: `wx` kipinin WebDAV'da da var olan dosyayı reddettiği; WebDAV'da yarıda kesilen yazmada yarım dosya kalması (okumada bozuk sayılıp atlanır); iki bilgisayardan gerçek eşzamanlı yazma ve yazma süresi.
- F1-05 (KP), DEN-43 ile Kullanıcı programı ajanına verildi.

## Açık noktalar

- Proje kartının Bilgiler ve Etkin Madde sekmeleri ile Kontrol Paneli ekranları henüz tasarlanmadı. Bu tasarımlar Faz 2'den önce tamamlanacak.
- Ortak ağ klasörü: Şirketin ortak klasörüne yalnızca WebDAV yoluyla erişiliyor (`\\passiflora\DavWWWRoot\firma\…`); IT, WebDAV olmayan bir yol vermiyor (Barbaros, 14.12.2026). Programın kullanacağı asıl klasör henüz belirlenmedi.
- Şirketin örnek Excel dosyalarının (Timeline, durum, MILESTONE) repoya test verisi olarak konup konmayacağı Barbaros'un onayını bekliyor. Faz 3 ve Faz 4 bu onaya bağlı.
- WebDAV'da yeni bir dosyanın klasör listesinde ne kadar sürede göründüğü doğrulanmadı. Faz 2 sürümüyle normal kullanımda gözlenecek; Barbaros'tan ayrı test istenmez.
- (Baş tasarımcı, 15.12.2026) MIM-15'in 5 sorusu cevaplandı (BT-012). Ayrıntı: `TASARIM.md` → "Faz 1 öncesi kararlar (15.12.2026, MIM-15)" ve "32 varsayılan görev (şablon v1)".
