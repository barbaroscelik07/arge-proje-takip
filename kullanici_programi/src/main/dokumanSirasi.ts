import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { jsonYaz } from './yerelBilgi'

// F5-38: İkinci yedek yerine kopyalanmayı bekleyen dokümanlar (TASARIM.md "İkinci yedek yeri" 3). Yalnızca bu bilgisayarda,
// C:\ARGE_Takip\dokuman_yedegi.json dosyasındadır: kopya yazılamadıysa ya da program kapandıysa sonraki açılışta denenir. Her satır
// ortak klasörünün kimliğini taşır; program başka bir ortak klasöre geçince satırlar yerinde kalır, o klasöre dönünce sürer.
// Dosya okunamazsa ya da yerel diske yazılamazsa sıra yalnızca bellektedir; dokümanları günlük karşılaştırma yine bulur.
export const DOKUMAN_SIRASI_DOSYASI = 'dokuman_yedegi.json'

export interface SiradakiDokuman {
  klasor: string // ortak klasörün kimliği
  proje: string
  ad: string // projedeki kopyanın adı
  tarih: number // projedeki kopyanın değişiklik tarihi, ms
  kaynak: string // kopyalandığı dosya
  boyut: number
  kaynakTarihi: number
}

const gecerli = (v: unknown): v is SiradakiDokuman => {
  const d = v as Partial<SiradakiDokuman> | null
  return [d?.klasor, d?.proje, d?.ad, d?.kaynak].every((x) => typeof x === 'string') && [d?.tarih, d?.boyut, d?.kaynakTarihi].every((x) => typeof x === 'number')
}

export class DokumanSirasi {
  private readonly liste: Promise<SiradakiDokuman[]>
  private sira: Promise<void> = Promise.resolve()

  constructor(private readonly yerelKok: string) {
    this.liste = readFile(join(yerelKok, DOKUMAN_SIRASI_DOSYASI), 'utf8')
      .then((m) => (JSON.parse(m) as unknown[]).filter(gecerli))
      .catch(() => [])
  }

  async bekleyenler(kimlikler: readonly string[]): Promise<SiradakiDokuman[]> {
    return (await this.liste).filter((d) => kimlikler.includes(d.klasor))
  }

  async ekle(d: SiradakiDokuman): Promise<void> {
    ;(await this.liste).push(d)
    await this.yaz()
  }

  async cikar(d: SiradakiDokuman): Promise<void> {
    const liste = await this.liste
    liste.splice(liste.indexOf(d), 1)
    await this.yaz()
  }

  private yaz(): Promise<void> {
    return (this.sira = this.sira.then(async () => jsonYaz(this.yerelKok, DOKUMAN_SIRASI_DOSYASI, await this.liste)).catch(() => undefined))
  }
}
