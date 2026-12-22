import type { DegisiklikSonucu, KaydetIstegi, KaydetSonucu } from '../kopru'
import { istekHatasi, saklandi } from './veriIsleyicileri'

// F2-24: Otomatik kayıt (TASARIM.md "Kayıt kuralları" 1). Kaydet düğmesi yoktur. Arayüz her değişiklikte bölümün yeni
// verisini ve dayandığı kaydın adını gönderir (degisiklik). Kayıt son değişiklikten OTOMATIK_KAYIT_GECIKMESI_MS sonra
// arkada yapılır; bu süre içinde gelen her değişiklik süreyi yeniden başlatır ve son veri tek kayıt olarak yazılır.
// - Değişiklik, bir yere (ağa, bekleyen\ klasörüne ya da belleğe) saklanana kadar burada, bellekte tutulur. Kayıt
//   saklanamadıysa (ör. dayanak bilinemedi, bakım açık, beklenmeyen hata) YENIDEN_DENEME_MS sonra yeniden denenir;
//   değişiklik kaybolmaz.
// - Aynı bölümün kayıtları sırayla yapılır. Arayüz projeyi yeniden okumadan eski bir kayda dayanırsa değişiklik,
//   kaydetmede programın o bölüme yazdığı son kaydın üstüne alan alan uygulanır (veriIsleyicileri.ts → kaydet;
//   DEN-110); böylece art arda kayıtlar zincir olur ve eski veri önceki değişikliği geri almaz.
// - Program kapanırken (kapat) bekleyen değişiklikler ağa yazılmayı denemeden ve ağdan bir şey okumadan bekleyen\
//   klasörüne yazılır. Süren bir ağ kaydı beklenmez (ağ yavaş yanıt verebilir; DEN-110). O kayıt da sonradan ağa
//   yazılırsa aynı değişiklik iki kayıt olabilir; içerikleri aynı olduğu için soru sormadan birleşir (F2-25).
export const OTOMATIK_KAYIT_GECIKMESI_MS = 2000
export const YENIDEN_DENEME_MS = 15_000

export interface OtomatikKayitAyari {
  kaydet: (istek: KaydetIstegi) => Promise<KaydetSonucu>
  beklet: (istek: KaydetIstegi) => Promise<KaydetSonucu> // kapanışta: ağa yazmayı denemeden bekletir
  gecikme?: number // testte değiştirilebilir
  yenidenDeneme?: number // testte değiştirilebilir
}

const anahtar = (i: KaydetIstegi): string => `${i.kimlik}|${i.bolum}`

export class OtomatikKayit {
  private readonly bekleyen = new Map<string, KaydetIstegi>() // henüz saklanmamış son değişiklik
  private readonly zamanlayici = new Map<string, ReturnType<typeof setTimeout>>()
  private readonly calisan = new Map<string, Promise<void>>()
  private kapaniyor = false

  constructor(private readonly ayar: OtomatikKayitAyari) {}

  degisiklik(istek: KaydetIstegi): DegisiklikSonucu {
    const hata = istekHatasi(istek)
    if (hata !== null) return { durum: 'geçersiz istek', hata }
    const k = anahtar(istek)
    this.bekleyen.set(k, { kimlik: istek.kimlik, bolum: istek.bolum, dayanak: istek.dayanak, veri: istek.veri })
    if (this.kapaniyor) void this.kaydetBir(k, true)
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
    await Promise.all([...this.bekleyen.keys()].map((k) => this.kaydetBir(k, true)))
    return this.bekleyen.size
  }

  private zamanla(k: string, ms: number): void {
    clearTimeout(this.zamanlayici.get(k))
    this.zamanlayici.set(
      k,
      setTimeout(() => {
        this.zamanlayici.delete(k)
        void this.calistir(k)
      }, ms)
    )
  }

  private calistir(k: string): Promise<void> {
    const bu = (this.calisan.get(k) ?? Promise.resolve()).then(() => this.kaydetBir(k, false))
    this.calisan.set(k, bu)
    void bu.then(() => {
      if (this.calisan.get(k) === bu) this.calisan.delete(k)
    })
    return bu
  }

  private async kaydetBir(k: string, beklet: boolean): Promise<void> {
    const istek = this.bekleyen.get(k)
    if (istek === undefined) return
    let s: KaydetSonucu | null = null
    try {
      s = await (beklet ? this.ayar.beklet : this.ayar.kaydet)(istek)
    } catch {
      // beklenmeyen hata: değişiklik bekler, yeniden denenir
    }
    if (s !== null && saklandi(s)) {
      if (this.bekleyen.get(k) === istek) this.bekleyen.delete(k)
      return
    }
    // Saklanamadı: bu arada yeni değişiklik gelmediyse yeniden denenir (yeni değişikliğin kendi zamanlayıcısı vardır).
    if (!this.kapaniyor && this.bekleyen.get(k) === istek && !this.zamanlayici.has(k)) this.zamanla(k, this.ayar.yenidenDeneme ?? YENIDEN_DENEME_MS)
  }
}
