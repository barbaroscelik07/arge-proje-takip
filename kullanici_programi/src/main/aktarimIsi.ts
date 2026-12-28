import { bakimDurumu, type Sablon, type YeniOzet } from '@arge/veri'
import type { AktarilanProje, AktarimIlerlemesi } from '../kopru'
import { aktarilanYeniProje, aktarimiEkle, yeniDeneme, type AktarimDenemesi, type AktarimTabani } from './aktarimYazma'
import { agKlasoruneUlasilamiyor } from './baglantiAyari'
import type { OtomatikKayit } from './otomatikKayit'
import { kapanisBasladi, type VeriOrtami } from './veriIsleyicileri'

// F3-21: "Excel'den aktar" › Aktarım (TASARIM.md "Excel'den aktarma ekranları" 3, 5 ve 8). Projeler sırayla, her biri
// aktarimYazma.ts'deki yollarla yazılır; bu dosya ağa ya da diske kendisi hiçbir şey yazmaz.
// - Bir projedeki sorun ötekileri durdurmaz. Ortak klasöre ulaşılamıyorsa ya da bakım açıldıysa aktarım o projede durur,
//   kalanlar "Aktarılmadı" olur (BT-065).
// - Proje başına tek deneme nesnesi vardır: "Yeniden dene" yarıda kalan projeyi tamamlar, ikinci bir proje açmaz.
// - "Durdur" ve kapanış yazılmakta olan projeyi bekler, sıradakine geçilmez.
export interface AktarilacakProje {
  kimlik: string // eşleştirme satırı
  ad: string
  proje: AktarimTabani['hedef']['mevcut']
  taban: AktarimTabani | null // var olan projede
  sablon: Sablon // önizlemede gösterilen
  gelen: { gorev: number; tedarik: number } // dosyadan gelenler (proje, var olan projenin kendi satırlarını da taşır)
}

const NEDENLER = {
  baglanti: 'Ortak klasöre ulaşılamıyor.',
  bakim: 'Bakım çalışması var.',
  okunamadi: 'Programdaki proje okunamadı.',
  copte: 'Proje çöp kutusunda.',
  yazilamadi: 'Yazılamadı.'
} as const
type Sonuc = { proje: string; bilgiVar: boolean; cakisma: boolean } | { neden: keyof typeof NEDENLER }

interface Satir extends AktarilacakProje {
  durum: AktarilanProje['durum']
  ayrinti: string
  yazilan: string | null // aktarıldığı proje
  deneme: AktarimDenemesi
}

export interface AktarimBildirimleri {
  degisti?: (d: AktarimIlerlemesi | null) => void
  ozetEklendi?: (ozet: YeniOzet) => Promise<void> // yeni proje listede hemen görünsün
  yaziyiAl?: (kimlik: string) => Promise<unknown> // F3-42: projenin kartında yarım kalan yazı, kart salt okunur olmadan önce alınır
}

function ayrintiYazisi({ gelen }: AktarilacakProje, s: Extract<Sonuc, { proje: string }>): string {
  if (!s.bilgiVar) return 'Yeni bilgi yoktu.'
  const sayilar = [
    [gelen.gorev, 'görev'],
    [gelen.tedarik, 'tedarik satırı']
  ] as const
  const yazi = sayilar.filter(([n]) => n > 0).map(([n, ad]) => `${n} ${ad}`).join(', ')
  return [yazi, s.cakisma ? 'Projeyi açınca bir çakışma sorusu çıkacak.' : ''].filter((x) => x !== '').join(' · ')
}

export class AktarimIsi {
  private satirlar: Satir[] = []
  private sira: Satir[] = [] // yazılmayı bekleyenler
  private suren: Promise<void> | null = null
  private durduruluyor = false

  constructor(
    private readonly o: VeriOrtami,
    private readonly oto: OtomatikKayit,
    private readonly bildirim: AktarimBildirimleri = {}
  ) {}

  durum(): AktarimIlerlemesi | null {
    if (this.satirlar.length === 0) return null
    return {
      satirlar: this.satirlar.map(({ kimlik, ad, durum, ayrinti, yazilan }) => ({ kimlik, ad, durum, ayrinti, proje: yazilan })),
      suruyor: this.suren !== null,
      durduruluyor: this.durduruluyor
    }
  }

  get suruyor(): boolean {
    return this.suren !== null
  }

  // Önceki aktarımın sonucu kapatılmadan yenisi başlamaz.
  baslat(projeler: readonly AktarilacakProje[]): boolean {
    if (this.satirlar.length > 0 || projeler.length === 0 || kapanisBasladi(this.o)) return false
    this.satirlar = projeler.map((p) => ({ ...p, durum: 'bekliyor', ayrinti: '', yazilan: null, deneme: yeniDeneme() }))
    this.sirayaAl(this.satirlar)
    return true
  }

  // satir verilmezse aktarılamayan ve durdurulduğu için aktarılmayan projelerin hepsi. Aktarım sürerken yeniden denenen proje
  // sıranın sonuna geçer; aktarılmış proje yeniden yazılmaz.
  yenidenDene(satir?: string): void {
    if (this.durduruluyor || kapanisBasladi(this.o)) return
    this.sirayaAl(this.satirlar.filter((s) => (s.durum === 'aktarilamadi' || s.durum === 'aktarilmadi') && (satir === undefined || s.kimlik === satir)))
  }

  // Yazılmakta olan proje biter, kalanlar aktarılmaz.
  durdur(): void {
    if (this.suren === null || this.durduruluyor) return
    this.durduruluyor = true
    this.kalanlariBirak()
    this.bildir()
  }

  // Kapanış için: yazılmakta olan projenin bitişi.
  async durdurVeBekle(): Promise<void> {
    this.durdur()
    await this.suren
  }

  // Biten aktarımın sonucu kapanır.
  bitir(): void {
    if (this.suren !== null) return
    this.satirlar = []
    this.bildir()
  }

  private bildir(): void {
    this.bildirim.degisti?.(this.durum())
  }

  private kalanlariBirak(): void {
    for (const s of this.sira.splice(0)) s.durum = 'aktarilmadi'
  }

  private sirayaAl(satirlar: Satir[]): void {
    if (satirlar.length === 0) return
    for (const s of satirlar) Object.assign(s, { durum: 'bekliyor', ayrinti: '' })
    this.sira.push(...satirlar)
    this.suren ??= this.yuru()
    this.bildir()
  }

  private async yuru(): Promise<void> {
    await Promise.resolve() // suren atandıktan sonra başlar
    for (let s = this.sira.shift(); s !== undefined; s = this.sira.shift()) {
      s.durum = 'aktariliyor'
      this.bildir()
      const sonuc = await this.yaz(s)
      if ('neden' in sonuc) {
        Object.assign(s, { durum: 'aktarilamadi', ayrinti: NEDENLER[sonuc.neden] })
        if (sonuc.neden === 'baglanti' || sonuc.neden === 'bakim') this.kalanlariBirak()
      } else Object.assign(s, { durum: 'aktarildi', ayrinti: ayrintiYazisi(s, sonuc), yazilan: sonuc.proje })
      if (kapanisBasladi(this.o)) this.kalanlariBirak()
    }
    this.suren = null
    this.durduruluyor = false
    this.bildir()
  }

  private async yaz(s: Satir): Promise<Sonuc> {
    // Var olan proje, ağ yokken yerel kopyadan okunup bekleyen klasörüne yazılabilirdi; bağlantı kopunca aktarım durur.
    if ((await agKlasoruneUlasilamiyor(this.o.agYolu)) !== null) return { neden: 'baglanti' }
    try {
      if (s.taban !== null) {
        await this.bildirim.yaziyiAl?.(s.taban.kimlik)
        const r = await aktarimiEkle(this.o, this.oto, s.taban, s.proje, s.deneme)
        if (r.durum === 'aktarıldı') return { proje: s.taban.kimlik, bilgiVar: r.bolumler.length > 0, cakisma: r.cakisma }
        if (r.hata === 'COPTE') return { neden: 'copte' }
        if (r.hata === 'OKUNAMADI') return await this.neden('okunamadi')
      } else {
        const r = await aktarilanYeniProje(this.o, s.proje, s.deneme, this.bildirim.ozetEklendi, s.sablon)
        if (r.durum === 'oluşturuldu') return { proje: r.kimlik, bilgiVar: true, cakisma: false }
      }
    } catch {
      // ağ hatası: nedeni aşağıda bulunur
    }
    return await this.neden('yazilamadi')
  }

  // Yazılamayan projenin nedeni. Ortak klasörün sistem bölümü okunamıyorsa da hiçbir şey yazılamaz: bağlantı sorunudur.
  private async neden(oteki: 'okunamadi' | 'yazilamadi'): Promise<Sonuc> {
    if ((await agKlasoruneUlasilamiyor(this.o.agYolu)) !== null) return { neden: 'baglanti' }
    const bakim = (await bakimDurumu(this.o.agYolu)).durum
    return { neden: bakim === 'açık' ? 'bakim' : bakim === 'bilinmiyor' ? 'baglanti' : oteki }
  }
}
