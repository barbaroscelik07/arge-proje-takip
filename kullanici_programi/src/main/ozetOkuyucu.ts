import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { guncelOzetiOku, klasorListesi, milestoneTanimKaydiniOku, projeNumarasi, projeOzetiUreticisi, yerelKopyayaEkle, yerelKopyayiEsitle, type EsitlemeAyarlari, type EsitlemeSonucu, type YeniOzet } from '@arge/veri'
import type { OzetSatiri, ProgramDurumu } from '../kopru'
import { yerelOzetler } from './canliOzet'
import { ozetAyarlari, yazmaIsi, yeniYazilanlar, yerelKopyaKlasoru, type VeriOrtami } from './veriIsleyicileri'

// F2-22: Özetlerin okunması (TASARIM.md "Genel bakış ekranının okuma yöntemi").
// 1. Açılış: liste bilgisayardaki yerel özet kopyasından hemen verilir; ağ beklenmez (yereldenListe).
// 2. Düzenli yenileme (varsayılan 15 sn): ozetler\ klasörünün tek listesi alınır, yalnızca yeni adlı özet dosyaları
//    okunur (yerelKopyayiEsitle, F1-20); proje klasörlerinin listesi alınmaz.
// 3. Güncellik denetimi (F1-19a): program açılınca bir kez, arkada ve projeler tek tek sırayla; ayrıca kullanıcının
//    açtığı proje için hemen. Liste bu denetimi beklemez; düzeltilen özet geldiğinde "değişti" bildirilir.
// F2-16f: Bakım açıkken özet yazılmadığı için, program açıkken bakım bitince denetim bir kez daha yapılır. Denetim özet
// yazabildiği için kapanış işaretinden geçer (yazmaIsi): kapanış başladıktan sonra yeni özet yazılmaz; yazılmakta
// olan özet beklenir, yalnızca okuyan denetim beklenmez (F2-63).

export const OZET_YENILEME_ARALIGI_MS = 15_000

// Yerel kopyadaki özetler (ağa ve bağlantı ayarına bakılmaz; yalnızca bilgisayardaki klasör). Yerel kopya henüz yoksa
// boş liste.
export async function yerelOzetListesi(yerelKok: string): Promise<OzetSatiri[]> {
  return (await yerelOzetler(yerelKok)).map(({ kaynaklar: _, ...s }) => s)
}

type OzetDenetimi = { yenidenUretildi: boolean; guncel?: boolean }

export interface OzetOkuyucuAyarlari {
  once?: () => Promise<boolean> // F4-16: ağ hâlâ aynı ortak klasör mü; değilse yenilenmez
  degisti?: () => void // liste değişti (arayüze bildirilir)
  yenilendi?: () => void // F2-26: ozetler\ klasörü ağdan başarıyla yenilendi
  guncelOku?: (kimlik: string) => Promise<OzetDenetimi> // testte değiştirilebilir (F1-19a denetimi)
  esitle?: (ag: string, yerel: string, ayar?: EsitlemeAyarlari) => Promise<EsitlemeSonucu> // testte değiştirilebilir
}

export class OzetOkuyucu {
  private readonly agOzetler: string
  private readonly yerelOzetler: string
  private zamanlayici: ReturnType<typeof setInterval> | null = null
  private bakimVardi = false
  private readonly yazilamayanlar = new Map<string, string>() // proje → yalnızca yerelde duran ilk özetin adı
  private yenileniyor: Promise<OzetSatiri[]> | null = null

  constructor(
    private readonly o: VeriOrtami,
    private readonly ayar: OzetOkuyucuAyarlari = {}
  ) {
    this.agOzetler = join(o.agYolu, 'ozetler')
    this.yerelOzetler = join(yerelKopyaKlasoru(o), 'ozetler')
  }

  // Yerel kopyadaki özetler (ağa bakılmaz). Yerel kopya henüz yoksa boş liste.
  yereldenListe(): Promise<OzetSatiri[]> {
    return yerelOzetListesi(this.o.yerelKok)
  }

  // ozetler\ klasörünün tek listesiyle yerel kopyayı eşitler (yalnızca yeni adlı dosyalar okunur); sonra yerel listeyi
  // döndürür. Ağa ulaşılamazsa yerel liste döner. Bir şey değiştiyse "değişti" bildirilir. Aynı anda tek yenileme çalışır.
  yenile(): Promise<OzetSatiri[]> {
    this.yenileniyor ??= (async () => {
      if (this.ayar.once !== undefined && !(await this.ayar.once().catch(() => false))) return this.yereldenListe()
      try {
        await this.yazilamayanlariYaz()
        const e = await (this.ayar.esitle ?? yerelKopyayiEsitle)(this.agOzetler, this.yerelOzetler, { yeniYazilanlar: yeniYazilanlar(this.o, 'ozetler') })
        this.ayar.yenilendi?.()
        if (e.agdanOkunanlar.length > 0 || e.silinenler.length > 0) this.ayar.degisti?.()
      } catch {
        // Ağa ulaşılamadı ya da yerel kopya yazılamadı: liste yerel kopyadan. F2-53: Yeni kurulumda ozetler\ klasörü ilk
        // projeyle açılır; o zamana kadar ortak klasörün listesinde bu klasörün olmadığının görülmesi de yenilemedir.
        if ((await klasorListesi(this.o.agYolu, ['ozetler'], { kesin: true }).catch(() => undefined)) === null) this.ayar.yenilendi?.()
      }
      return this.yereldenListe()
    })().finally(() => {
      this.yenileniyor = null
    })
    return this.yenileniyor
  }

  // F2-28, F2-48: Yeni projenin az önce ağa yazılmış özeti listeye hemen eklenir. Ağın listesi yeni dosyayı geç gösterse de
  // satır yerinde kalır (yeniYazilanlar).
  // Özet ağa yazılamadıysa (BT-042) satır yine görünür; her yenilemede özet proje dosyalarından yeniden üretilmeye
  // çalışılır, üretilince yerine ağdaki geçer.
  async ozetEklendi({ ad, kayit, agda }: YeniOzet): Promise<void> {
    yeniYazilanlar(this.o, 'ozetler').add(ad)
    if (!agda) this.yazilamayanlar.set(kayit.bolum, ad)
    if (await yerelKopyayaEkle(this.yerelOzetler, ad, kayit)) this.ayar.degisti?.()
    else void this.yenile() // yerel diske yazılamadı
  }

  private async yazilamayanlariYaz(): Promise<void> {
    for (const [kimlik, ad] of [...this.yazilamayanlar]) {
      const s = await Promise.resolve(yazmaIsi(this.o, () => this.guncelOku(kimlik))).catch(() => null)
      if (s?.yenidenUretildi !== true && s?.guncel !== true) continue
      this.yazilamayanlar.delete(kimlik)
      yeniYazilanlar(this.o, 'ozetler').delete(ad)
    }
  }

  // F2-61: Bu programda bir değer değişti; liste yeniden okunur.
  listeDegisti(): void {
    this.ayar.degisti?.()
  }

  private guncelOku(kimlik: string): Promise<OzetDenetimi> {
    if (this.ayar.guncelOku !== undefined) return this.ayar.guncelOku(kimlik)
    return (async () => {
      const tanim = await milestoneTanimKaydiniOku(this.o.agYolu)
      return guncelOzetiOku(this.agOzetler, join(this.o.agYolu, 'projeler', kimlik), kimlik, projeOzetiUreticisi(tanim), ozetAyarlari(this.o, kimlik))
    })()
  }

  // Bir projenin özetinin güncelliği denetlenir; yeniden üretildiyse yerel kopya yenilenir.
  async projeyiDenetle(kimlik: string): Promise<void> {
    if (projeNumarasi(kimlik) === null) return
    try {
      if ((await yazmaIsi(this.o, () => this.guncelOku(kimlik), true))?.yenidenUretildi) await this.yenile()
    } catch {
      // denetlenemedi: özet olduğu gibi kalır, sonraki açılışta yeniden denenir
    }
  }

  // Açılış denetimi: projeler tek tek, sırayla denetlenir (projeler\ klasörünün tek listesi; alınamazsa yerel özetler).
  async acilisDenetimi(): Promise<void> {
    let kimlikler: string[]
    try {
      kimlikler = (await readdir(join(this.o.agYolu, 'projeler'))).filter((ad) => projeNumarasi(ad) !== null)
    } catch {
      kimlikler = (await this.yereldenListe()).map((s) => s.kimlik)
    }
    for (const kimlik of kimlikler.sort()) await this.projeyiDenetle(kimlik)
  }

  // F2-16f: Program durumunun bakım bilgisi. Bakım (ya da sistem\ klasörünün okunamaması; o sırada da ağa özet yazılmaz)
  // görülüp bittiyse açılış denetimi yeniden yapılır.
  bakimGoruldu(bakim: ProgramDurumu['bakim']): void {
    if (bakim !== 'kapalı') this.bakimVardi = true
    else if (this.bakimVardi) {
      this.bakimVardi = false
      void this.acilisDenetimi()
    }
  }

  // Açılışta: önce bir yenileme, sonra arkada açılış denetimi; düzenli yenileme başlar. Hiçbiri beklenmez.
  baslat(aralikMs = OZET_YENILEME_ARALIGI_MS): void {
    void this.yenile().then(() => this.acilisDenetimi())
    this.zamanlayici = setInterval(() => void this.yenile(), aralikMs)
  }

  durdur(): void {
    if (this.zamanlayici !== null) clearInterval(this.zamanlayici)
    this.zamanlayici = null
  }
}
