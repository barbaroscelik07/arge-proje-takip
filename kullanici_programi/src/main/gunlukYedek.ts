import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { bakimDurumu, eskiYedekleriSil, gununYedegiVar, klasorDogrula, yedekAl, yedekleriListele, yedekUyarisi, yerelGun, type YedekSonucu, type YedekUyarisi } from '@arge/veri'
import { kapanisBasladi, yazmaIsi, yerelKopyaKlasoru, type VeriOrtami } from './veriIsleyicileri'

// F5-30, F5-31: Günlük yedeğin zamanı ve uyarısı (TASARIM.md "Günlük yedek" 1, 4, 5); yedeğin kendisi @arge/veri →
// gunlukYedek.ts'tedir. Program ortak klasöre bağlanınca ve sonra saatte bir bakılır: o günün tamamlanmış yedeği yoksa kısa
// rastgele bir süre beklenir, listeye yeniden bakılır, hâlâ yoksa alınır; tamamlanınca eskiler silinir. Program salt okunurken
// (bakım açık, ortak klasörün kimliği yok ya da okunamıyor) denenmez. Kullanıcı ve kapanış beklemez (yazmaIsi, arkada); kapanış
// başlayınca yarıda bırakılır. Uyarı, yedek alınamadıktan sonra hesaplanır: açılışta yedek alınırken görünüp kaybolmaz.
export const YEDEK_BAKMA_ARALIGI_MS = 60 * 60_000

export interface GunlukYedekAyarlari {
  uyari: (u: YedekUyarisi | null) => void
  bekleme?: () => number // rastgele bekleme, ms (testte değiştirilebilir)
  bitti?: (s: YedekSonucu) => void // testte kullanılır
}

export class GunlukYedek {
  private zamanlayici: ReturnType<typeof setInterval> | null = null
  private suren: Promise<void> | null = null
  private durdu = false

  constructor(
    private readonly o: VeriOrtami,
    private readonly ayar: GunlukYedekAyarlari
  ) {}

  baslat(): void {
    if (this.zamanlayici !== null || this.durdu) return
    this.zamanlayici = setInterval(() => void this.bak(), YEDEK_BAKMA_ARALIGI_MS)
    void this.bak()
  }

  durdur(): void {
    this.durdu = true
    if (this.zamanlayici !== null) clearInterval(this.zamanlayici)
  }

  private readonly devam = (): boolean => !this.durdu && !kapanisBasladi(this.o)

  // Aynı anda tek bakma çalışır.
  bak(): Promise<void> {
    this.suren ??= (yazmaIsi(this.o, () => this.bakVeAl(), true) ?? Promise.resolve()).finally(() => (this.suren = null))
    return this.suren
  }

  private async bakVeAl(): Promise<void> {
    const kok = this.o.agYolu
    const simdi = (): Date => this.o.simdi?.() ?? new Date()
    const bugunku = async (): Promise<boolean> => gununYedegiVar(await yedekleriListele(kok), yerelGun(simdi()))
    try {
      await klasorDogrula(kok)
      let var_ = await bugunku()
      if (!var_ && (await bakimDurumu(kok)).durum === 'kapalı') {
        await new Promise((r) => setTimeout(r, this.ayar.bekleme?.() ?? 5_000 + Math.random() * 55_000))
        if (!this.devam()) return
        var_ = await bugunku()
        if (!var_) {
          const s = await yedekAl(kok, { simdi: simdi(), devam: this.devam, yereldenOku: (klasor, ad) => readFile(join(yerelKopyaKlasoru(this.o), ...klasor, ad)).catch(() => null) })
          this.ayar.bitti?.(s)
          var_ = s.durum === 'tamamlandı'
          if (var_) await eskiYedekleriSil(kok, yerelGun(simdi()), { devam: this.devam }).catch(() => undefined)
        }
      }
      if (!this.devam()) return
      this.ayar.uyari(var_ ? null : await yedekUyarisi(kok, yerelGun(simdi())))
    } catch {
      if (this.devam()) this.ayar.uyari(null) // yedek listesi okunamadı
    }
  }
}
