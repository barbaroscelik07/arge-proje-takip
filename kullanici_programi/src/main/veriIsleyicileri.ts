import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import {
  bekleyenEslesmeAnahtari,
  bellektekiBekleyenler,
  bekleyenEslesmeleri,
  bekleyenleriListele,
  bolumAdlari,
  bolumSemasi,
  bolumuOku,
  bolumuYereldenOku,
  cakismalariBul,
  farkliAlanlar,
  kayitYazVeyaBeklet,
  milestoneTanimiOku,
  ozetiGuncelle,
  PROJE_BOLUMLERI,
  projeNumarasi,
  projeOzetiUreticisi,
  VERI_SEMA_SURUMU,
  yeniProjeOlustur,
  type BolumOkumaSonucu,
  type Kayit
} from '@arge/veri'
import type { OzetOkuyucu } from './ozetOkuyucu'
import type { ProgramDurumuIzleyici } from './programDurumu'
import { KOPRU_KANALLARI, type OzetSatiri, type ArayuzBolumu, type ArayuzProje, type ArayuzYeniProjeSonucu, type KaydetIstegi, type KaydetSonucu, type KopruIslevi } from '../kopru'

// F2-21: Köprünün ana süreçteki karşılıkları. Veri katmanının okuma, kayıt, yeni proje ve özet işlevleri burada, ana
// süreçte çalışır; arayüz yalnızca sonuçları alır. Arayüzden gelen proje kimliği ve bölüm adı denetlenir (yol
// oluşturulmadan önce): yalnızca P-<no> biçimindeki kimlikler ve projenin bölümleri kabul edilir.
// - Okuma, yerel kopya üzerinden yapılır (F1-20). Ağ klasörüne ulaşılamıyorsa bölümler yerel kopyadan okunur.
// - Kayıt: bölüm programdan yeni şemalıysa yazılmaz, "güncelleme gerekiyor" döner (F1-13, D10). Kayıt numarası
//   dayanağın numarasından bir fazla, değişen alanlar dayanağa göre (F1-12) üretilir; kayıt ağa
//   yazılamazsa bekletilir (F1-21); bakım denetimi yapılır (F1-22). Ağa yazılınca projenin özeti yeniden üretilir
//   (TASARIM.md "Genel bakış ekranının okuma yöntemi" 3); özet yazılamazsa kayıt yine geçerlidir, özet sonraki
//   güncellik denetiminde düzelir (F1-19a).

export interface VeriOrtami {
  agYolu: string // ortak ağ klasörü
  yerelKok: string // C:\ARGE_Takip (testte geçici klasör)
  simdi?: () => Date
}

export const yerelKopyaKlasoru = (o: Pick<VeriOrtami, 'yerelKok'>): string => join(o.yerelKok, 'yerel_kopya')
export const bekleyenKlasoru = (o: VeriOrtami): string => join(o.yerelKok, 'bekleyen')

const hataKodu = (e: unknown): string => (e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata'
const projeKimligiGecerli = (kimlik: unknown): kimlik is string => typeof kimlik === 'string' && projeNumarasi(kimlik) !== null

function arayuzBolumu(s: BolumOkumaSonucu): ArayuzBolumu {
  return {
    esas: s.esas === null ? null : { ad: s.esas.ad, veri: s.esas.kayit.veri },
    cakismaVar: cakismalariBul(s).dalUclari.length > 0,
    bozukDosyaVar: s.bozukDosyaVar,
    sema: bolumSemasi(s)
  }
}

export async function projeOku(o: VeriOrtami, kimlik: string): Promise<ArayuzProje> {
  const sonuc: ArayuzProje = { kimlik, bolumler: {}, okunamayanBolumler: [], yereldenOkundu: false }
  if (!projeKimligiGecerli(kimlik)) return { ...sonuc, hata: 'GECERSIZ_PROJE' }
  const ag = join(o.agYolu, 'projeler', kimlik)
  const yerel = join(yerelKopyaKlasoru(o), 'projeler', kimlik)
  let adlar: string[]
  try {
    adlar = await readdir(ag)
  } catch (e) {
    try {
      adlar = await readdir(yerel)
      sonuc.yereldenOkundu = true
    } catch {
      return { ...sonuc, hata: hataKodu(e) }
    }
  }
  for (const bolum of bolumAdlari(adlar)) {
    try {
      sonuc.bolumler[bolum] = arayuzBolumu(sonuc.yereldenOkundu ? await bolumuOku(yerel, bolum) : await bolumuYereldenOku(ag, yerel, bolum))
    } catch {
      try {
        sonuc.bolumler[bolum] = arayuzBolumu(await bolumuOku(yerel, bolum)) // ağ bu arada koptu: yerel kopya
        sonuc.yereldenOkundu = true
      } catch {
        sonuc.okunamayanBolumler.push(bolum)
      }
    }
  }
  return sonuc
}

// Bölümü yerel kopya üzerinden okur; ağa ulaşılamıyorsa yerel kopyadan; o da okunamazsa null.
async function bolumuBul(o: VeriOrtami, kimlik: string, bolum: string): Promise<BolumOkumaSonucu | null> {
  const yerel = join(yerelKopyaKlasoru(o), 'projeler', kimlik)
  try {
    return await bolumuYereldenOku(join(o.agYolu, 'projeler', kimlik), yerel, bolum)
  } catch {
    return bolumuOku(yerel, bolum).catch(() => null)
  }
}

// Dayanak kaydı: ağdaki (yerel kopyadaki) kayıtlarda, yoksa bellekte bekleyen kayıtlarda (F2-23a), yoksa bekleyen
// kayıtlarda, yoksa ağa gönderilmiş bekleyen kayıtların eşleşmelerinde (eski ad → ağdaki ad) aranır. Bu sırayla
// okununca geçiş aradaki herhangi bir anda olursa da eski ad birinde görülür (KARARLAR 21.12.2026 10:38).
async function dayanakKaydi(o: VeriOrtami, kimlik: string, bolum: string, dayanak: string, s: BolumOkumaSonucu | null): Promise<Kayit | null> {
  const k = s?.kayitlar.get(dayanak)?.kayit
  if (k !== undefined) return k
  const hedef = `projeler/${kimlik}`
  // F2-23a: Okuma sırası bellek → bekleyen listesi → eşleşmeler (veri katmanıyla aynı; geçişte ad kaybolmaz).
  const m = bellektekiBekleyenler(bekleyenKlasoru(o)).find((x) => x.hedef === hedef && x.ad === dayanak)
  if (m !== undefined) return m.kayit
  const b = (await bekleyenleriListele(bekleyenKlasoru(o))).bekleyenler.find((x) => x.hedef === hedef && x.ad === dayanak)
  if (b !== undefined) return b.kayit
  const agAdi = (await bekleyenEslesmeleri(bekleyenKlasoru(o))).get(bekleyenEslesmeAnahtari(hedef, dayanak))
  if (agAdi === undefined) return null
  return s?.kayitlar.get(agAdi)?.kayit ?? (await bolumuBul(o, kimlik, bolum))?.kayitlar.get(agAdi)?.kayit ?? null
}

export async function ozetiYenile(o: VeriOrtami, kimlik: string): Promise<void> {
  try {
    const tanim = await milestoneTanimiOku(o.agYolu)
    await ozetiGuncelle(join(o.agYolu, 'ozetler'), join(o.agYolu, 'projeler', kimlik), kimlik, projeOzetiUreticisi(tanim), { bakimKoku: o.agYolu, tarih: o.simdi?.() })
  } catch {
    // özet yazılamadı: kayıt geçerli; özet sonraki güncellik denetiminde yeniden üretilir (F1-19a)
  }
}

export async function kaydet(o: VeriOrtami, istek: KaydetIstegi): Promise<KaydetSonucu> {
  if (!projeKimligiGecerli(istek?.kimlik)) return { durum: 'geçersiz istek', hata: 'GECERSIZ_PROJE' }
  if (!(PROJE_BOLUMLERI as readonly string[]).includes(istek.bolum)) return { durum: 'geçersiz istek', hata: 'GECERSIZ_BOLUM' }
  const s = await bolumuBul(o, istek.kimlik, istek.bolum)
  // D10: Bölüm programdan yeni şemalıysa eski şemayla hiçbir yere (ne ağa ne bekleyen\ klasörüne) yazılmaz.
  const sema = s === null ? 0 : bolumSemasi(s)
  if (sema > VERI_SEMA_SURUMU) return { durum: 'güncelleme gerekiyor', bolum: istek.bolum, bolumSemasi: sema, programSemasi: VERI_SEMA_SURUMU }
  let onceki: Kayit | null = null
  if (istek.dayanak !== null) {
    onceki = await dayanakKaydi(o, istek.kimlik, istek.bolum, istek.dayanak, s)
    if (onceki === null) return { durum: 'geçersiz istek', hata: 'DAYANAK_BULUNAMADI' }
  }
  const kayit: Kayit = {
    sema: VERI_SEMA_SURUMU,
    bolum: istek.bolum,
    n: (onceki?.n ?? 0) + 1,
    dayanak: istek.dayanak === null ? [] : [istek.dayanak],
    tarih: (o.simdi?.() ?? new Date()).toISOString(),
    veri: istek.veri,
    degisenAlanlar: onceki === null ? [] : farkliAlanlar(onceki.veri, istek.veri)
  }
  let sonuc: KaydetSonucu
  try {
    sonuc = await kayitYazVeyaBeklet(o.agYolu, `projeler/${istek.kimlik}`, kayit, bekleyenKlasoru(o), { bakimKoku: o.agYolu })
  } catch (e) {
    const kod = (e as NodeJS.ErrnoException).code
    if (kod === undefined) throw e
    return { durum: 'kaydedilemedi', hata: kod } // F2-23: kayıt ne ağa ne bekleyen\ klasörüne yazılabildi
  }
  if (sonuc.durum === 'yazıldı') await ozetiYenile(o, istek.kimlik)
  return sonuc
}

export async function yeniProje(o: VeriOrtami): Promise<ArayuzYeniProjeSonucu> {
  const sonuc = await yeniProjeOlustur(o.agYolu, { bakimKoku: o.agYolu, tarih: o.simdi?.() })
  if (sonuc.durum === 'oluşturuldu') await ozetiYenile(o, sonuc.kimlik)
  return sonuc
}

export type Isleyici = (...argumanlar: any[]) => Promise<unknown>

// Köprü işlevlerinin ana süreçteki karşılıkları (baglantiDurumu ana süreçte ayrıca kaydedilir). F2-22: özetler ve
// açılan projenin denetimi özet okuyucusundan (verilmişse).
// F2-23: Program durumu izleyicisi verilmişse okunan projeler ve kaydedilemeyen kayıtlar ona bildirilir.
export function veriIsleyicileri(o: VeriOrtami, okuyucu?: OzetOkuyucu, izleyici?: ProgramDurumuIzleyici): Partial<Record<KopruIslevi, Isleyici>> {
  return {
    ...(okuyucu === undefined ? {} : { ozetler: () => okuyucu.yereldenListe(), projeAcildi: (kimlik: string) => okuyucu.projeyiDenetle(kimlik) }),
    ...(izleyici === undefined ? {} : { programDurumu: async () => izleyici.durum() }),
    projeOku: async (kimlik: string) => {
      const p = await projeOku(o, kimlik)
      izleyici?.projeOkundu(p)
      return p
    },
    kaydet: async (istek: KaydetIstegi) => {
      const s = await kaydet(o, istek)
      if (s.durum === 'bellekte') izleyici?.kayitBellekte(s.hata) // F2-23a: bellekte bekliyor
      if (s.durum === 'kaydedilemedi') izleyici?.kayitSaklanamadi(s.hata)
      if (s.durum === 'yazıldı' || s.durum === 'bekliyor') izleyici?.kayitYazildi()
      if (s.durum === 'güncelleme gerekiyor') izleyici?.guncellemeGerekiyorGoruldu()
      return s
    },
    yeniProje: () => yeniProje(o)
  }
}

// Karşılıkları köprünün kanallarına kaydeder (ipcMain.handle). Arayüzden gelen olay nesnesi işlevlere geçirilmez.
export interface IpcKaydi {
  handle: (kanal: string, isleyici: (olay: any, ...argumanlar: any[]) => unknown) => void
}

export function kanallariKaydet(ipc: IpcKaydi, isleyiciler: Partial<Record<KopruIslevi, Isleyici>>): void {
  for (const [ad, f] of Object.entries(isleyiciler) as [KopruIslevi, Isleyici][]) ipc.handle(KOPRU_KANALLARI[ad], (_olay, ...a) => f(...a))
}

// Ağ yolu bilinmiyorsa (bağlantı ayarı yok ya da okunamadı) köprünün veri işlevleri iş yapmadan bunu bildirir.
export function baglantisizIsleyiciler(): Partial<Record<KopruIslevi, Isleyici>> {
  const hata = { durum: 'geçersiz istek' as const, hata: 'BAGLANTI_YOK' }
  return {
    ozetler: async (): Promise<OzetSatiri[]> => [],
    projeAcildi: async (): Promise<void> => undefined,
    projeOku: async (kimlik: string): Promise<ArayuzProje> => ({ kimlik, bolumler: {}, okunamayanBolumler: [], yereldenOkundu: false, hata: 'BAGLANTI_YOK' }),
    kaydet: async (): Promise<KaydetSonucu> => hata,
    yeniProje: async (): Promise<ArayuzYeniProjeSonucu> => hata
  }
}
