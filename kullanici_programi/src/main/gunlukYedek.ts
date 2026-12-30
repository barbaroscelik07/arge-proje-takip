import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { bakimDurumu, eskiYedekleriSil, gununYedegiVar, klasorDogrula, otomatikTemizlik, yedekAl, yedekleriListele, yedekUyarisi, yerelGun, type OtomatikTemizlikSonucu, type YedekSonucu, type YedekUyarisi } from '@arge/veri'
import { kapanisBasladi, yazmaIsi, yerelKopyaKlasoru, type VeriOrtami } from './veriIsleyicileri'

// F5-30, F5-31: Günlük yedeğin zamanı ve uyarısı (TASARIM.md "Günlük yedek" 1, 4, 5); yedeğin kendisi @arge/veri →
// gunlukYedek.ts'tedir. Program ortak klasöre bağlanınca ve sonra saatte bir bakılır: o günün tamamlanmış yedeği yoksa kısa
// rastgele bir süre beklenir, listeye yeniden bakılır, hâlâ yoksa alınır; tamamlanınca eskiler silinir. Program salt okunurken
// (bakım açık, ortak klasörün kimliği yok ya da okunamıyor) denenmez. Kullanıcı ve kapanış beklemez (yazmaIsi, arkada); kapanış
// başlayınca yarıda bırakılır. F5-34: Yedek tamamlanınca eski kayıtlar silinir (@arge/veri → otomatikTemizlik.ts); kullanıcıya bir şey
// gösterilmez. Yarıda kalırsa ertesi günün yedeğini alan program sürdürür.
// Uyarı, yedek alınamadıktan sonra hesaplanır: açılışta yedek alınırken görünüp kaybolmaz.
export const YEDEK_BAKMA_ARALIGI_MS = 60 * 60_000

export interface GunlukYedekAyarlari {
  uyari: (u: YedekUyarisi | null) => void
  bekleme?: () => number // rastgele bekleme, ms (testte değiştirilebilir)
  bitti?: (s: YedekSonucu) => void // testte kullanılır
  temizlendi?: (s: OtomatikTemizlikSonucu) => void // testte kullanılır
  ikinci?: (alindi: boolean) => void // F5-37: ortak klasördeki yedek ve temizlik bitti; alindi: yedeği bu program şimdi aldı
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

  private readonly yereldenOku = (klasor: readonly string[], ad: string): Promise<Buffer | null> => readFile(join(yerelKopyaKlasoru(this.o), ...klasor, ad)).catch(() => null)

  // Aynı anda tek bakma çalışır.
  bak(): Promise<void> {
    this.suren ??= (yazmaIsi(this.o, () => this.bakVeAl(), true) ?? Promise.resolve()).finally(() => (this.suren = null))
    return this.suren
  }

  private async bakVeAl(): Promise<void> {
    const kok = this.o.agYolu
    const simdi = (): Date => this.o.simdi?.() ?? new Date()
    let alinan: YedekSonucu | null = null
    const bugunku = async (): Promise<boolean> => gununYedegiVar(await yedekleriListele(kok), yerelGun(simdi()))
    try {
      await klasorDogrula(kok)
      let var_ = await bugunku()
      if (!var_ && (await bakimDurumu(kok)).durum === 'kapalı') {
        await new Promise((r) => setTimeout(r, this.ayar.bekleme?.() ?? 5_000 + Math.random() * 55_000))
        if (!this.devam()) return
        var_ = await bugunku()
        if (!var_) {
          alinan = await yedekAl(kok, { simdi: simdi(), devam: this.devam, yereldenOku: this.yereldenOku })
          this.ayar.bitti?.(alinan)
          var_ = alinan.durum === 'tamamlandı'
          if (var_) await eskiYedekleriSil(kok, yerelGun(simdi()), { devam: this.devam }).catch(() => undefined)
        }
      }
      if (!this.devam()) return
      this.ayar.uyari(var_ ? null : await yedekUyarisi(kok, yerelGun(simdi())))
    } catch {
      if (this.devam()) this.ayar.uyari(null) // yedek listesi okunamadı
    }
    if (alinan !== null && this.devam()) this.ayar.temizlendi?.(await otomatikTemizlik(kok, alinan, { simdi: simdi(), devam: this.devam, yereldenOku: this.yereldenOku }))
    if (this.devam()) this.ayar.ikinci?.(alinan?.durum === 'tamamlandı')
  }
}
