# Devir notu

**Son güncelleme:** 13.12.2026 · Koordinatör

## Durum

- Tasarımın ana kararları tamamlandı. Ayrıntılar `docs/TASARIM.md` ve `docs/KARARLAR.md` dosyalarında.
- Arayüz tasarımları Claude Design sayfasında duruyor: https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB. Seçilen tasarım A4. Proje kartının Görevler ve Milestone ekranları çizildi.
- Repo kuruldu. Logo `ortak/arayuz/logo/` klasöründe, diyagramlar ve arayüz örneği `docs/gorseller/` klasöründe.
- `arge-durum` reposunda `durum.txt` dosyası var ve içinde `OK` yazıyor.
- Mimar oturumu tamamlandı:
  - `ajanlar/` klasöründe altı talimat dosyası var: Koordinatör, Kullanıcı programı, Yönetici programı, Arayüz, Raporlama, Denetleme.
  - Denetim listesi `docs/DENETIM.md` dosyasında.
  - Faz 0, 30 adıma bölündü (`docs/YOL_HARITASI.md`): 23 kodlama ve sürüm adımı, 6 şirket denemesi (Barbaros), 1 kapanış adımı.
  - Birleşmiş olan `kurulum/dokumanlar` dalı silinemedi: Mimar oturumunun GitHub bağlantısı dal silmeye izin vermedi (git push reddedildi, GitHub API yazma yetkisi yok). Dalın içeriğinin tamamı `main` dalında var; dal kalsa da veri kaybı ya da çakışma yok.
- Henüz hiç kod birleştirilmedi.

## Sıradaki adım

1. Barbaros "KODLA" dedi (13.12.2026 23:27). Koordinatör F0-01'i KOR-1 mesajıyla Kullanıcı programı ajanına verdi (dal: `adim/f0-01-iskelet`). F0-01 `[~]`.
2. Barbaros KOR-1'i yeni bir Kullanıcı programı ajanı oturumuna yapıştırır.
3. KP PR'ı açınca Koordinatör, Denetleme ajanına PR'ı verir.

## Açık noktalar

- (Mimar, Koordinatör) `kurulum/dokumanlar` dalı silinmeyi bekliyor. Koordinatör 13.12.2026'da denedi, silemedi: `git push --delete` HTTP 403, GitHub API "yazma izni yok" (403). Dal `main`'in 0 commit önünde; içeriğinin tamamı `main`'de. Dal kalabilir ya da Barbaros GitHub'da tek tıkla silebilir (Barbaros'un kararı).

- Proje kartının Bilgiler ve Etkin Madde sekmeleri ile Kontrol Paneli ekranları henüz tasarlanmadı. Bu tasarımlar Faz 2'den önce tamamlanacak.
- Barbaros'un arayüz örneğindeki ek menü ekranları (Görevler, Raporlar, Kaynaklar, Patent, DMF/CEP, Analiz ve Stabilite) konusunda henüz karar verilmedi.
- Ortak ağ klasörünün yolu belli değil. Bu yolu Faz 0 test programı açılışta soracak.
- Şirketin örnek Excel dosyalarının (Timeline, durum, MILESTONE) repoya test verisi olarak konup konmayacağı Barbaros'un onayını bekliyor. Faz 0 bu onaya bağlı değil (MILESTONE dosyası çalışırken seçtiriliyor); Faz 3 ve Faz 4 bağlı.
- (Mimar) Faz 0 test programında A4 teması ve "Design by Barbaros ÇELİK" imzası gerekiyor mu? Tasarım bu kuralları iki asıl program için yazıyor; Mimar test programına bunları koymadı. Baş tasarımcı karar verecek.
- (Mimar) Klasör mü portable EXE mi kararı Faz 0 sonuçlarından sonra Baş tasarımcı tarafından verilecek (F0-30).
