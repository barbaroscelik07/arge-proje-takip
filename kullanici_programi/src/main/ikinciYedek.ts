import { realpath } from 'node:fs/promises'
import { hostname } from 'node:os'
import { gunlukYedegiKopyala, ikinciYerKlasoru, ortakKlasorunIcindeMi, yazmayiDene, yedekleriListele, yedekYeriniKaydet, yedekYeriniOku, type Kayit } from '@arge/veri'
import type { YedekBilgisi, YedekYeriSonucu } from '../kopru'
import { kapanisBasladi, yazmaIsi, type VeriOrtami } from './veriIsleyicileri'

// F5-37: İkinci yedek yeri (TASARIM.md "İkinci yedek yeri" 1, 7, 8, 10): seçilmesi, denenmesi, kaydı ve günlük yedeğin oraya
// kopyalanması; dosya işlemleri @arge/veri → ikinciYedek.ts'tedir. Kopyalama arkadadır: kullanıcı, kapanış, ortak klasördeki günlük
// yedek ve temizlik onu beklemez. İkinci yere yazılamıyorsa sessizce bırakılır, sonraki bakışta (saatte bir) yeniden denenir.

// Seçilen klasörün tam ağ adresi; bilgisayarın kendi diskindeyse null. Harfli sürücünün adresi bulunamazsa hata fırlatır.
export async function agKlasoru(yol: string, gercekYol: (yol: string) => Promise<string> = (y) => realpath(y)): Promise<string | null> {
  const adres = /^[A-Za-z]:/.test(yol) ? await gercekYol(yol) : yol
  const sunucu = /^\\\\([^\\/?.][^\\/]*)\\[^\\/]/.exec(adres)?.[1].split('@')[0].toLowerCase()
  const bu = hostname().toLowerCase()
  return sunucu === undefined || sunucu === 'localhost' || sunucu === '127.0.0.1' || sunucu === bu || sunucu.startsWith(`${bu}.`) ? null : adres
}

export interface YerSecici {
  yoluSor: () => Promise<string | null> // klasör seçme penceresi
  agKlasoru?: typeof agKlasoru // testte değiştirilebilir
}

export class IkinciYedek {
  private readonly yazilanYer = new Map<string, Kayit>() // listede henüz görünmeyebilen kayıtlar
  private sira: Promise<void> = Promise.resolve()

  constructor(
    private readonly o: VeriOrtami,
    private readonly degisti: () => void = () => undefined // Yedek bölümünde görünen bilgi değişmiş olabilir
  ) {}

  private readonly simdi = (): Date => this.o.simdi?.() ?? new Date()
  private readonly devam = (): boolean => !kapanisBasladi(this.o)

  // Yedek bölümünde görünenler (8); ortak klasör okunamıyorsa null.
  async bilgi(): Promise<YedekBilgisi | null> {
    const kok = this.o.agYolu
    try {
      const [yer, yedekler] = await Promise.all([yedekYeriniOku(kok, this.yazilanYer), yedekleriListele(kok)])
      return { yer: yer?.yol ?? null, sonGunluk: yedekler.find((y) => y.gecerli)?.tarih ?? null }
    } catch {
      return null
    }
  }

  // Yeni yer ancak seçilebiliyorsa, yazılabiliyorsa ve kaydı ortak klasöre yazıldıysa geçerlidir; yoksa eski yer kalır.
  async sec({ yoluSor, agKlasoru: adresi = agKlasoru }: YerSecici): Promise<YedekYeriSonucu> {
    const secilen = await yoluSor()
    if (secilen === null) return 'vazgeçildi'
    const kok = this.o.agYolu
    const sonuc = await yazmaIsi(this.o, async (): Promise<YedekYeriSonucu> => {
      const yer = await adresi(secilen).catch(() => undefined)
      if (yer === undefined) return 'yazilamiyor'
      if (yer === null) return 'kendiDiski'
      try {
        if (await ortakKlasorunIcindeMi(kok, yer)) return 'ortakKlasor'
      } catch {
        return 'kaydedilemedi' // ortak klasör okunamıyor
      }
      try {
        await yazmayiDene(await ikinciYerKlasoru(kok, yer))
      } catch {
        return 'yazilamiyor'
      }
      return yedekYeriniKaydet(kok, yer, this.yazilanYer, { simdi: this.simdi(), devam: this.devam }).then(
        () => 'seçildi',
        () => 'kaydedilemedi'
      )
    })
    if (sonuc === 'seçildi') void this.bak()
    this.degisti()
    return sonuc ?? 'vazgeçildi' // null: program kapanıyor
  }

  // Günlük yedeğe bakıldıktan sonra ve yer seçilince. Aynı anda tek iş çalışır.
  bak(): Promise<void> {
    return (this.sira = this.sira.then(() => yazmaIsi(this.o, () => this.kopyala().catch(() => undefined), true) ?? undefined))
  }

  private async kopyala(): Promise<void> {
    const kok = this.o.agYolu
    const yer = await yedekYeriniOku(kok, this.yazilanYer)
    if (yer === null) return
    await gunlukYedegiKopyala(kok, await ikinciYerKlasoru(kok, yer.yol), { simdi: this.simdi(), devam: this.devam })
  }
}
