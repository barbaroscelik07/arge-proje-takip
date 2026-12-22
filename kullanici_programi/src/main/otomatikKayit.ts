import { ustuneBirlestir } from '@arge/veri'
import type { DegisiklikIstegi, DegisiklikSonucu, KaydetIstegi, KaydetSonucu } from '../kopru'
import { istekHatasi, saklandi, type KayitKancalari } from './veriIsleyicileri'

// F2-24: Otomatik kayıt (TASARIM.md "Kayıt kuralları" 1). Kaydet düğmesi yoktur. Arayüz her değişiklikte bölümün yeni
// verisini, değişiklikten önce gösterdiği veriyi (onceki; MIM-50) ve dayandığı kaydın adını gönderir (degisiklik).
// Kayıt son değişiklikten OTOMATIK_KAYIT_GECIKMESI_MS sonra arkada yapılır; bu süre içinde gelen her değişiklik süreyi
// yeniden başlatır ve hepsi tek kayıt olarak yazılır. Kayıt merkezi yazma işlevinden geçer (veriIsleyicileri.ts →
// kaydet → merkeziYaz; MIM-54): veri+geçmiş tek birim, birebir aynısı ve kapanış kilidi orada uygulanır.
// - Değişiklik "önceki → yeni" farkıdır. Bekleyen (henüz kaydı başlamamış) bir değişiklik varken gelen değişikliğin
//   farkı onun üstüne uygulanır; birleşik değişikliğin öncesi ilk değişikliğin öncesidir. Kaydetmede fark, programın o
//   bölüme yazdığı son kaydın üstüne uygulanır: eski veri önceki değişikliği geri almaz, kullanıcının eski değere
//   dönmesi ya da yeni eklediği satırı silmesi de kaybolmaz (DEN-110, DEN-112).
// - Değişiklik, bir yere (ağa, bekleyen\ klasörüne ya da belleğe) saklanana kadar programda tutulur. Saklanamadıysa
//   (ör. dayanak bilinemedi, bakım açık, beklenmeyen hata) YENIDEN_DENEME_MS sonra yeniden denenir; kaybolmaz.
// - Aynı bölümün kayıtları sırayla yapılır.
// - Program kapanırken (kapat) süren kayıt beklenmez (ağ yavaş yanıt verebilir; DEN-110). Merkezi yazma işlevine girmiş
//   süren kaydı kapanış zaten bekletmiştir (kapanistaSurenleriBeklet: birebir aynısı, geçmişiyle tek birim). Burada
//   sırayla, her biri bir öncekinin üstüne ayrı kayıt olarak bekletilir: merkezi işleve henüz girmemiş süren kayıt,
//   sonra bekleyen değişiklik (MIM-51). Ara değişiklikler tek farkta birleştirilmez.
// - Kapanış başlayınca yeni değişiklik alınmaz (ekran düzenlemeye kapanır, "Kaydediliyor…"; MIM-53).
export const OTOMATIK_KAYIT_GECIKMESI_MS = 2000
export const YENIDEN_DENEME_MS = 15_000

export interface OtomatikKayitAyari {
  kaydet: (istek: KaydetIstegi, kancalar?: KayitKancalari) => Promise<KaydetSonucu>
  beklet: (istek: KaydetIstegi) => Promise<KaydetSonucu> // kapanışta: ağa yazmayı denemeden bekletir
  gecikme?: number // testte değiştirilebilir
  yenidenDeneme?: number // testte değiştirilebilir
}

const anahtar = (i: KaydetIstegi): string => `${i.kimlik}|${i.bolum}`

// İki değişikliği birleştirir: ikincinin farkı birincinin üstüne uygulanır; öncesi birincinin öncesidir.
function birlestir(ilk: DegisiklikIstegi, sonra: DegisiklikIstegi): DegisiklikIstegi {
  return { kimlik: ilk.kimlik, bolum: ilk.bolum, dayanak: ilk.dayanak, onceki: ilk.onceki, veri: ustuneBirlestir(sonra.onceki, ilk.veri, sonra.veri) }
}

// Kaydı süren değişiklik; merkezde = kaydı merkezi yazma işlevine girdi (kapanış onu orada bekletir).
interface Suren {
  istek: DegisiklikIstegi
  merkezde: boolean
}

export class OtomatikKayit {
  private readonly bekleyen = new Map<string, DegisiklikIstegi>() // kaydı henüz başlamamış değişiklik
  private readonly suren = new Map<string, Suren>() // kaydı süren değişiklik
  private readonly zamanlayici = new Map<string, ReturnType<typeof setTimeout>>()
  private readonly calisan = new Map<string, Promise<void>>()
  private kapaniyor = false

  constructor(private readonly ayar: OtomatikKayitAyari) {}

  degisiklik(istek: DegisiklikIstegi): DegisiklikSonucu {
    const hata = istekHatasi(istek) ?? (typeof istek === 'object' && istek !== null && 'onceki' in istek ? null : 'ONCEKI_YOK')
    if (hata !== null) return { durum: 'geçersiz istek', hata }
    if (this.kapaniyor) return { durum: 'geçersiz istek', hata: 'KAPANIS' } // kapanış başladı: yeni değişiklik alınmaz (MIM-53)
    const k = anahtar(istek)
    const yeni: DegisiklikIstegi = { kimlik: istek.kimlik, bolum: istek.bolum, dayanak: istek.dayanak, onceki: istek.onceki, veri: istek.veri }
    const onceki = this.bekleyen.get(k)
    this.bekleyen.set(k, onceki === undefined ? yeni : birlestir(onceki, yeni))
    this.zamanla(k, this.ayar.gecikme ?? OTOMATIK_KAYIT_GECIKMESI_MS)
    return { durum: 'alındı' }
  }

  // Henüz saklanmamış değişiklik var mı.
  bekleyenDegisiklikVar(): boolean {
    return this.bekleyen.size > 0 || this.suren.size > 0
  }

  // Program kapanırken (merkezi işlevdeki süren yazmalar bekletildikten sonra çağrılır): zamanlayıcılar durur; merkezi
  // işleve girmemiş süren kayıt ve bekleyen değişiklik sırayla bekleyen\ klasörüne yazılır. Saklanamayan değişikliklerin
  // sayısını döndürür.
  async kapat(): Promise<number> {
    this.kapaniyor = true
    for (const z of this.zamanlayici.values()) clearTimeout(z)
    this.zamanlayici.clear()
    const anahtarlar = new Set([...this.bekleyen.keys(), ...this.suren.keys()])
    await Promise.all([...anahtarlar].map((k) => this.kapanistaBeklet(k)))
    return this.bekleyen.size
  }

  // Merkezi işleve girmemiş süren kayıt, sonra bekleyen değişiklik; her biri ayrı kayıt (geçmişiyle tek birim), bir
  // öncekinin üstüne.
  private async kapanistaBeklet(k: string): Promise<void> {
    const suren = this.suren.get(k)
    const bekleyen = this.bekleyen.get(k)
    const sira: DegisiklikIstegi[] = []
    if (suren !== undefined && !suren.merkezde) sira.push(suren.istek)
    if (bekleyen !== undefined) sira.push(bekleyen)
    for (const istek of sira) {
      let s: KaydetSonucu | null = null
      try {
        s = await this.ayar.beklet(istek)
      } catch {
        // beklenmeyen hata: değişiklik saklanamadı
      }
      if (s === null || !saklandi(s)) {
        if (istek !== bekleyen) this.bekleyen.set(k, bekleyen === undefined ? istek : birlestir(istek, bekleyen)) // birlikte saklanamadı sayılır
        return
      }
      if (this.bekleyen.get(k) === istek) this.bekleyen.delete(k)
    }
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
    const bu = (this.calisan.get(k) ?? Promise.resolve()).then(() => this.kaydetBir(k))
    this.calisan.set(k, bu)
    void bu.then(() => {
      if (this.calisan.get(k) === bu) this.calisan.delete(k)
    })
    return bu
  }

  private async kaydetBir(k: string): Promise<void> {
    const istek = this.bekleyen.get(k)
    if (istek === undefined || this.kapaniyor) return
    this.bekleyen.delete(k)
    const suren: Suren = { istek, merkezde: false }
    this.suren.set(k, suren)
    let s: KaydetSonucu | null = null
    try {
      s = await this.ayar.kaydet(istek, { hazirlandi: () => (suren.merkezde = true) })
    } catch {
      // beklenmeyen hata: değişiklik bekler, yeniden denenir
    }
    this.suren.delete(k)
    if ((s !== null && saklandi(s)) || this.kapaniyor) return // saklandı ya da kapanışta bekletildi
    // Saklanamadı: değişiklik yeniden bekler; bu arada gelen değişiklik onun üstüne uygulanır.
    const sonra = this.bekleyen.get(k)
    this.bekleyen.set(k, sonra === undefined ? istek : birlestir(istek, sonra))
    if (!this.zamanlayici.has(k)) this.zamanla(k, this.ayar.yenidenDeneme ?? YENIDEN_DENEME_MS)
  }
}
