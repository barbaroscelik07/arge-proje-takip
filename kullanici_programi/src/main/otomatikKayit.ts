import type { DegisiklikSonucu, KaydetIstegi, KaydetSonucu } from '../kopru'
import { istekHatasi, saklandi } from './veriIsleyicileri'

// F2-24: Otomatik kayıt (TASARIM.md "Kayıt kuralları" 1). Kaydet düğmesi yoktur. Arayüz her değişiklikte bölümün yeni
// verisini ve dayandığı kaydın adını gönderir (degisiklik). Kayıt son değişiklikten OTOMATIK_KAYIT_GECIKMESI_MS sonra
// arkada yapılır; bu süre içinde gelen her değişiklik süreyi yeniden başlatır ve son veri tek kayıt olarak yazılır.
// - Değişiklik, bir yere (ağa, bekleyen\ klasörüne ya da belleğe) saklanana kadar burada, bellekte tutulur. Kayıt
//   saklanamadıysa (ör. dayanak bilinemedi, bakım açık, beklenmeyen hata) YENIDEN_DENEME_MS sonra yeniden denenir;
//   değişiklik kaybolmaz.
// - Aynı bölümün kayıtları sırayla yapılır. Bu programın yazdığı bir kayda dayanan arayüz isteği (arayüz projeyi
//   yeniden okumadıysa) programın bu bölüme yazdığı son kayda dayandırılır; böylece art arda kayıtlar zincir olur.
// - Program kapanırken (kapat) bekleyen değişiklikler ağa yazılmayı denemeden bekleyen\ klasörüne yazılır.
export const OTOMATIK_KAYIT_GECIKMESI_MS = 2000
export const YENIDEN_DENEME_MS = 15_000

export interface OtomatikKayitAyari {
  kaydet: (istek: KaydetIstegi) => Promise<KaydetSonucu>
  beklet: (istek: KaydetIstegi) => Promise<KaydetSonucu> // kapanışta: ağa yazmayı denemeden bekletir
  gecikme?: number // testte değiştirilebilir
  yenidenDeneme?: number // testte değiştirilebilir
}

const YENI_BOLUM = '\u0000' // dayanağı olmayan (yeni) bölüm
const anahtar = (i: KaydetIstegi): string => `${i.kimlik}|${i.bolum}`

export class OtomatikKayit {
  private readonly bekleyen = new Map<string, KaydetIstegi>() // henüz saklanmamış son değişiklik
  private readonly zamanlayici = new Map<string, ReturnType<typeof setTimeout>>()
  private readonly calisan = new Map<string, Promise<void>>()
  private readonly son = new Map<string, { eskiler: Set<string>; ad: string }>() // bu programın yazdığı son kayıt ve onun eskittiği adlar
  private kapaniyor = false

  constructor(private readonly ayar: OtomatikKayitAyari) {}

  degisiklik(istek: KaydetIstegi): DegisiklikSonucu {
    const hata = istekHatasi(istek)
    if (hata !== null) return { durum: 'geçersiz istek', hata }
    const k = anahtar(istek)
    this.bekleyen.set(k, { kimlik: istek.kimlik, bolum: istek.bolum, dayanak: istek.dayanak, veri: istek.veri })
    if (this.kapaniyor) void this.calistir(k, true)
    else this.zamanla(k, this.ayar.gecikme ?? OTOMATIK_KAYIT_GECIKMESI_MS)
    return { durum: 'alındı' }
  }

  // Henüz saklanmamış değişiklik var mı.
  bekleyenDegisiklikVar(): boolean {
    return this.bekleyen.size > 0
  }

  // Program kapanırken: zamanlayıcılar durur, süren kayıtlar beklenir, bekleyen değişiklikler bekleyen\ klasörüne
  // yazılır. Saklanamayan değişikliklerin sayısını döndürür.
  async kapat(): Promise<number> {
    this.kapaniyor = true
    for (const z of this.zamanlayici.values()) clearTimeout(z)
    this.zamanlayici.clear()
    await Promise.all([...this.bekleyen.keys()].map((k) => this.calistir(k, true)))
    await Promise.all([...this.calisan.values()])
    return this.bekleyen.size
  }

  private zamanla(k: string, ms: number): void {
    clearTimeout(this.zamanlayici.get(k))
    this.zamanlayici.set(
      k,
      setTimeout(() => {
        this.zamanlayici.delete(k)
        void this.calistir(k, false)
      }, ms)
    )
  }

  private calistir(k: string, beklet: boolean): Promise<void> {
    const bu = (this.calisan.get(k) ?? Promise.resolve()).then(() => this.kaydetBir(k, beklet))
    this.calisan.set(k, bu)
    void bu.then(() => {
      if (this.calisan.get(k) === bu) this.calisan.delete(k)
    })
    return bu
  }

  // Arayüzün dayanağı bu programın eskittiği bir adsa programın bu bölüme yazdığı son kayıt kullanılır.
  private dayanak(k: string, d: string | null): string | null {
    const s = this.son.get(k)
    return s !== undefined && s.eskiler.has(d ?? YENI_BOLUM) ? s.ad : d
  }

  private async kaydetBir(k: string, beklet: boolean): Promise<void> {
    const istek = this.bekleyen.get(k)
    if (istek === undefined) return
    const dayanak = this.dayanak(k, istek.dayanak)
    let s: KaydetSonucu | null = null
    try {
      s = await (beklet ? this.ayar.beklet : this.ayar.kaydet)({ ...istek, dayanak })
    } catch {
      // beklenmeyen hata: değişiklik bekler, yeniden denenir
    }
    if (s !== null && saklandi(s)) {
      const eskiler = new Set(this.son.get(k)?.eskiler ?? [])
      eskiler.add(dayanak ?? YENI_BOLUM).add(istek.dayanak ?? YENI_BOLUM)
      this.son.set(k, { eskiler, ad: s.ad })
      if (this.bekleyen.get(k) === istek) this.bekleyen.delete(k)
      return
    }
    // Saklanamadı: bu arada yeni değişiklik gelmediyse yeniden denenir (yeni değişikliğin kendi zamanlayıcısı vardır).
    if (!this.kapaniyor && this.bekleyen.get(k) === istek && !this.zamanlayici.has(k)) this.zamanla(k, this.ayar.yenidenDeneme ?? YENIDEN_DENEME_MS)
  }
}
