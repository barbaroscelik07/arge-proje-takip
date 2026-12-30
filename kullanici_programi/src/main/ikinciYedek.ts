import { realpath } from 'node:fs/promises'
import { hostname } from 'node:os'
import { join } from 'node:path'
import {
  ayniHal, buyukDosya, dokumanYedegiUyarisi, DokumanYedegi, dosyaHali, gunlukYedegiKopyala, ikinciYerKlasoru, klasorListesi, kopyasiVar, ortakKlasorunIcindeMi, sonDokumanYedegi,
  yazmaIzni, yazmayiDene, yedekleriListele, yedekYeriniKaydet, yedekYeriniOku, yerelGun, type Kayit, type YedekYeri
} from '@arge/veri'
import type { YedekBilgisi, YedekYeriSonucu } from '../kopru'
import { DokumanSirasi, type SiradakiDokuman } from './dokumanSirasi'
import { YEDEK_BAKMA_ARALIGI_MS } from './gunlukYedek'
import { kapanisBasladi, yazmaIsi, type VeriOrtami } from './veriIsleyicileri'

// F5-37: İkinci yedek yeri (TASARIM.md "İkinci yedek yeri" 1, 7, 8, 10): seçilmesi, denenmesi, kaydı ve günlük yedeğin oraya
// kopyalanması; dosya işlemleri @arge/veri → ikinciYedek.ts'tedir. Kopyalama arkadadır: kullanıcı, kapanış, ortak klasördeki günlük
// yedek ve temizlik onu beklemez. İkinci yere yazılamıyorsa sessizce bırakılır, sonraki bakışta (saatte bir) yeniden denenir.
// Kopyalamayı o günün yedeğini alan program yapar; bir saat sonra hâlâ yapılmadıysa başka bir program üstlenir.
// F5-38: Dokümanlar (3–6, 8, 9; @arge/veri → dokumanYedegi.ts). Projeye kopyalanan doküman, aynı kaynak dosyadan hemen kopyalanır;
// olmadıysa sırada bekler. Günde bir kez bütün projelerin dokümanları karşılaştırılır. Son bir saatte bir program kopya
// yazdıysa iş sürüyordur, başkası üstlenmez.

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

export interface IkinciYedekAyarlari {
  kimlikler: () => readonly string[] // bağlı olunan ortak klasörün kimlikleri
  degisti?: (dokumanUyarisi?: number | null) => void // Yedek bölümünde görünen bilgi değişmiş olabilir; uyarı biliniyorsa verilir
}

export class IkinciYedek {
  private readonly yazilanYer = new Map<string, Kayit>() // listede henüz görünmeyebilen kayıt
  private yer: YedekYeri | null = null // son bilinen
  private sira: Promise<void> = Promise.resolve()
  private readonly siradakiler: DokumanSirasi
  private dokumanYedegi: { yer: string; y: DokumanYedegi } | null = null

  constructor(
    private readonly o: VeriOrtami,
    private readonly ayar: IkinciYedekAyarlari
  ) {
    this.siradakiler = new DokumanSirasi(o.yerelKok)
  }

  private readonly simdi = (): Date => this.o.simdi?.() ?? new Date()
  private readonly devam = (): boolean => !kapanisBasladi(this.o)
  private readonly yerdeyken = (yol: string) => (): boolean => this.devam() && this.yer?.yol === yol // yer değişince eskisine yazılmaz

  private async yeriOku(): Promise<YedekYeri | null> {
    return (this.yer = await yedekYeriniOku(this.o.agYolu, this.yazilanYer))
  }

  // Yedek bölümünde görünenler (8); ortak klasör okunamıyorsa null.
  async bilgi(): Promise<YedekBilgisi | null> {
    const kok = this.o.agYolu
    try {
      const [yer, yedekler] = await Promise.all([this.yeriOku(), yedekleriListele(kok)])
      const dokuman = yer === null ? null : await sonDokumanYedegi(kok, yer.yol)
      return { yer: yer?.yol ?? null, sonGunluk: yedekler.find((y) => y.gecerli)?.tarih ?? null, sonDokuman: dokuman?.tarih ?? null, alinamayanlar: dokuman?.alinamayanlar ?? [] }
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
    if (sonuc === 'seçildi') {
      await this.yeriOku().catch(() => undefined) // süren kopyalama eski yerdeyse durur
      void this.bak(true)
    }
    this.ayar.degisti?.()
    return sonuc ?? 'vazgeçildi' // null: program kapanıyor
  }

  // Aynı anda tek iş çalışır. Hata, işi bitirir; sonra yeniden denenir.
  private sirayla(is: () => Promise<void>): Promise<void> {
    return (this.sira = this.sira.then(() => yazmaIsi(this.o, () => is().catch(() => undefined), true) ?? undefined))
  }

  // Günlük yedeğe bakıldıktan sonra ve yer seçilince. ustlen: beklemeden kopyalar (günün yedeğini bu program aldı ya da yer
  // burada seçildi).
  bak(ustlen: boolean): Promise<void> {
    return this.sirayla(async () => {
      const kok = this.o.agYolu
      const yer = await this.yeriOku()
      if (yer !== null) {
        await this.kopyala(yer, ustlen).catch(() => undefined) // ikinci yere ulaşılamıyor; uyarıya yine bakılır
      }
      if (this.devam()) this.ayar.degisti?.(yer === null ? null : await dokumanYedegiUyarisi(kok, yer, yerelGun(this.simdi())).catch(() => null))
    })
  }

  // Projeye kopyalanan doküman (3). Sıraya yazılması beklenir, kopyalanması beklenmez; hata fırlatmaz.
  async dokumanEklendi({ proje, ad, kaynak }: { proje: string; ad: string; kaynak: string }): Promise<void> {
    const klasor = this.ayar.kimlikler().at(0)
    if (klasor === undefined) return
    try {
      const [k, p] = await Promise.all([dosyaHali(kaynak), dosyaHali(this.projedeki(proje, ad))])
      await this.siradakiler.ekle({ klasor, proje, ad, tarih: p.tarih, kaynak, boyut: k.boyut, kaynakTarihi: k.tarih })
    } catch {
      return // günlük karşılaştırma bulur
    }
    void this.sirayla(async () => {
      const yer = await this.yeriOku()
      await this.siradakileriKopyala(yer === null ? null : await this.yedek(yer))
    })
  }

  private readonly projedeki = (proje: string, ad: string): string => join(this.o.agYolu, 'projeler', proje, 'dokumanlar', ad)

  private async yedek({ yol }: YedekYeri): Promise<DokumanYedegi> {
    const klasor = await ikinciYerKlasoru(this.o.agYolu, yol)
    if (this.dokumanYedegi?.yer !== yol) this.dokumanYedegi = { yer: yol, y: new DokumanYedegi(this.o.agYolu, klasor, { simdi: this.simdi, devam: this.yerdeyken(yol) }) }
    return this.dokumanYedegi.y
  }

  private async kopyala(yer: YedekYeri, ustlen: boolean): Promise<void> {
    const kok = this.o.agYolu
    const y = await this.yedek(yer)
    await this.siradakileriKopyala(y)
    const simdi = this.simdi()
    const bugun = yerelGun(simdi)
    const eski = (t: number): boolean => Math.abs(simdi.getTime() - t) >= YEDEK_BAKMA_ARALIGI_MS
    if (!ustlen) {
      const gunluk = (await yedekleriListele(kok)).find((x) => x.gecerli && x.gun === bugun)
      if (gunluk === undefined || !eski(Date.parse(gunluk.tarih!))) return
    }
    await gunlukYedegiKopyala(kok, await ikinciYerKlasoru(kok, yer.yol), { simdi, devam: this.yerdeyken(yer.yol) }).catch(() => undefined)
    if ((await sonDokumanYedegi(kok, yer.yol))?.gun === bugun || !(ustlen || eski(await y.sonYazma()))) return
    await y.tamamla(yer.yol, () => this.siradakileriKopyala(y))
  }

  // y null: yer seçilmemiş; sıra boşalır (1).
  private async siradakileriKopyala(y: DokumanYedegi | null): Promise<void> {
    for (const d of await this.siradakiler.bekleyenler(this.ayar.kimlikler())) {
      if (y === null || (await this.siradakiniKopyala(y, d).catch(() => false))) await this.siradakiler.cikar(d)
    }
  }

  // Sıradan çıkacaksa true: kopyalandı, kopyası zaten var, kaynak ya da projedeki dosya artık aynı değil. Aynı değilse kaynaktan
  // kopyalanmaz; projedekini günlük karşılaştırma alır.
  private async siradakiniKopyala(y: DokumanYedegi, d: SiradakiDokuman): Promise<boolean> {
    const p = await dosyaHali(this.projedeki(d.proje, d.ad)).catch(() => null)
    if (p === null) return (await klasorListesi(this.o.agYolu, ['projeler', d.proje, 'dokumanlar'], { kesin: true }))?.includes(d.ad) === false
    if (!ayniHal(p, d) && !(buyukDosya(d.boyut) && p.boyut === d.boyut)) return true
    if (kopyasiVar((await y.kopyalar(d.proje)).get(d.ad), p)) return true
    if (!ayniHal(await dosyaHali(d.kaynak), { boyut: d.boyut, tarih: d.kaynakTarihi })) return true
    await yazmaIzni(this.o.agYolu, { devam: this.devam })
    await y.kopyala(d.proje, d.ad, d.kaynak, p)
    return true
  }
}
