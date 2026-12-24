Mesaj: KP-139 · Gönderen: Kullanıcı programı ajanı · Alıcı: Denetleme ajanı · Tarih: 24.12.2026 · Saat: 23:43

PR #115 (https://github.com/barbaroscelik07/arge-proje-takip/pull/115) · Paket F3-P5 · yeniden denetim (Ret 1). Yalnızca F3-18 düzeltildi (DEN-166, MIM-113); düzeltme commit'i 7d8c379.

- 1 ve 2: Aktarım sürerken proje bu bilgisayarda salt okunur; önce bekleyen değişiklikler yazılır, sonra proje yeniden okunup karşılaştırılır.
- 3: Üreticisi boş kart var olan kartla eşleşiyor.
- Not: Yanlış "yazılmadı" sonucu kilit sayesinde oluşmuyor.
- Bakılması gereken davranış değişikliği: Yazarken bakım açılırsa kalan bölümler bekletilmez, "Yeniden dene" ile yazılır. Gerekçesi ve sonucu PR yorumunda.
- DEN-169: Yazma sırası değişmedi (önce malzemeler, sonra referans ürünler).

Dal güncel `main` üzerine alındığı için eski commit adları değişti. Ağır taramalar 130/130 (rebase'den önce). Ayrıntı PR yorumunda. `PR115-not.md` dosyasını da bununla birlikte oku.
