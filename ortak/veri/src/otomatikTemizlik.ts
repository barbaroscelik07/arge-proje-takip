import { unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { hataKodu, klasorListesi, listele, metinOku, silinirkenBekle } from './agIslemi'
import { bolumuOku, type BolumOkumaSonucu } from './bolumOkuma'
import { yazmaIzni, yerelGun, type YedekAyari, type YedekSonucu } from './gunlukYedek'
import { kayitAdiCoz, kayitIceriginiCoz, type Kayit } from './kayitDosyasi'
import { bolumAdlari } from './projeOkuma'
import { OZET_SEMA_SURUMU, ozetKaydiVerisiGecerli, sonKayitAdlari, type OzetKaynaklari } from './projeOzeti'
import { silinecekKayitlar, temizlikKurali } from './temizlik'

// F5-34: Eski kayıtların silinmesi (TASARIM.md "Otomatik temizlik" 1–7). Hangi kaydın silineceğine silinecekKayitlar (temizlik.ts) karar
// verir; bu dosya ne zaman ve nasıl silineceğini belirler. Yalnızca ozetler\ ve projeler\<proje>\ içindeki, bölümü tanınan kayıtlara
// bakılır. Silme yalnızca unlink'tir; hiçbir şey yazılmaz.
//
// Emin olunmayan yerde silinmez:
// - O günün yedeği bu çalışmada tamamlanmış olmalıdır; "tamamlandı" kaydı ağdan yeniden okunur.
// - Bilgisayarın saati, özetlerdeki en yeni tarihten SAAT_FARKI_GUNU günden fazla ilerideyse o gün temizlik yoktur (özet, projedeki her
//   değişiklikte yeniden yazılır).
// - Liste eksikse bölüm atlanır: projenin özeti, bölümün görünenden yeni bir kaydını gösteriyorsa ya da bir kaydın dayanağı listede
//   yokken klasörde duruyorsa. Bir kayıt okunamazsa da atlanır: bozuk değildir, sonra okununca zincirden kopuk görünürdü.
// - Silme en eskiden başlar; bir dosya silinemezse bölüm orada bırakılır. Atlanıp sürdürülseydi o kayıt zincirden kopar, ekranda yanlış
//   çakışma sorusu çıkardı.
// - Her dosyadan önce liste yenilenir: bu arada silinecek bir kayda dayanan yeni bir kayıt (eski dayanaklı dal) geldiyse bölüm baştan
//   değerlendirilir. Kalacak kayıtlara dayanan yeni kayıt (kullanıcılar çalışırken) silmeyi durdurmaz.
export const GUNLUK_SILME_SINIRI = 2_000
export const SILME_ARASI_MS = 50
export const SAAT_FARKI_GUNU = 2
const DEGERLENDIRME_SAYISI = 3

export interface OtomatikTemizlikAyari extends Omit<YedekAyari, 'parcaSiniri'> {
  sinir?: number // testte değiştirilebilir
  arasiMs?: number // testte değiştirilebilir
}

export interface OtomatikTemizlikSonucu {
  silinenler: string[] // köke göre yollar, / ile
  atlananlar: { yer: string; neden: string }[]
  durdu?: string // temizlik hiç yapılmadı ya da yarıda bırakıldı
}

const dur = (neden: string): Error => Object.assign(new Error(neden), { code: neden, durdur: true })
const durdurur = (e: unknown): boolean => (e as { durdur?: boolean }).durdur === true
const nosu = (ad: string): number => kayitAdiCoz(ad)!.n

// Hata fırlatmaz. yedek: bu çalışmada alınan günlük yedeğin sonucu.
export async function otomatikTemizlik(kok: string, yedek: YedekSonucu, ayar: OtomatikTemizlikAyari): Promise<OtomatikTemizlikSonucu> {
  const t = new Temizlik(kok, ayar)
  try {
    await t.calis(yedek)
  } catch (e) {
    t.sonuc.durdu = hataKodu(e)
  }
  return t.sonuc
}

class Temizlik {
  readonly sonuc: OtomatikTemizlikSonucu = { silinenler: [], atlananlar: [] }

  constructor(
    private readonly kok: string,
    private readonly ayar: OtomatikTemizlikAyari
  ) {}

  async calis(yedek: YedekSonucu): Promise<void> {
    if (!(await this.yedekTamam(yedek))) throw dur('YEDEK_YOK')
    const adlar = (await klasorListesi(this.kok, ['ozetler'], { kesin: true })) ?? []
    const projeler = bolumAdlari(adlar).filter((b) => temizlikKurali('ozetler', b) !== null)
    const sonlar = sonKayitAdlari(adlar)
    const kaynaklar = new Map<string, OzetKaynaklari>()
    let enYeni = -Infinity
    for (const kimlik of projeler) {
      const kayit = await this.oku(['ozetler'], sonlar[kimlik]).catch(() => null)
      if (kayit === null) continue
      enYeni = Math.max(enYeni, Date.parse(kayit.tarih))
      if (ozetKaydiVerisiGecerli(kayit.veri)) kaynaklar.set(kimlik, kayit.veri.kaynaklar)
    }
    if (this.ayar.simdi.getTime() - enYeni > SAAT_FARKI_GUNU * 86_400_000) throw dur('SAAT')

    for (const kimlik of projeler) await this.bolum('ozetler', ['ozetler'], adlar, kimlik, null)
    for (const kimlik of projeler) {
      const k = kaynaklar.get(kimlik)
      const yol = ['projeler', kimlik]
      if (k === undefined) {
        this.atla(yol, 'OZET_YOK') // klasör listesinin eksik olup olmadığı anlaşılamaz
        continue
      }
      let dosyalar: string[]
      try {
        dosyalar = await listele(join(this.kok, ...yol))
      } catch (e) {
        this.atla(yol, hataKodu(e))
        continue
      }
      for (const bolum of bolumAdlari(dosyalar)) await this.bolum('projeler', yol, dosyalar, bolum, k[bolum] ?? null)
    }
  }

  private atla(yol: readonly string[], neden: string): void {
    this.sonuc.atlananlar.push({ yer: yol.join('/'), neden })
  }

  private async yedekTamam(yedek: YedekSonucu): Promise<boolean> {
    if (yedek.durum !== 'tamamlandı' || kayitAdiCoz(yedek.kayit)?.bolum !== `yedek_${yerelGun(this.ayar.simdi)}`) return false
    const kayit = kayitIceriginiCoz<{ parcalar?: unknown }>(yedek.kayit, await metinOku(join(this.kok, 'yedekler', yedek.kayit)))
    return kayit !== null && Array.isArray(kayit.veri?.parcalar) && kayit.veri.parcalar.length > 0
  }

  // Kaydı bilgisayardaki kopyadan, yoksa ağdan okur; içeriği geçersizse null. Yalnızca ön bakış içindir.
  private async oku(yol: readonly string[], ad: string): Promise<Kayit | null> {
    const yerel = (await this.ayar.yereldenOku?.(yol, ad)) ?? null
    const kayit = yerel === null ? null : kayitIceriginiCoz(ad, yerel.toString('utf8'))
    return kayit ?? kayitIceriginiCoz(ad, await metinOku(join(this.kok, ...yol, ad)))
  }

  // Bölümün, bilgisayardaki kopyadan hali: çoğu gün hiçbir bölümde silinecek kayıt yoktur, ağ boşuna yorulmaz.
  private async onBakis(yol: readonly string[], adlar: readonly string[]): Promise<BolumOkumaSonucu> {
    const kayitlar = new Map<string, Kayit>()
    for (const ad of adlar) {
      const kayit = await this.oku(yol, ad).catch(() => null)
      if (kayit !== null) kayitlar.set(ad, kayit)
    }
    return bolumuOku('', kayitAdiCoz(adlar[0])!.bolum, [], kayitlar)
  }

  // enYeniAd: bölümün, projenin özetindeki son kaydı.
  private async bolum(tur: 'ozetler' | 'projeler', yol: readonly string[], klasorunAdlari: readonly string[], bolum: string, enYeniAd: string | null): Promise<void> {
    const kural = temizlikKurali(tur, bolum)
    if (kural === null) return
    const bolumun = (liste: readonly string[]): string[] => liste.filter((ad) => kayitAdiCoz(ad)?.bolum === bolum)
    const adlar = bolumun(klasorunAdlari)
    const enBuyukN = Math.max(...adlar.map(nosu))
    if (adlar.every((ad) => enBuyukN - nosu(ad) < kural.revizyon)) return
    const sec = (s: BolumOkumaSonucu) => silinecekKayitlar(s, kural, this.ayar.simdi, tur === 'ozetler' ? OZET_SEMA_SURUMU : undefined)
    const klasor = join(this.kok, ...yol)
    const yer = [...yol, bolum]
    try {
      const on = sec(await this.onBakis(yol, adlar))
      if (on.atlandi !== undefined) return this.atla(yer, on.atlandi)
      if (on.silinecekler.length === 0) return
      for (let i = 0; i < DEGERLENDIRME_SAYISI; i++) {
        const liste = bolumun(await listele(klasor))
        const { s, tam } = await this.agdanOku(klasor, bolum, liste)
        const { silinecekler, atlandi } = sec(s)
        if (atlandi !== undefined) return this.atla(yer, atlandi)
        if (silinecekler.length === 0) return
        if (s.esas!.kayit.n < (enYeniAd === null ? 0 : (kayitAdiCoz(enYeniAd)?.n ?? 0)) || !(await tam())) return this.atla(yer, 'EKSIK_LISTE')
        const bilinen = new Set(liste)
        const neden = await this.sil(klasor, yol, silinecekler, s.esas!.ad, bilinen, bolumun)
        if (neden === null) return
        if (neden !== 'YENI_KAYIT') return this.atla(yer, neden)
      }
      this.atla(yer, 'YENI_KAYIT')
    } catch (e) {
      if (durdurur(e)) throw e
      this.atla(yer, hataKodu(e))
    }
  }

  // Bölümün ağdaki hali. Dosyalar tek tek okunur: kullanıcının kayıtları birikmiş yüzlerce dosyanın okunmasını beklemesin. Bir dosya
  // okunamazsa hata fırlatılır (içeriği geçersiz olan kayıt bozuktur, sayılmaz). tam: listede olmayan dayanaklar klasörde de yok.
  private async agdanOku(klasor: string, bolum: string, liste: readonly string[]): Promise<{ s: BolumOkumaSonucu; tam: () => Promise<boolean> }> {
    const kayitlar = new Map<string, Kayit>()
    const bozuklar = new Set<string>()
    for (const ad of liste) {
      if (this.ayar.devam?.() === false) throw dur('KAPANIS')
      const metin = await this.varsaOku(join(klasor, ad))
      if (metin === null) continue // bu arada başka bir bilgisayar sildi
      const kayit = kayitIceriginiCoz(ad, metin)
      if (kayit === null) bozuklar.add(ad)
      else kayitlar.set(ad, kayit)
    }
    const s = await bolumuOku('', bolum, [], kayitlar)
    const tam = async (): Promise<boolean> => {
      for (const ad of s.eksikDayanaklar) if (!bozuklar.has(ad) && (await this.varsaOku(join(klasor, ad))) !== null) return false
      return true
    }
    return { s, tam }
  }

  private async varsaOku(dosya: string): Promise<string | null> {
    try {
      return await metinOku(dosya)
    } catch (e) {
      if (hataKodu(e) === 'ENOENT') return null
      throw e
    }
  }

  // Kayıtları sırayla siler. Döner: bittiyse null, bırakıldıysa nedeni.
  private async sil(klasor: string, yol: readonly string[], silinecekler: readonly string[], esas: string, bilinen: Set<string>, bolumun: (liste: readonly string[]) => string[]): Promise<string | null> {
    let yokDenen: string | null = null
    for (const ad of silinecekler) {
      if (this.sonuc.silinenler.length >= (this.ayar.sinir ?? GUNLUK_SILME_SINIRI)) throw dur('SINIR')
      await new Promise((r) => setTimeout(r, this.ayar.arasiMs ?? SILME_ARASI_MS))
      const [liste] = await Promise.all([listele(klasor).then(bolumun), this.izin()])
      for (const yeni of liste.filter((x) => !bilinen.has(x))) {
        const dayanak = kayitIceriginiCoz(yeni, await metinOku(join(klasor, yeni)))?.dayanak
        if (dayanak === undefined || dayanak.length === 0 || dayanak.some((d) => !bilinen.has(d) || silinecekler.includes(d))) return 'YENI_KAYIT'
        bilinen.add(yeni)
      }
      if (!liste.includes(esas)) return 'EKSIK_LISTE'
      if (yokDenen !== null && liste.includes(yokDenen)) return 'ENOENT' // silinmiş değil, ağ o an "yok" demiş
      yokDenen = null
      try {
        await silinirkenBekle(() => unlink(join(klasor, ad)))
        this.sonuc.silinenler.push([...yol, ad].join('/'))
      } catch (e) {
        if (hataKodu(e) !== 'ENOENT') return hataKodu(e)
        yokDenen = ad // başka bir bilgisayar önce silmiş olabilir; sonraki dosyadan önce listeye bakılır
      }
    }
    return null
  }

  // Bakım açıldıysa, program kapanıyorsa ya da yol başka bir ortak klasörü gösteriyorsa temizlik biter.
  private async izin(): Promise<void> {
    try {
      await yazmaIzni(this.kok, this.ayar)
    } catch (e) {
      throw dur(hataKodu(e))
    }
  }
}
