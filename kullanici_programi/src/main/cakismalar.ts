import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import {
  atalar,
  bolumAdlari,
  bolumuYereldenOku,
  cakismalariBul,
  gecmisBolumunuBirlestir,
  gecmisGirisleriUret,
  ortakDayanak,
  otomatikBirlestir,
  PROJE_BOLUMLERI,
  projeNumarasi,
  secimleBirlestir,
  semaDenetimi,
  type AyniAlanCakismasi,
  type BirlestirmeSonucu,
  type BolumOkumaSonucu
} from '@arge/veri'
import type { CakismaSorusu, CakismaYaniti, CakismaYanitSonucu } from '../kopru'
import { gecmisiKaydet, ozetiYenile, yerelKopyaKlasoru, type VeriOrtami } from './veriIsleyicileri'
import { yazilanKayitEkle, yazilanKayitlar } from './yazilanKayitlar'

// F2-25: Çakışma sorusu (TASARIM.md "Kilitsiz kayıt yöntemi" 5, "Çakışma sorusunun etiketleri"; BT-029).
// - Proje açılınca (cakismalariGetir) projenin her bölümündeki çakışmalar ele alınır. Geçmiş bölümleri birleşimle,
//   soru sormadan birleşir (F1-12). Diğer bölümlerde esas ile her dal ucu otomatik birleştirilmeye çalışılır; farklı
//   alanlar ve içeriği aynı iki dal sorusuz birleşir. Aynı alan iki dalda farklıysa kayıt yazılmaz, soru döner.
// - Ağ klasörüne ulaşılamıyorsa soru dönmez (birleşik kayıt yazılamaz); soru bir sonraki açılışta sorulur.
// - Değerin tarafı (alan başına; KARARLAR.md 22.12.2026 12:16): Her taraf için alanın o taraftaki değerini yazan kayıt
//   bulunur: uçtan ortak dayanağa doğru inilir; her kayıtta, dayanaklarından (birleştirme kaydının iki dayanağı da
//   izlenir; MIM-50) alanda aynı değeri taşıyana geçilir. Hiçbir dayanağı aynı değeri taşımayan kayıt değeri yazandır. Yalnızca bir taraftaki değeri bu bilgisayar yazdıysa o taraf
//   "sizin" taraftır; ikisini de ya da hiçbirini yazmadıysa tarafsızdır. Dalda bu bilgisayarın başka bir alanı yazan
//   kaydı olması yetmez (yazilanKayitlar.ts).
// - Yanıt (cakismaYanitla) her alan için seçimi taşır. Bölüm yeniden okunur; esas ve dal ucu değiştiyse ya da çakışan
//   alanlar artık aynı değilse hiçbir şey yazılmaz ("soru değişti"). Birleşik kayıt iki dayanak taşır; seçilmeyen
//   değerler geçmişe yazılır (F1-12). Kullanıcı seçmezse hiçbir şey yazılmaz, iki kayıt da kalır.

const GECMIS_BOLUMU = /^gecmis_\d+$/

function degerAl(veri: unknown, yol: string[]): unknown {
  let x = veri
  for (const k of yol) {
    if (typeof x !== 'object' || x === null || Array.isArray(x) || !Object.hasOwn(x, k)) return undefined
    x = (x as Record<string, unknown>)[k]
  }
  return x
}

// Alanın "uc" tarafındaki değerini yazan kayıt (ortak dayanaklar ve ataları "ortak" kümesinde).
function degeriYazan(s: BolumOkumaSonucu, uc: string, ortak: Set<string>, yol: string[]): string {
  const deger = degerAl(s.kayitlar.get(uc)!.kayit.veri, yol)
  let ad = uc
  for (;;) {
    const ust = s.kayitlar.get(ad)!.kayit.dayanak.find((d) => s.kayitlar.has(d) && !ortak.has(d) && isDeepStrictEqual(degerAl(s.kayitlar.get(d)!.kayit.veri, yol), deger))
    if (ust === undefined) return ad
    ad = ust
  }
}

function soru(kimlik: string, s: BolumOkumaSonucu, esas: string, dal: string, cakismalar: AyniAlanCakismasi[], yazilan: Set<string>): CakismaSorusu {
  const ortak = new Set<string>()
  for (const a of ortakDayanak(s, esas, dal).adaylar) for (const x of [a, ...atalar(s, a)]) ortak.add(x)
  const taraf = (yol: string[]): 'esas' | 'dal' | null => {
    const e = yazilan.has(degeriYazan(s, esas, ortak, yol))
    const d = yazilan.has(degeriYazan(s, dal, ortak, yol))
    return e === d ? null : e ? 'esas' : 'dal'
  }
  return {
    kimlik,
    bolum: s.bolum,
    esas,
    dal,
    zamanlar: { esas: s.kayitlar.get(esas)!.kayit.tarih, dal: s.kayitlar.get(dal)!.kayit.tarih },
    alanlar: cakismalar.map((c) => ({ alan: c.alan, esasDeger: c.esasDeger, dalDeger: c.dalDeger, sizinTaraf: taraf(c.yol), ...(c.tur === undefined ? {} : { tur: c.tur }) }))
  }
}

// Birleşik kayıt yazıldıktan sonra: geçmiş (seçilmeyen değerler dahil) ve özet.
async function birlestikten(o: VeriOrtami, kimlik: string, s: BolumOkumaSonucu, esas: string, r: Extract<BirlestirmeSonucu, { durum: 'birleştirildi' }>): Promise<void> {
  await gecmisiKaydet(o, kimlik, gecmisGirisleriUret(r.ad, r.kayit, s.kayitlar.get(esas)!.kayit.veri, r.secilmeyenler), true).catch(() => undefined)
  await ozetiYenile(o, kimlik)
}

const klasorler = (o: VeriOrtami, kimlik: string): { ag: string; yerel: string } => ({ ag: join(o.agYolu, 'projeler', kimlik), yerel: join(yerelKopyaKlasoru(o), 'projeler', kimlik) })

export async function cakismalariGetir(o: VeriOrtami, kimlik: string): Promise<CakismaSorusu[]> {
  if (typeof kimlik !== 'string' || projeNumarasi(kimlik) === null) return []
  const { ag, yerel } = klasorler(o, kimlik)
  let adlar: string[]
  try {
    adlar = await readdir(ag)
  } catch {
    return [] // ağ yok: birleşik kayıt yazılamaz
  }
  const yazilan = await yazilanKayitlar(o.yerelKok, kimlik)
  const ayar = (): { bakimKoku: string; tarih: Date } => ({ bakimKoku: o.agYolu, tarih: o.simdi?.() ?? new Date() })
  const sorular: CakismaSorusu[] = []
  for (const bolum of bolumAdlari(adlar)) {
    try {
      if (GECMIS_BOLUMU.test(bolum)) {
        await gecmisBolumunuBirlestir(ag, bolum, ayar())
        continue
      }
      for (let tur = 0; tur < 1000; tur++) {
        const s = await bolumuYereldenOku(ag, yerel, bolum)
        const c = cakismalariBul(s)
        if (c.dalUclari.length === 0 || s.esas === null || semaDenetimi(s) !== null) break
        const esas = s.esas.ad
        const buTur: CakismaSorusu[] = []
        let birlesti = false
        for (const dal of c.dalUclari) {
          const r = await otomatikBirlestir(ag, s, esas, dal, ayar())
          if (r.durum === 'birleştirildi') {
            await birlestikten(o, kimlik, s, esas, r)
            birlesti = true
            break
          }
          if (r.durum !== 'soru gerekiyor') return sorular // bakım ya da yeni şema: bu açılışta başka bir şey yazılmaz
          buTur.push(soru(kimlik, s, esas, dal, r.cakismalar, yazilan))
        }
        if (!birlesti) {
          sorular.push(...buTur)
          break
        }
      }
    } catch {
      // bölüm okunamadı ya da yazılamadı: sonraki açılışta yeniden denenir
    }
  }
  return sorular
}

export async function cakismaYanitla(o: VeriOrtami, y: CakismaYaniti): Promise<CakismaYanitSonucu> {
  if (typeof y?.kimlik !== 'string' || projeNumarasi(y.kimlik) === null) return { durum: 'geçersiz istek', hata: 'GECERSIZ_PROJE' }
  if (!(PROJE_BOLUMLERI as readonly string[]).includes(y.bolum)) return { durum: 'geçersiz istek', hata: 'GECERSIZ_BOLUM' }
  if (typeof y.secimler !== 'object' || y.secimler === null || Object.values(y.secimler).some((v) => v !== 'esas' && v !== 'dal')) return { durum: 'geçersiz istek', hata: 'GECERSIZ_SECIM' }
  const { ag, yerel } = klasorler(o, y.kimlik)
  try {
    const s = await bolumuYereldenOku(ag, yerel, y.bolum)
    if (s.esas?.ad !== y.esas || !cakismalariBul(s).dalUclari.includes(y.dal)) return { durum: 'soru değişti' }
    let r: BirlestirmeSonucu
    try {
      r = await secimleBirlestir(ag, s, y.esas, y.dal, { ...y.secimler }, { bakimKoku: o.agYolu, tarih: o.simdi?.() ?? new Date() })
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== undefined) throw e
      return { durum: 'soru değişti' } // çakışan alanlar seçimlerle aynı değil
    }
    if (r.durum === 'soru gerekiyor') return { durum: 'soru değişti' }
    if (r.durum !== 'birleştirildi') return r
    await yazilanKayitEkle(o.yerelKok, y.kimlik, r.ad) // kullanıcının seçimi: bu bilgisayarın kaydı
    await birlestikten(o, y.kimlik, s, y.esas, r)
    return { durum: 'birleştirildi', ad: r.ad }
  } catch (e) {
    return { durum: 'kaydedilemedi', hata: (e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata' }
  }
}
