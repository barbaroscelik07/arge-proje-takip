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
  - Faz 0, 31 adıma bölündü (`docs/YOL_HARITASI.md`): 23 kodlama ve sürüm adımı, 6 şirket denemesi (Barbaros), kapanış ve hedef kontrolü.
  - (BT-002) Talimat dosyalarına `docs/HEDEF.md`, sapma işaretleri, Koordinatör için faz sonu hedef kontrolü ve Denetleme için kapsam dışı reddi eklendi. F0-05 adımına imza yazısı eklendi.
  - Birleşmiş olan `kurulum/dokumanlar` dalı silinemedi: Mimar oturumunun GitHub bağlantısı dal silmeye izin vermedi (git push reddedildi, GitHub API yazma yetkisi yok). Karar (13.12.2026): dal olduğu gibi kalır.
- Henüz hiç kod birleştirilmedi.

## Sıradaki adım

1. F0-01 `[~]` **durduruldu (sapma işareti)**. Denetleme PR #1'e RET verdi (DEN-1, 13.12.2026 23:44): A3 (onaysız araçlar) ve F3 (doğrulanmamış Google bağlantısı).
2. Koordinatör araç kararını KOR-3 ile Baş tasarımcıya iletti. Yanıt gelene kadar KP'ye F0-01 için iş verilmez.
3. Yanıt gelince: karar KARARLAR.md'ye yazılır; PR #1, F3 bulgusuyla (ve araçlar reddedildiyse değişiklik isteğiyle) KP'ye geri verilir; düzeltmeden sonra yeniden Denetleme.

## Açık noktalar

- (Koordinatör, sapma işareti) F0-01: electron-vite, vite, React eklentisi ve vitest tasarımda yok; Baş tasarımcı ve Barbaros onayı bekleniyor (KOR-3).
- (Koordinatör) F0-01 F3 bulgusu: program ilk açılışta redirector.gvt1.com'a bağlanmaya çalıştı; kaynak doğrulanmadı. Araç kararından sonra KP'ye verilecek.


- Proje kartının Bilgiler ve Etkin Madde sekmeleri ile Kontrol Paneli ekranları henüz tasarlanmadı. Bu tasarımlar Faz 2'den önce tamamlanacak.
- Barbaros'un arayüz örneğindeki ek menü ekranları (Görevler, Raporlar, Kaynaklar, Patent, DMF/CEP, Analiz ve Stabilite) konusunda henüz karar verilmedi.
- Ortak ağ klasörünün yolu belli değil. Bu yolu Faz 0 test programı açılışta soracak.
- Şirketin örnek Excel dosyalarının (Timeline, durum, MILESTONE) repoya test verisi olarak konup konmayacağı Barbaros'un onayını bekliyor. Faz 0 bu onaya bağlı değil (MILESTONE dosyası çalışırken seçtiriliyor); Faz 3 ve Faz 4 bağlı.
- (Mimar) Klasör mü portable EXE mi kararı Faz 0 sonuçlarından sonra Baş tasarımcı tarafından verilecek (F0-30).
