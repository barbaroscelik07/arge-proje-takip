import { open, rm, stat } from 'node:fs/promises'
import { isAbsolute, join, relative, sep } from 'node:path'
import { klasordekiProjeSayisi, klasorDogrula, ozetAlanlari, type MilestoneTanimi, type ProjeGorevleriVerisi, type ProjeOzeti } from '@arge/veri'
import type { DurumRaporuCiktisi, ProjeRaporuGirdisi } from '@arge/raporlar'
import type { RaporDurumu, RaporIstegi } from '../kopru'
import { durumRaporuKapsami, raporAdi } from '../raporAdi'
import { canliListe, yerelOzetler } from './canliOzet'
import type { OtomatikKayit } from './otomatikKayit'
import { sonTanim } from './projeKartiVerisi'
import { projeVerileri, projeVerileriniHizliOku, yerelTanim } from './projelerEkraniVerisi'
import { durumKaynaklari, kaynakOkuyucu } from './raporKaynaklari'
import type { TercihDeposu } from './tercihler'
import { kapanisBasladi, type VeriOrtami } from './veriIsleyicileri'

// F4-12: Rapor alma (TASARIM.md "Raporlar › Ortak kurallar" 3–7, 11). Raporları @arge/raporlar üretir; burada proje verileri
// okunur, dosya yazılır ve sonuç tutulur. Ortak klasöre hiçbir şey yazılmaz. Sonuç, ekran baştan yüklense de kalır.

// Windows'un işlevleri (Electron'dan verilir; testte taklit).
export interface RaporSistemi {
  belgeler: () => string // Belgeler klasörü
  klasorSec: (baslangic: string) => Promise<string | null>
  ac: (yol: string) => Promise<unknown> // dosyayı ya da klasörü açar
  pdfYap: (rapor: DurumRaporuCiktisi) => Promise<Uint8Array>
  kaynakKlasoru: string
}

// Raporun alındığı ortak klasör.
export interface RaporKaynagi {
  o: VeriOrtami
  oto: OtomatikKayit
  kimlikler: () => readonly string[] // ortak klasörün kimlikleri
  agYok: () => boolean // ortak klasöre ulaşılamıyor: bu bilgisayardaki son bilgiler kullanılır
  aktariliyor: (proje: string) => boolean // Excel'den aktarımı yazılıyor
}

// Ortak klasöre ulaşılıp ulaşılamadığına bakarken en fazla beklenen: bir proje okunamadığında ve ulaşılamazken sonraki her projede.
const YOKLAMA_MS = { okunamayinca: 10_000, ulasilamazken: 1_000 }

// Kullanıcıya yazılacak neden.
class RaporHatasi extends Error {}
const YAZMA_NEDENLERI: Readonly<Record<string, string>> = {
  EACCES: 'Klasöre yazılamıyor.',
  EPERM: 'Klasöre yazılamıyor.',
  EROFS: 'Klasöre yazılamıyor.',
  ENOENT: 'Klasör bulunamadı.',
  ENOSPC: 'Diskte yer yok.'
}

interface Proje {
  kimlik: string
  ad: string
}
type OkunanProje = Proje & { veriler: Record<string, unknown>; tanim: MilestoneTanimi | null; yerelden: boolean } // yerelden: bu bilgisayardaki kopyadan

const metin = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')
const iki = (n: number): string => String(n).padStart(2, '0')
const gunu = (t: Date): string => `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`

// F4-45: Raporu bu bilgisayardaki kopyadan yazılan projeler, sonuç satırında ("Raporlar › Ortak kurallar" 7). hepsi: raporu istenen
// bütün projeler böyle yazıldı. Tek projede adı yazar.
export function yerelKopyaYazisi(adlar: readonly string[], hepsi: boolean): string | undefined {
  if (adlar.length === 0) return undefined
  const [ilk, son] = adlar.length > 5 ? [adlar.slice(0, 5), `${adlar.length - 5} proje daha`] : [adlar.slice(0, -1), adlar.at(-1)!]
  const kim = hepsi && adlar.length > 1 ? 'Bütün projeler' : ilk.length === 0 ? son : `${ilk.join(', ')} ve ${son}`
  return `Ağa ulaşılamadı. ${kim} bu bilgisayardaki son bilgilerle hazırlandı.`
}

// Var olan dosyanın üzerine yazılmaz: aynı ad varsa sona "(2)" eklenir. Yazılamayan dosya yarım bırakılmaz. Dosyanın adı döner.
export async function yeniDosyaYaz(klasor: string, ad: string, uzanti: string, icerik: Uint8Array): Promise<string> {
  for (let n = 1; ; n++) {
    const dosya = `${ad}${n === 1 ? '' : ` (${n})`}${uzanti}`
    let acik: Awaited<ReturnType<typeof open>>
    try {
      acik = await open(join(klasor, dosya), 'wx')
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'EEXIST') continue
      throw e
    }
    try {
      await acik.writeFile(icerik)
      await acik.close()
      return dosya
    } catch (e) {
      await acik.close().catch(() => undefined)
      await rm(join(klasor, dosya), { force: true }).catch(() => undefined)
      throw e
    }
  }
}

export class RaporIsi {
  private sonuc: RaporDurumu | null = null
  private suruyor = false
  private yazma: Promise<unknown> = Promise.resolve()
  private secilen: string | null = null // açık pencerede seçilen klasör
  private son: { klasor: string; dosya: string | null } | null = null // sonuç satırının düğmeleri için

  constructor(
    private readonly tercihler: Pick<TercihDeposu, 'oku' | 'yaz'>,
    private readonly sistem: RaporSistemi,
    private readonly degisti: () => void = () => undefined
  ) {}

  durum(): RaporDurumu | null {
    return this.sonuc
  }

  // Pencere açılırken: son kullanılan klasör, yoksa (silinmiş de olabilir) Belgeler.
  async klasor(): Promise<string> {
    const son = (await this.tercihler.oku()).raporKlasoru
    this.secilen = son !== undefined && (await stat(son).then((s) => s.isDirectory(), () => false)) ? son : this.sistem.belgeler()
    return this.goster()
  }

  async klasorSec(): Promise<string> {
    const yeni = await this.sistem.klasorSec(this.secilen ?? this.sistem.belgeler())
    if (yeni !== null) this.secilen = yeni
    return this.goster()
  }

  // Pencerede görünen hali, ör. "Belgeler › Raporlar".
  private goster(): string {
    const klasor = this.secilen ?? this.sistem.belgeler()
    const ic = relative(this.sistem.belgeler(), klasor)
    return ic.startsWith('..') || isAbsolute(ic) ? klasor : ['Belgeler', ...ic.split(sep).filter((x) => x !== '')].join(' › ')
  }

  // false: rapor zaten hazırlanıyor ya da raporu alınacak proje yok.
  async al(k: RaporKaynagi, istek: RaporIstegi): Promise<boolean> {
    if (this.suruyor) return false
    this.suruyor = true
    try {
      const liste = canliListe(k.o, k.oto, await yerelOzetler(k.o.yerelKok)).map(({ kimlik, ozet }) => {
        const z = ozet as Partial<ProjeOzeti> | null
        return { kimlik, ad: metin(z?.urun_adi) || kimlik, copte: metin(z?.copte) !== '' }
      })
      // Çöpteki proje hiç girmez; pencere açıkken çöpe taşınan da.
      const projeler = liste.filter((p) => !p.copte && (istek.kapsam === 'butun' || istek.projeler.includes(p.kimlik)))
      if (projeler.length === 0) return false
      const klasor = this.secilen ?? this.sistem.belgeler()
      this.son = { klasor, dosya: null }
      this.ilerle({ durum: 'hazirlaniyor', sira: 1, toplam: istek.rapor === 'durum' ? 1 : projeler.length })
      void this.tercihler.yaz({ raporKlasoru: klasor }).catch(() => undefined)
      void this.hazirla(k, istek, projeler, klasor).finally(() => (this.suruyor = false))
      return true
    } finally {
      if (this.sonuc?.durum !== 'hazirlaniyor') this.suruyor = false
    }
  }

  dosyaAc(): Promise<unknown> {
    return this.son?.dosya == null ? Promise.resolve() : this.sistem.ac(join(this.son.klasor, this.son.dosya))
  }
  klasorAc(): Promise<unknown> {
    return this.son === null ? Promise.resolve() : this.sistem.ac(this.son.klasor)
  }
  kapat(): void {
    if (this.sonuc?.durum === 'bitti') this.ilerle(null)
  }

  // Kapanışta: yazılmakta olan dosya bitsin. Kapanış başladıktan sonra yeni dosya açılmaz.
  bitti(): Promise<unknown> {
    return this.yazma
  }

  private ilerle(d: RaporDurumu | null): void {
    this.sonuc = d
    this.degisti()
  }

  private async hazirla(k: RaporKaynagi, istek: RaporIstegi, projeler: readonly Proje[], klasor: string): Promise<void> {
    const alinamayanlar: { ad: string; neden: string }[] = []
    const yazilan: string[] = []
    const yereldenYazilan: string[] = []
    const oku = this.okuyucu(k)
    const simdi = k.o.simdi?.() ?? new Date()
    const dene = async <T>(ad: string, is: () => Promise<T>): Promise<T | undefined> => {
      try {
        await new Promise((r) => setImmediate(r)) // ekranın istekleri araya girebilsin
        return await is()
      } catch (e) {
        alinamayanlar.push({ ad, neden: e instanceof RaporHatasi ? e.message : 'Rapor hazırlanamadı.' })
        return undefined
      }
    }
    const yaz = async (neyin: string, icerik: Uint8Array, icindekiler: readonly OkunanProje[]): Promise<void> => {
      surduruluyorMu(k)
      const { ad, uzanti } = raporAdi(istek.rapor, neyin, gunu(simdi))
      const is = yeniDosyaYaz(klasor, ad, uzanti, icerik)
      this.yazma = is.catch(() => undefined)
      try {
        yazilan.push(await is)
        yereldenYazilan.push(...icindekiler.filter((p) => p.yerelden).map((p) => p.ad))
      } catch (e) {
        throw new RaporHatasi(YAZMA_NEDENLERI[(e as NodeJS.ErrnoException).code ?? ''] ?? 'Dosya yazılamadı.')
      }
    }

    // Rapor üreticisi yalnızca rapor alınınca yüklenir.
    const uretici = await dene('Rapor', () => import('@arge/raporlar'))
    const kaynak = kaynakOkuyucu(this.sistem.kaynakKlasoru)
    if (uretici !== undefined && istek.rapor === 'durum') {
      const okunanlar: OkunanProje[] = []
      for (const p of projeler) {
        const s = await dene(p.ad, () => oku(p))
        if (s !== undefined) okunanlar.push(s)
      }
      const kapsami = durumRaporuKapsami(okunanlar.map((p) => p.ad), istek.icerik)
      if (okunanlar.length > 0)
        await dene(kapsami, async () => {
          const rapor = uretici.durumRaporu(
            { projeler: okunanlar.map((p) => p.veriler), tanim: okunanlar.find((p) => p.tanim !== null)?.tanim ?? null, simdi, kapsam: istek.kapsam, icerik: istek.icerik === 'ozet' ? 'yalnizca-ozet' : 'ozet-ve-projeler' },
            await durumKaynaklari(kaynak)
          )
          await yaz(kapsami, await this.sistem.pdfYap(rapor), okunanlar)
        })
    } else if (uretici !== undefined) {
      for (const [i, p] of projeler.entries()) {
        this.ilerle({ durum: 'hazirlaniyor', sira: i + 1, toplam: projeler.length })
        await dene(p.ad, async () => {
          const s = await oku(p)
          if (istek.rapor === 'milestone') {
            if (s.tanim === null) throw new RaporHatasi('Milestone tanımı okunamadı.')
            return yaz(s.ad, uretici.milestoneRaporu(await kaynak('MILESTONE.xlsx'), { urunAdi: s.ad, tanim: s.tanim, gorevler: s.veriler.gorevler as Partial<ProjeGorevleriVerisi> | undefined, bugun: gunu(simdi) }), [s])
          }
          const girdi: ProjeRaporuGirdisi = { veriler: s.veriler, tanim: s.tanim, simdi, kimlik: { proje: s.kimlik, klasorler: k.kimlikler() } }
          return yaz(s.ad, await uretici.projeRaporu(girdi, { logoPng: await kaynak('arge_logo_1200.png') }), [s])
        })
      }
    }
    this.son = { klasor, dosya: yazilan.length === 1 ? yazilan[0] : null }
    const ekYazi = yerelKopyaYazisi(yereldenYazilan, yereldenYazilan.length === projeler.length)
    this.ilerle({ durum: 'bitti', hazir: yazilan.length, ...(yazilan.length === 1 ? { dosyaAdi: yazilan[0] } : {}), alinamayanlar, ...(ekYazi === undefined ? {} : { ekYazi }) })
  }

  // Projenin programdaki en son hali (kullanıcının henüz kaydedilmemiş değişikliği dahil). Yerel kopya eski olabilir: yalnızca ortak
  // klasöre gerçekten ulaşılamıyorsa kullanılır (DEN-216). Ulaşılıyorsa okunamayan proje bir kez daha denenir, yine okunamazsa
  // raporu alınmaz; öteki projeler etkilenmez. Ulaşılamadığı sürece projeler ağ beklenmeden okunur, her projede yeniden bakılır.
  private okuyucu(k: RaporKaynagi): (p: Proje) => Promise<OkunanProje> {
    let agYok = k.agYok()
    let yoklama: Promise<void> | null = null
    const yokla = async (sure: number): Promise<void> => {
      if (yoklama !== null) return // önceki yoklama hâlâ yanıt alamadı: yeniden beklenmez
      yoklama = agaUlasiliyor(k.o).then((var_) => void (agYok = !var_)).finally(() => (yoklama = null))
      let z: ReturnType<typeof setTimeout> | undefined
      await Promise.race([yoklama, new Promise((r) => (z = setTimeout(r, sure)))])
      clearTimeout(z)
    }
    const agdan = async (kimlik: string): Promise<{ v: Awaited<ReturnType<typeof projeVerileri>>; okundu: 'ağdan' | 'eksik' | 'okunamadı' }> => {
      let okundu: 'ağdan' | 'eksik' | 'okunamadı' = 'okunamadı'
      const v = await projeVerileri(k.o, kimlik, k.oto, (p) => {
        if (!p.yereldenOkundu && p.hata === undefined) okundu = Object.values(p.bolumler).some((b) => b.bozukDosyaVar) ? 'eksik' : 'ağdan'
      })
      return { v, okundu }
    }
    const oku = async (kimlik: string): Promise<Awaited<ReturnType<typeof projeVerileri>>> => {
      if (agYok) await yokla(YOKLAMA_MS.ulasilamazken)
      if (agYok) return projeVerileriniHizliOku(k.o, kimlik, k.oto, sonTanim(k.o))
      const ilk = await agdan(kimlik)
      if (ilk.okundu === 'ağdan') return ilk.v
      if (ilk.okundu === 'okunamadı') {
        agYok = true
        await yokla(YOKLAMA_MS.okunamayinca)
        if (agYok) return ilk.v
      }
      const { v, okundu } = await agdan(kimlik)
      return okundu === 'okunamadı' ? { hata: 'AGDAN_OKUNAMADI' } : v // bozuk dosya: program da önceki geçerli kaydı gösterir (D2)
    }
    return async ({ kimlik, ad }) => {
      surduruluyorMu(k)
      if (k.aktariliyor(kimlik)) throw new RaporHatasi("Projeye Excel'den aktarılıyor.")
      const v = await oku(kimlik)
      surduruluyorMu(k)
      if ('hata' in v || v.veriler.genel === undefined) throw new RaporHatasi('Proje okunamadı.')
      if (v.okunamayanVar) throw new RaporHatasi('Projenin bazı bilgileri okunamadı.')
      const tanim = v.tanim ?? (await yerelTanim(k.o, sonTanim(k.o)))
      return { kimlik, ad: metin(ozetAlanlari(v.veriler, tanim).urun_adi) || ad, veriler: v.veriler, tanim, yerelden: v.yerelden }
    }
  }
}

async function agaUlasiliyor(o: VeriOrtami): Promise<boolean> {
  try {
    await klasorDogrula(o.agYolu)
    await klasordekiProjeSayisi(o.agYolu) // projeler klasörünü listeler
    return true
  } catch {
    return false
  }
}

// Program kapanıyorsa ya da başka bir ortak klasöre geçtiyse (F4-16: yerel bilgiler artık öteki klasörün) iş sürdürülmez.
function surduruluyorMu(k: RaporKaynagi): void {
  if (kapanisBasladi(k.o)) throw new RaporHatasi('Program başka bir ortak klasöre geçti.')
}
