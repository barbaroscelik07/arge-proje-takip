import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import {
  bolumuOku,
  cakismalariBul,
  kayitYaz,
  otomatikBirlestir,
  VERI_SEMA_SURUMU,
  type AyniAlanCakismasi,
  type BolumOkumaSonucu
} from '../../../../ortak/veri/src/index'

// F1-11: Eşzamanlılık senaryoları için yardımcı (yalnızca test). Ağ yoktur; "ortak" yerel geçici bir klasördür.
// Zaman, testin ilerlettiği sanal bir sayaçtır. Her dosyanın hangi yazar tarafından hangi zamanda yazıldığı tutulur.
// Her yazar ortak klasörü kendi "görüş" klasöründen okur: kendi dosyaları hemen, diğer yazarın dosyaları ise
// "gecikme" kadar zaman geçince görünür (gecikmeli liste). Yazar okuma sonucunu görüşten alır, yazmayı ortağa yapar.

export const BOLUM = 'genel'

export class Ortam {
  readonly kok: string
  readonly ortak: string
  zaman = 0
  readonly dosyalar = new Map<string, { yazar: string; zaman: number }>()

  constructor(kokOnEki: string) {
    this.kok = mkdtempSync(kokOnEki)
    this.ortak = join(this.kok, 'ortak')
    mkdirSync(this.ortak)
  }

  ilerle(adim = 1): void {
    this.zaman += adim
  }

  // Ortakta yeni görünen dosyaları yazarına ve şimdiki zamana bağlar.
  yenileriKaydet(yazar: string): void {
    for (const ad of readdirSync(this.ortak)) {
      if (!this.dosyalar.has(ad)) this.dosyalar.set(ad, { yazar, zaman: this.zaman })
    }
  }

  // Ortaktaki her şeyi gören okuma (son durum).
  tamOku(): Promise<BolumOkumaSonucu> {
    return bolumuOku(this.ortak, BOLUM)
  }

  sil(): void {
    rmSync(this.kok, { recursive: true, force: true })
  }
}

export interface CozumSonucu {
  birlesen: number // bu çözümde yazılan birleştirme kaydı sayısı
  sorular: { dalUcu: string; cakismalar: AyniAlanCakismasi[] }[] // otomatik birleştirilemeyen dal uçları
}

export class Yazar {
  private readonly gorus: string

  constructor(
    readonly ad: string,
    private readonly ortam: Ortam,
    public gecikme = 0 // diğer yazarların dosyaları kaç zaman birimi sonra görünür
  ) {
    this.gorus = join(ortam.kok, `gorus_${ad}`)
  }

  // Görüş klasörünü yeniden kurar: kendi dosyaları ve gecikmesi dolmuş diğer dosyalar.
  private gorusuKur(): void {
    rmSync(this.gorus, { recursive: true, force: true })
    mkdirSync(this.gorus)
    for (const [dosya, bilgi] of this.ortam.dosyalar) {
      if (bilgi.yazar === this.ad || this.ortam.zaman >= bilgi.zaman + this.gecikme) {
        copyFileSync(join(this.ortam.ortak, dosya), join(this.gorus, dosya))
      }
    }
  }

  oku(): Promise<BolumOkumaSonucu> {
    this.gorusuKur()
    return bolumuOku(this.gorus, BOLUM)
  }

  // DEVIR notundaki döngü: esas ile dal uçlarını sırayla otomatik birleştirir; soru çıkan dal ucu atlanır.
  // Birleştirilebilecek dal ucu kalmayınca durur.
  async coz(): Promise<CozumSonucu> {
    const sonuc: CozumSonucu = { birlesen: 0, sorular: [] }
    for (let tur = 0; tur < 200; tur++) {
      const s = await this.oku()
      const c = cakismalariBul(s)
      sonuc.sorular = []
      let birlesti = false
      for (const uc of c.dalUclari) {
        const b = await otomatikBirlestir(this.ortam.ortak, s, c.bagli[0], uc)
        if (b.durum === 'birleştirildi') {
          this.ortam.yenileriKaydet(this.ad)
          sonuc.birlesen++
          birlesti = true
          break // yeni esasla baştan
        }
        if (b.durum === 'güncelleme gerekiyor' || b.durum === 'bakım modu') throw new Error(`Senaryoda beklenmeyen: ${b.durum}`)
        sonuc.sorular.push({ dalUcu: uc, cakismalar: b.cakismalar })
      }
      if (!birlesti) return sonuc
    }
    throw new Error('Çözüm döngüsü bitmedi')
  }

  // Önce çakışmaları çözer, sonra değişikliği esasın üzerine yeni kayıt olarak yazar. Yazılan adı döndürür.
  async yaz(degisiklik: Record<string, unknown>): Promise<string> {
    await this.coz()
    const s = await this.oku()
    const esas = s.esas
    const n = Math.max(0, ...[...s.kayitlar.values()].map((o) => o.kayit.n)) + 1
    const ad = await kayitYaz(this.ortam.ortak, {
      sema: VERI_SEMA_SURUMU,
      bolum: BOLUM,
      n,
      dayanak: esas === null ? [] : [esas.ad],
      tarih: new Date(Date.UTC(2026, 11, 15, 0, 0, this.ortam.zaman)).toISOString(),
      veri: { ...((esas?.kayit.veri as Record<string, unknown>) ?? {}), ...degisiklik },
      degisenAlanlar: Object.keys(degisiklik)
    })
    this.ortam.yenileriKaydet(this.ad)
    return ad
  }
}
