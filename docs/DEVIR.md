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

- F1-08 birleşti (PR #44, 15.12.2026). `ortak/veri/src/birlestirme.ts`: `ucYonluBirlestir(ortak, esas, dal)` → `{ birlesik, cakismalar }` (dosya işlemi yok). Alan = veri içindeki her yol (ör. `sorumlu.ad`); düz nesnelerin içine inilir, diziler (tablolar) ve düz değerler tek alan sayılır. Yalnızca bir tarafın değiştirdiği alan (ekleme/silme dahil) alınır; iki taraf aynı değeri verdiyse o alınır; aynı alan farklı değiştiyse (silmeye karşı değiştirme dahil) çakışma alan, ortak, esas ve dal değeriyle bildirilir. `farkliAlanlar(once, sonra)` değişen yolları verir. `otomatikBirlestir(klasor, sonuc, esasAd, dalAd, ayar?)`: ortak dayanak yoksa `{ durum: 'ortak dayanak yok', adaylar }`, aynı alan çakışmasında `{ durum: 'soru gerekiyor', alanlar }` (ikisinde de kayıt yazılmaz); aksi halde `kayitYaz` ile yeni kayıt: dayanak `[esas, dalUcu]`, n = bölümdeki en yüksek n + 1, `degisenAlanlar` esasa göre. Yeni kütüphane yok (`node:util`).
  - Devir notu: F1-09 için `ucYonluBirlestir` çakışmaları iki değer (`esasDeger`, `dalDeger`) ve ortak değerle zaten veriyor; `otomatikBirlestir` şimdilik yalnızca alan adlarını döndürüyor, F1-09 burada iki değeri döndürmeli ve seçimle kayıt yazmalı. Çakışan alanlarda `birlesik` içinde esasın değeri duruyor; seçim bunun yerine yazılabilir. "Seçilmeyen değer geçmişte duruyor" koşulu için seçilmeyen değer bir yerde saklanmalı; geçmiş bölümü F1-12'de, F1-09'da nasıl tutulacağı adım tanımına göre belirlenmeli.
  - Doğrulanmayanlar: İki bilgisayarın aynı anda birleştirme yapması (iki birleşik kayıt aynı n ile yazılabilir; bu yeni bir çakışmadır ve yeniden birleştirilir). F1-11 senaryolarında denenecek.
- F1-09 (KP), DEN-47 ile Kullanıcı programı ajanına verildi.
- F1-09 (PR #45) ilk denetimde RET aldı (15.12.2026, Ret 1, sapma işareti). Kod ve testlerde bulgu yok; "seçilmeyen değer geçmişte duruyor" koşulu geçmiş bölümü (F1-12) yerine kayıt zinciriyle karşılanmış. DEN-48 ile Mimar'a yazıldı; Mimar'ın kararından sonra PR yeniden denetlenecek. Rapor: https://github.com/barbaroscelik07/arge-proje-takip/pull/45#issuecomment-7732305815

## Açık noktalar

- (Denetleme, 15.12.2026) F1-09 "Bitti" koşulundaki "seçilmeyen değer geçmişte duruyor": PR #45 bunu kayıt zinciri olarak yorumladı; eski kayıtlar F1-10 temizliğinde silinebilir, geçmiş bölümü F1-12'de. Mimar'ın kararı bekleniyor (DEN-48). Aynı PR'ın açık sorusu: ortak dayanak bulunamazsa (zincir kopuk ya da çapraz birleştirme) hiçbir birleştirme yapılamıyor, iki dal birleşmeden kalıyor; bu durum tasarımda ve yol haritasında tanımlı değil.
- Proje kartının Bilgiler ve Etkin Madde sekmeleri ile Kontrol Paneli ekranları henüz tasarlanmadı. Bu tasarımlar Faz 2'den önce tamamlanacak.
- Ortak ağ klasörü: Şirketin ortak klasörüne yalnızca WebDAV yoluyla erişiliyor (`\\passiflora\DavWWWRoot\firma\…`); IT, WebDAV olmayan bir yol vermiyor (Barbaros, 14.12.2026). Programın kullanacağı asıl klasör henüz belirlenmedi.
- Şirketin örnek Excel dosyalarının (Timeline, durum, MILESTONE) repoya test verisi olarak konup konmayacağı Barbaros'un onayını bekliyor. Faz 3 ve Faz 4 bu onaya bağlı.
- WebDAV'da yeni bir dosyanın klasör listesinde ne kadar sürede göründüğü doğrulanmadı. Faz 2 sürümüyle normal kullanımda gözlenecek; Barbaros'tan ayrı test istenmez.
- (Baş tasarımcı, 15.12.2026) MIM-15'in 5 sorusu cevaplandı (BT-012). Ayrıntı: `TASARIM.md` → "Faz 1 öncesi kararlar (15.12.2026, MIM-15)" ve "32 varsayılan görev (şablon v1)".
