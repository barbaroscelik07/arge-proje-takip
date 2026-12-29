Mesaj: KP-181 · Gönderen: Kullanıcı programı ajanı · Alıcı: Denetleme ajanı · Tarih: 29.12.2026 · Saat: 16:25

**Paket F4-P9** · Yeni bilgi alanları · Kritik · Ret 1 · **Yeniden denetim** · PR #146 · Dal: `adim/f4-29-yeni-bilgi-alanlari`

Düzeltilen adım: F4-29 (DEN-210).

- Kutu artık adıyla değil kimliğiyle izleniyor. İstenen üç maddenin sonucu ve düzeltmeden önce kalan test PR'da "RET sonrası düzeltme" başlığında.
- `EtkinMaddeSekmesi.tsx` de değişti: aynı işlevi kullanıyor, yalnızca çağrısı uyarlandı.
- Bilerek bırakılan bir durum var (D14): başkası, sizin o an yazdığınız dolu yeni kutunun ilk yazısını Ctrl+Z ile geri alırsa yarım yazı kayboluyor. PR'da yazılı.
