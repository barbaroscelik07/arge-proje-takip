import { ustuneBirlestir } from '@arge/veri'
import type { DegisiklikIstegi, DegisiklikSonucu, KaydetIstegi, KaydetSonucu } from '../kopru'
import { CanliDegerler } from './canliDegerler'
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
// - Kapanış üç adımda yürür (kurulum.ts → kapanistaKaydet; MIM-55): (1) dur: tek kapanış işareti merkezi yazma
//   işlevindedir (kapanisBasladi); otomatik kayıt aynı işareti okur, zamanlayıcılar durur (dur), yeni değişiklik ve yeni
//   kayıt başlamaz; (2) bekle: süren kayıtlar biter (surenIsler); (3) bir kez yaz (kapat): kalan değişiklikler sırayla,
//   her biri bir öncekinin üstüne ayrı kayıt olarak bekleyen\ klasörüne yazılır. Kalan = süren kaydı kapanış başladıktan
//   sonra saklanamadan biten değişiklik (ör. "bakım modu" yanıtı), bekleme süresi dolduysa hâlâ süren ve merkezi işleve
//   girmemiş değişiklik, sonra bekleyen değişiklik. Bunlar tek farkta birleştirilmez (MIM-51); yazma adımı başladıktan
//   sonra biten bir kayıt yeniden sıraya alınmaz (DEN-117).
// - Kapanış başlayınca yeni değişiklik alınmaz (ekran düzenlemeye kapanır, "Kaydediliyor…"; MIM-53).
// - F3-18 (MIM-113): Excel'den aktarım var olan projeye yazılırken proje bu bilgisayarda salt okunurdur (saltOkunurken):
//   kullanıcının değişikliği "AKTARILIYOR" ile geri çevrilir. Böylece aktarımın değişikliği ile kullanıcınınki aynı
//   anda beklemez, birlestir ile tek kayda dönüşmez.
export const OTOMATIK_KAYIT_GECIKMESI_MS = 2000
export const YENIDEN_DENEME_MS = 15_000

export interface OtomatikKayitAyari {
  kaydet: (istek: KaydetIstegi, kancalar?: KayitKancalari) => Promise<KaydetSonucu>
  beklet: (istek: KaydetIstegi) => Promise<KaydetSonucu> // kapanışta: ağa yazmayı denemeden bekletir
  kapanisBasladi: () => boolean // tek kapanış işareti (merkezi yazma işlevi; MIM-55)
  saltOkunurDegisti?: (projeler: string[]) => void // F3-18: Excel'den aktarım yazılırken salt okunur olan projeler
  gecikme?: number // testte değiştirilebilir
  yenidenDeneme?: number // testte değiştirilebilir
}

const anahtar = (i: Pick<KaydetIstegi, 'kimlik' | 'bolum'>): string => `${i.kimlik}|${i.bolum}`

// İki değişikliği birleştirir: ikincinin farkı birincinin üstüne uygulanır; öncesi birincinin öncesidir.
function birlestir(ilk: DegisiklikIstegi, sonra: DegisiklikIstegi): DegisiklikIstegi {
  return { kimlik: ilk.kimlik, bolum: ilk.bolum, dayanak: ilk.dayanak, onceki: ilk.onceki, veri: ustuneBirlestir(sonra.onceki, ilk.veri, sonra.veri), ...(ilk.dalda ? { dalda: true } : {}), ...((ilk.bagli ?? sonra.bagli) === undefined ? {} : { bagli: { ...ilk.bagli, ...sonra.bagli } }) }
}

// Kaydı süren değişiklik; merkezde = kaydı merkezi yazma işlevine girdi (bekleme süresi dolarsa kapanış onu orada
// bekletir).
interface Suren {
  istek: DegisiklikIstegi
  merkezde: boolean
}

export class OtomatikKayit {
  readonly canli = new CanliDegerler() // F2-61: bu oturumda yapılan değişiklikler
  private readonly bekleyen = new Map<string, DegisiklikIstegi>() // kaydı henüz başlamamış değişiklik
  private readonly suren = new Map<string, Suren>() // kaydı süren değişiklik
  private readonly zamanlayici = new Map<string, ReturnType<typeof setTimeout>>()
  private readonly calisan = new Map<string, Promise<void>>()
  private readonly kalan = new Map<string, DegisiklikIstegi>() // kapanış başladıktan sonra saklanamadan biten kayıt
  private readonly saltOkunur = new Set<string>() // Excel'den aktarılan projeler (kimlik)
  private readonly projeIsleri = new Map<string, Set<Promise<unknown>>>() // kimlik → süren, değişiklik verebilecek işler
  private yaziliyor = false // kapanışın yazma adımı başladı
  private yazilacak: Map<string, DegisiklikIstegi[]> | null = null // yazma adımında yazılacaklar

  constructor(private readonly ayar: OtomatikKayitAyari) {}

  private get kapaniyor(): boolean {
    return this.yaziliyor || this.ayar.kapanisBasladi()
  }

  // surenIsten (F2-29): kapanıştan önce başlamış, kapanışın beklediği bir işten gelen değişiklik. Kapanışın yazma adımına
  // kadar alınır; o adımda yazılır. Salt okunur projede de alınır: ya aktarımın kendisidir ya da aktarımın beklediği iştir.
  degisiklik(istek: DegisiklikIstegi, surenIsten = false): DegisiklikSonucu {
    const hata = istekHatasi(istek) ?? (typeof istek === 'object' && istek !== null && 'onceki' in istek ? null : 'ONCEKI_YOK')
    if (hata !== null) return { durum: 'geçersiz istek', hata }
    if (surenIsten ? this.yaziliyor : this.kapaniyor) return { durum: 'geçersiz istek', hata: 'KAPANIS' } // kapanış başladı: yeni değişiklik alınmaz (MIM-53)
    if (!surenIsten && this.saltOkunur.has(istek.kimlik)) return { durum: 'geçersiz istek', hata: 'AKTARILIYOR' }
    const k = anahtar(istek)
    const yeni: DegisiklikIstegi = { kimlik: istek.kimlik, bolum: istek.bolum, dayanak: istek.dayanak, onceki: istek.onceki, veri: istek.veri, ...(istek.dalda ? { dalda: true } : {}), ...(istek.bagli === undefined ? {} : { bagli: istek.bagli }), ...(istek.tarih === undefined ? {} : { tarih: istek.tarih }) }
    const onceki = this.bekleyen.get(k)
    this.bekleyen.set(k, onceki === undefined ? yeni : birlestir(onceki, yeni))
    if (!this.kapaniyor) this.zamanla(k, this.ayar.gecikme ?? OTOMATIK_KAYIT_GECIKMESI_MS)
    this.canli.degisti(yeni)
    return { durum: 'alındı' }
  }

  // Henüz saklanmamış değişiklik var mı.
  bekleyenDegisiklikVar(): boolean {
    return this.bekleyen.size > 0 || this.suren.size > 0 || this.kalan.size > 0 || (this.yazilacak?.size ?? 0) > 0
  }

  // F2-29: Bölümün henüz saklanmamış son verisi; yoksa undefined.
  tutulanVeri(kimlik: string, bolum: string): unknown {
    return this.tutulan(kimlik, bolum)?.veri
  }

  // F2-34: Aynı değişiklik, dayandığı kaydın adıyla.
  tutulan(kimlik: string, bolum: string): DegisiklikIstegi | undefined {
    const k = anahtar({ kimlik, bolum })
    return this.bekleyen.get(k) ?? this.suren.get(k)?.istek
  }

  // F2-29: Bölümün bekleyen değişikliğini süreyi beklemeden kaydeder; kayıt bitince döner. Saklanamadıysa (ör. bakım) ya
  // da kapanış başladıysa değişiklik tutulmaya devam eder (tutulanVeri).
  async hemenKaydet(kimlik: string, bolum: string): Promise<void> {
    const k = anahtar({ kimlik, bolum })
    clearTimeout(this.zamanlayici.get(k))
    this.zamanlayici.delete(k)
    await this.calistir(k)
  }

  // F4-40: Bekleyen bütün değişiklikleri süreyi beklemeden kaydeder.
  async hepsiniKaydet(): Promise<void> {
    await Promise.all([...new Set([...this.bekleyen.keys(), ...this.calisan.keys()])].map((k) => this.calistir(k)))
  }

  // F3-18: Projeyi okuyup sonra değişiklik veren iş (tabloda düzenleme, geri alma, çakışma yanıtı). Proje salt okunursa iş
  // başlamaz, kilitliyken döner; başladıysa aktarım onu bekler.
  projeIsi<T>(kimlik: string, kilitliyken: () => T, is: () => Promise<T>): Promise<T> {
    if (this.saltOkunur.has(kimlik)) return Promise.resolve(kilitliyken())
    const isler = this.projeIsleri.get(kimlik) ?? new Set()
    this.projeIsleri.set(kimlik, isler)
    const p = is()
    const bitti = (): void => {
      isler.delete(p)
      if (isler.size === 0 && this.projeIsleri.get(kimlik) === isler) this.projeIsleri.delete(kimlik)
    }
    isler.add(p)
    p.then(bitti, bitti)
    return p
  }

  // F3-18: is (aktarım) sürerken proje bu bilgisayarda salt okunurdur; is bitince ya da hata verince açılır. Önce başlamış
  // işler biter, sonra bekleyen değişiklikler kaydedilir. kaydedildi: hepsi saklandı mı (değilse tutulmaya devam eder).
  // Proje zaten aktarılıyorsa null.
  saltOkunurken<T>(kimlik: string, is: (kaydedildi: boolean) => Promise<T>): Promise<T> | null {
    if (this.saltOkunur.has(kimlik)) return null
    this.saltOkunur.add(kimlik)
    this.ayar.saltOkunurDegisti?.([...this.saltOkunur])
    return (async () => {
      try {
        await Promise.allSettled([...(this.projeIsleri.get(kimlik) ?? [])])
        const bolumler = new Set([...this.bekleyen.values(), ...[...this.suren.values()].map((s) => s.istek)].filter((i) => i.kimlik === kimlik).map((i) => i.bolum))
        await Promise.all([...bolumler].map((b) => this.hemenKaydet(kimlik, b)))
        return await is([...bolumler].every((b) => this.tutulan(kimlik, b) === undefined))
      } finally {
        this.saltOkunur.delete(kimlik)
        this.ayar.saltOkunurDegisti?.([...this.saltOkunur])
      }
    })()
  }

  // F3-18: Saklanamamış değişikliği geri alır (yalnızca aktarımın kendi değişikliği; proje salt okunurken). Kapanış
  // başladıysa geri alınmaz: kapanış onu yazar.
  geriCek(kimlik: string, bolum: string): void {
    if (this.kapaniyor) return
    const k = anahtar({ kimlik, bolum })
    clearTimeout(this.zamanlayici.get(k))
    this.zamanlayici.delete(k)
    this.bekleyen.delete(k)
  }

  // Kapanışın 1. adımı (dur): zamanlayıcılar durur; yeni kayıt başlamaz (kapanış işareti merkezde konur).
  dur(): void {
    for (const z of this.zamanlayici.values()) clearTimeout(z)
    this.zamanlayici.clear()
  }

  // Kapanışın 2. adımı (bekle) için: süren kayıtların bitişi.
  surenIsler(): Promise<unknown> {
    return Promise.allSettled([...this.calisan.values()])
  }

  // Kapanışın 3. adımının başı: yazılacaklar o anki duruma göre belirlenir; bundan sonra biten kayıt yeniden sıraya
  // alınmaz. Merkezi işlevin devralmasıyla aynı anda (arada bekleme olmadan) çağrılır: merkezi işleve girmiş süren
  // kaydı merkez, girmemişi burası bekletir.
  yazmayaBasla(): void {
    if (this.yazilacak !== null) return
    this.dur()
    this.yaziliyor = true
    this.yazilacak = new Map()
    for (const k of new Set([...this.kalan.keys(), ...this.suren.keys(), ...this.bekleyen.keys()])) {
      const sira: DegisiklikIstegi[] = []
      const kalan = this.kalan.get(k)
      if (kalan !== undefined) sira.push(kalan)
      const suren = this.suren.get(k)
      if (suren !== undefined && !suren.merkezde) sira.push(suren.istek)
      const bekleyen = this.bekleyen.get(k)
      if (bekleyen !== undefined) sira.push(bekleyen)
      if (sira.length > 0) this.yazilacak.set(k, sira)
    }
    this.kalan.clear()
    this.bekleyen.clear()
  }

  // Kapanışın 3. adımı (bir kez yaz): her bölümün kalan değişiklikleri sırayla bekleyen\ klasörüne yazılır: kapanışta
  // saklanamadan biten kayıt, merkezi işleve girmemiş süren kayıt, sonra bekleyen değişiklik; her biri ayrı kayıt
  // (geçmişiyle tek birim), bir öncekinin üstüne. Biri saklanamazsa o bölümün sonrakileri yazılmaz (sıra bozulmasın).
  // Saklanamayan değişikliklerin sayısını döndürür.
  async kapat(): Promise<number> {
    this.yazmayaBasla()
    const yazilacak = this.yazilacak ?? new Map<string, DegisiklikIstegi[]>()
    let saklanamayan = 0
    for (const sira of yazilacak.values()) {
      for (let i = 0; i < sira.length; i++) {
        let s: KaydetSonucu | null = null
        try {
          s = await this.ayar.beklet(sira[i])
        } catch {
          // beklenmeyen hata: değişiklik saklanamadı
        }
        if (s === null || !saklandi(s)) {
          saklanamayan += sira.length - i
          break
        }
      }
    }
    yazilacak.clear()
    return saklanamayan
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
    if (s !== null && saklandi(s)) return
    if (this.yaziliyor) return // yazma adımı bu kaydı zaten aldı: yeniden sıraya alınmaz (DEN-117)
    if (this.ayar.kapanisBasladi()) {
      this.kalan.set(k, istek) // kapanış başladı: yazma adımında ayrı kayıt olarak bekletilir, birleştirilmez
      return
    }
    // Saklanamadı: değişiklik yeniden bekler; bu arada gelen değişiklik onun üstüne uygulanır.
    const sonra = this.bekleyen.get(k)
    this.bekleyen.set(k, sonra === undefined ? istek : birlestir(istek, sonra))
    if (!this.zamanlayici.has(k)) this.zamanla(k, this.ayar.yenidenDeneme ?? YENIDEN_DENEME_MS)
  }
}
