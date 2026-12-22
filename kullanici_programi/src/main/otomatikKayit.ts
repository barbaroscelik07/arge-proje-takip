import { ustuneBirlestir } from '@arge/veri'
import type { DegisiklikIstegi, DegisiklikSonucu, KaydetIstegi, KaydetSonucu } from '../kopru'
import type { EkKayit, GecmisGirisi } from '@arge/veri'
import { istekHatasi, saklandi, type HazirKayit, type KayitKancalari } from './veriIsleyicileri'

// F2-24: Otomatik kayıt (TASARIM.md "Kayıt kuralları" 1). Kaydet düğmesi yoktur. Arayüz her değişiklikte bölümün yeni
// verisini, değişiklikten önce gösterdiği veriyi (onceki; MIM-50) ve dayandığı kaydın adını gönderir (degisiklik).
// Kayıt son değişiklikten OTOMATIK_KAYIT_GECIKMESI_MS sonra arkada yapılır; bu süre içinde gelen her değişiklik süreyi
// yeniden başlatır ve hepsi tek kayıt olarak yazılır.
// - Değişiklik "önceki → yeni" farkıdır. Bekleyen (henüz kaydı başlamamış) bir değişiklik varken gelen değişikliğin
//   farkı onun üstüne uygulanır; birleşik değişikliğin öncesi ilk değişikliğin öncesidir. Kaydetmede fark, programın o
//   bölüme yazdığı son kaydın üstüne uygulanır (veriIsleyicileri.ts → kaydet): eski veri önceki değişikliği geri almaz,
//   kullanıcının eski değere dönmesi ya da yeni eklediği satırı silmesi de kaybolmaz (DEN-110, DEN-112).
// - Değişiklik, bir yere (ağa, bekleyen\ klasörüne ya da belleğe) saklanana kadar programda tutulur. Saklanamadıysa
//   (ör. dayanak bilinemedi, bakım açık, beklenmeyen hata) YENIDEN_DENEME_MS sonra yeniden denenir; kaybolmaz.
// - Aynı bölümün kayıtları sırayla yapılır.
// - Program kapanırken (kapat) süren kayıt beklenmez (ağ yavaş yanıt verebilir; DEN-110). Değişiklikler ağdan bir şey
//   okunmadan, sırayla, her biri bir öncekinin üstüne ayrı kayıt olarak bekleyen\ klasörüne yazılır (MIM-51): süren
//   kayıt henüz bir yere saklanmadıysa önce o, sonra bekleyen değişiklik; süren kayıt zaten saklandıysa (geçmiş ve
//   özet işleri sürse de) yalnızca bekleyen değişiklik, onun üstüne. Süren kayıt yazılmakta idiyse (adı ve içeriği
//   hazırlanmış, sonucu henüz gelmemiş) bekleyen\ klasörüne onun birebir aynısı (ad, içerik, tarih) yazılır; ağa da
//   ulaştıysa gönderim onu ağda bulur, ikinci kez yazmaz ve ikinci dal oluşmaz (MIM-52).
// - Veri kaydı ile geçmiş kaydı tek birimdir (MIM-53): kapanışta birlikte bekletilir. Süren değişikliğin veri kaydı
//   saklanmış ama geçmişi henüz saklanmamışsa, geçmiş kaydı ağa yazılmakta idiyse birebir aynısı, değilse yeni bir
//   geçmiş kaydı bekletilir; süren kayıt geçmişini artık ağa yazmaz. Her değişiklik geçmişte tam bir kez durur.
// - Kapanış başlayınca yeni değişiklik alınmaz (ekran düzenlemeye kapanır, "Kaydediliyor…"; MIM-53). Ara değişiklikler tek farkta birleştirilmez
//   (A0 → A1 ile A1 → A0 "değişiklik yok" sayılmaz). Kapanış başladıktan sonra süren eski kayıt artık yazılmaz; yazma
//   aşamasını geçmiş ve sonradan saklanmışsa, kapanışta bekletilen son kaydın verisini taşıyan ve ikisine dayanan bir
//   kayıt daha bekletilir. Böylece en yeni değişiklik kalır, sıra korunur (MIM-50).
export const OTOMATIK_KAYIT_GECIKMESI_MS = 2000
export const YENIDEN_DENEME_MS = 15_000

export interface OtomatikKayitAyari {
  kaydet: (istek: KaydetIstegi, kancalar?: KayitKancalari) => Promise<KaydetSonucu>
  beklet: (istek: KaydetIstegi) => Promise<KaydetSonucu> // kapanışta: ağa yazmayı denemeden bekletir
  aynisiniBeklet?: (kimlik: string, h: HazirKayit) => Promise<KaydetSonucu> // kapanışta: yazılmakta olan kaydın birebir aynısı (geçmişiyle)
  gecmisiKapanistaBeklet?: (kimlik: string, girisler: GecmisGirisi[], hazir?: EkKayit) => Promise<void> // kapanışta: eksik kalan geçmiş
  // Kapanıştan sonra saklanan eski kaydın (eskiAd) üstüne kapanışta bekletilen kaydın (yeniAd) verisini bekletir.
  sirayiKoru?: (kimlik: string, bolum: string, eskiAd: string, yeniAd: string) => Promise<void>
  gecikme?: number // testte değiştirilebilir
  yenidenDeneme?: number // testte değiştirilebilir
}

const anahtar = (i: KaydetIstegi): string => `${i.kimlik}|${i.bolum}`

// Kaydı süren değişiklik: hazir = yazılmakta olan veri kaydı (adı, içeriği, geçmiş girişleri), ad = saklandıysa adı;
// gecmisHazir = ağa yazılmakta olan geçmiş kaydı, gecmisTamam = geçmiş bir yere saklandı (ya da yoktu).
interface Suren {
  istek: DegisiklikIstegi
  hazir?: HazirKayit
  ad?: string
  gecmisHazir?: EkKayit
  gecmisTamam?: boolean
}

// İki değişikliği birleştirir: ikincinin farkı birincinin üstüne uygulanır; öncesi birincinin öncesidir.
function birlestir(ilk: DegisiklikIstegi, sonra: DegisiklikIstegi): DegisiklikIstegi {
  return { kimlik: ilk.kimlik, bolum: ilk.bolum, dayanak: ilk.dayanak, onceki: ilk.onceki, veri: ustuneBirlestir(sonra.onceki, ilk.veri, sonra.veri) }
}

export class OtomatikKayit {
  private readonly bekleyen = new Map<string, DegisiklikIstegi>() // kaydı henüz başlamamış değişiklik
  private readonly suren = new Map<string, Suren>() // kaydı süren değişiklik
  private readonly zamanlayici = new Map<string, ReturnType<typeof setTimeout>>()
  private readonly calisan = new Map<string, Promise<void>>()
  private readonly kapanisKaydi = new Map<string, string>() // kapanışta bekletilen kaydın adı
  private readonly kapanisIsi = new Map<string, Promise<void>>() // kapanıştaki bekletme (sürüyorsa)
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

  // Program kapanırken: zamanlayıcılar durur; süren ve bekleyen değişiklikler birleştirilip bekleyen\ klasörüne
  // yazılır (süren kayıt beklenmez). Saklanamayan değişikliklerin sayısını döndürür.
  async kapat(): Promise<number> {
    this.kapaniyor = true
    for (const z of this.zamanlayici.values()) clearTimeout(z)
    this.zamanlayici.clear()
    const anahtarlar = new Set([...this.bekleyen.keys(), ...this.suren.keys()])
    await Promise.all([...anahtarlar].map((k) => this.kapanistaBekletSirayla(k)))
    return this.bekleyen.size
  }

  // Aynı bölümün kapanış bekletmeleri sırayla.
  private kapanistaBekletSirayla(k: string): Promise<void> {
    const bu = (this.kapanisIsi.get(k) ?? Promise.resolve()).then(() => this.kapanistaBeklet(k))
    this.kapanisIsi.set(k, bu)
    return bu
  }

  // Süren kayıt henüz saklanmadıysa önce o, sonra bekleyen değişiklik; her biri ayrı kayıt (geçmişiyle tek birim), bir
  // öncekinin üstüne. Süren kayıt saklanmış ama geçmişi saklanmamışsa önce geçmişi.
  private async kapanistaBeklet(k: string): Promise<void> {
    const suren = this.suren.get(k)
    if (suren !== undefined && suren.ad !== undefined && suren.gecmisTamam !== true && suren.hazir !== undefined && this.ayar.gecmisiKapanistaBeklet !== undefined) {
      suren.gecmisTamam = true
      await this.ayar.gecmisiKapanistaBeklet(suren.istek.kimlik, suren.hazir.girisler, suren.gecmisHazir).catch(() => undefined)
    }
    const sira: DegisiklikIstegi[] = []
    if (suren !== undefined && suren.ad === undefined && this.kapanisKaydi.get(k) === undefined) sira.push(suren.istek)
    const bekleyen = this.bekleyen.get(k)
    if (bekleyen !== undefined) sira.push(bekleyen)
    for (const istek of sira) {
      let s: KaydetSonucu | null = null
      try {
        // Süren kayıt yazılmakta idiyse birebir aynısı; değilse (kaydı başlamamış) yeni kayıt
        const hazir = istek === suren?.istek ? suren.hazir : undefined
        s = hazir !== undefined && this.ayar.aynisiniBeklet !== undefined ? await this.ayar.aynisiniBeklet(istek.kimlik, hazir) : await this.ayar.beklet(istek)
      } catch {
        // beklenmeyen hata: değişiklik saklanamadı
      }
      if (s === null || !saklandi(s)) {
        if (istek !== bekleyen && bekleyen !== undefined) this.bekleyen.set(k, birlestir(istek, bekleyen)) // ikisi birlikte saklanamadı sayılır
        return
      }
      this.kapanisKaydi.set(k, s.ad)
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
    const suren: Suren = { istek }
    this.suren.set(k, suren)
    let s: KaydetSonucu | null = null
    try {
      s = await this.ayar.kaydet(istek, {
        iptal: () => this.kapaniyor,
        hazirlandi: (h) => (suren.hazir = h),
        saklandi: (ad) => (suren.ad = ad),
        gecmis: {
          iptal: () => this.kapaniyor,
          hazirlandi: (h) => (suren.gecmisHazir = h),
          tamam: () => (suren.gecmisTamam = true)
        }
      })
    } catch {
      // beklenmeyen hata: değişiklik bekler, yeniden denenir
    }
    this.suren.delete(k)
    if (s !== null && saklandi(s)) {
      // Kapanışta bu değişikliği de içeren daha yeni bir kayıt bekletildiyse sıra korunur.
      if (this.kapaniyor) await this.kapanisIsi.get(k)
      const yeniAd = this.kapanisKaydi.get(k)
      if (yeniAd !== undefined) await this.ayar.sirayiKoru?.(istek.kimlik, istek.bolum, s.ad, yeniAd).catch(() => undefined)
      return
    }
    if (this.kapaniyor) return // kapanışta bu değişiklik de bekletildi
    // Saklanamadı: değişiklik yeniden bekler; bu arada gelen değişiklik onun üstüne uygulanır.
    const sonra = this.bekleyen.get(k)
    this.bekleyen.set(k, sonra === undefined ? istek : birlestir(istek, sonra))
    if (!this.zamanlayici.has(k)) this.zamanla(k, this.ayar.yenidenDeneme ?? YENIDEN_DENEME_MS)
  }
}
