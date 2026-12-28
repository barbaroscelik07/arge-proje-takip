import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import {
  atalar,
  BAGLI_DOSYALAR,
  bekleyenleriListele,
  bellektekiBekleyenler,
  birlestirmeyiHazirla,
  cakismalariBul,
  gecmisBolumunuBirlestir,
  gecmisGirisleriUret,
  gorunenAd,
  gorunenAlan,
  kayitAdiUret,
  ortakDayanak,
  PROJE_BOLUMLERI,
  projeNumarasi,
  semaDenetimi,
  sutunHucreleriyle,
  sutunKaydiMi,
  type AyniAlanCakismasi,
  type BolumOkumaSonucu,
  type Kayit,
  type SecilmeyenDeger
} from '@arge/veri'
import type { CakismaSorusu, CakismaYaniti, CakismaYanitSonucu } from '../kopru'
import { degerAl } from './canliDegerler'
import { agdanBolum, agdanProje, bekleyenKlasoru, GECMIS_BOLUMU, kapanisBasladi, merkeziYaz, yazmaIsi, type VeriOrtami } from './veriIsleyicileri'
import { yazilanKayitlar } from './yazilanKayitlar'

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
// - MIM-54: Birleşik kayıt (sorusuz ya da seçimle) merkezi yazma işlevinden geçer (veriIsleyicileri.ts → merkeziYaz):
//   birleşik kayıt ile geçmişi (seçilmeyen değerler dahil) tek birimdir; kapanış kilidi ve kapanışta birebir aynısı
//   kuralları orada uygulanır. Çakışma yanıtından hemen sonra program kapanırsa seçilmeyen değerin geçmişi kaybolmaz;
//   birleşik kayıt yazılmadıysa soru bir sonraki açılışta yeniden sorulur. Kapanış başladıysa soru dönmez, sorusuz
//   birleştirme ve geçmiş bölümü birleştirmesi yapılmaz, yanıt kabul edilmez.
// - Bölümün bu bilgisayarda bekleyen (henüz ağa gönderilmemiş) kaydı varsa o bölüm için soru sorulmaz ve birleştirme
//   yapılmaz: çakışma resmi gönderimden sonra tamamlanır (aynı soru iki kez yanıtlanıp iki birleşik kayıt oluşmasın).

// Alanın "uc" tarafındaki değerini yazan kayıt (ortak dayanaklar ve ataları "ortak" kümesinde).
function degeriYazan(s: BolumOkumaSonucu, uc: string, ortak: Set<string>, yol: string[]): string {
  const al = (kayit: string): unknown => (sutunKaydiMi(yol) ? sutunHucreleriyle : degerAl)(s.kayitlar.get(kayit)!.kayit.veri, yol) // F3-28: sütun hücreleriyle
  const deger = al(uc)
  let ad = uc
  for (;;) {
    const ust = s.kayitlar.get(ad)!.kayit.dayanak.find((d) => s.kayitlar.has(d) && !ortak.has(d) && isDeepStrictEqual(al(d), deger))
    if (ust === undefined) return ad
    ad = ust
  }
}

// oteki: bağlı kayıtların adları için öteki dosyaların verisi (F2-25a).
function soru(kimlik: string, s: BolumOkumaSonucu, esas: string, dal: string, cakismalar: AyniAlanCakismasi[], yazilan: Set<string>, oteki: Record<string, unknown>): CakismaSorusu {
  const ortak = new Set<string>()
  for (const a of ortakDayanak(s, esas, dal).adaylar) for (const x of [a, ...atalar(s, a)]) ortak.add(x)
  const taraf = (yol: string[]): 'esas' | 'dal' | null => {
    const e = yazilan.has(degeriYazan(s, esas, ortak, yol))
    const d = yazilan.has(degeriYazan(s, dal, ortak, yol))
    return e === d ? null : e ? 'esas' : 'dal'
  }
  const veri = (ad: string): unknown => s.kayitlar.get(ad)!.kayit.veri
  const gorunen = (c: AyniAlanCakismasi): CakismaSorusu['alanlar'][number]['gorunen'] => {
    const g = gorunenAlan(s.bolum, c.yol, { ...oteki, [s.bolum]: veri(esas) }, veri(dal))
    return { ad: gorunenAd(g), esas: g.yazi(c.esasDeger), dal: g.yazi(c.dalDeger) }
  }
  return {
    kimlik,
    bolum: s.bolum,
    esas,
    dal,
    zamanlar: { esas: s.kayitlar.get(esas)!.kayit.tarih, dal: s.kayitlar.get(dal)!.kayit.tarih },
    alanlar: cakismalar.map((c) => ({ alan: c.alan, esasDeger: c.esasDeger, dalDeger: c.dalDeger, gorunen: gorunen(c), sizinTaraf: taraf(c.yol), ...(c.tur === undefined ? {} : { tur: c.tur }) }))
  }
}

// Birleşik kaydı geçmişiyle (seçilmeyen değerler dahil) merkezi yazma işleviyle yazar. bizim: kullanıcının seçimi.
async function birlesigiYaz(o: VeriOrtami, kimlik: string, s: BolumOkumaSonucu, uclar: { esas: string; dal: string }, kayit: Kayit, secilmeyenler: SecilmeyenDeger[], bizim: boolean) {
  const ad = kayitAdiUret(kayit.bolum, kayit.n)
  const veri = (uc: string): unknown => s.kayitlar.get(uc)!.kayit.veri
  const bagli = await bagliVeriler(o, kimlik, kayit.bolum)
  const girisler = gecmisGirisleriUret(ad, kayit, veri(uclar.esas), secilmeyenler, { bagli, dalVerisi: veri(uclar.dal) }) // F2-43a
  return merkeziYaz(o, { kimlik, ad, kayit, girisler, yerelKopyaya: kayit.dayanak.every((d) => s.kayitlar.has(d)), bizim })
}

// F2-25a: Bölümün kayıtlarında adı geçen öteki dosyalar. Okunamayan dosyanın adları genel bir sözle yazılır.
async function bagliVeriler(o: VeriOrtami, kimlik: string, bolum: string): Promise<Record<string, unknown>> {
  const oku = async (d: string): Promise<[string, unknown]> => [d, await agdanBolum(o, kimlik, d).then((s) => s.esas?.kayit.veri).catch(() => undefined)]
  return Object.fromEntries(await Promise.all((BAGLI_DOSYALAR[bolum] ?? []).map(oku)))
}

// Bölümün bu bilgisayarda bekleyen kaydı var mı (bellek ya da bekleyen\ klasörü; okunamazsa var sayılır).
async function bekleyenKaydiVar(o: VeriOrtami, kimlik: string, bolum: string): Promise<boolean> {
  const hedef = `projeler/${kimlik}`
  const bu = (b: { hedef: string; kayit: Kayit; ekler?: { kayit: Kayit }[] }): boolean => b.hedef === hedef && [b, ...(b.ekler ?? [])].some((x) => x.kayit.bolum === bolum)
  if (bellektekiBekleyenler(bekleyenKlasoru(o)).some(bu)) return true
  try {
    return (await bekleyenleriListele(bekleyenKlasoru(o))).bekleyenler.some(bu)
  } catch {
    return true
  }
}

// Kapanış başladıysa soru dönmez, birleştirme yapılmaz; süren iş kapanışta beklenir (MIM-55).
export async function cakismalariGetir(o: VeriOrtami, kimlik: string): Promise<CakismaSorusu[]> {
  if (typeof kimlik !== 'string' || projeNumarasi(kimlik) === null) return []
  const k = `${o.agYolu}|${o.yerelKok}|${kimlik}`
  const bu = (sirada.get(k) ?? Promise.resolve()).then(async () => (await yazmaIsi(o, () => sorulariGetir(o, kimlik), true)) ?? [])
  const bitti = bu.then(() => undefined, () => undefined)
  sirada.set(k, bitti)
  void bitti.then(() => sirada.get(k) === bitti && sirada.delete(k))
  return bu
}
// F3-42: Aynı projenin istekleri sırayla: geri yüklenen projede kart iki kez sorabilir; ikisi birden birleştirirse birleşik kayıtlar
// yeniden çakışır ve art arda yeni kayıtlar yazılırdı.
const sirada = new Map<string, Promise<void>>()

async function sorulariGetir(o: VeriOrtami, kimlik: string): Promise<CakismaSorusu[]> {
  // F2-52: Proje bir kez, birlikte okunur; yalnızca çakışması olan bölüm yeniden okunup ele alınır.
  let okunan: Map<string, BolumOkumaSonucu>
  try {
    okunan = await agdanProje(o, kimlik)
  } catch {
    return [] // ağ yok: birleşik kayıt yazılamaz
  }
  if (![...okunan.values()].some((s) => cakismalariBul(s).dalUclari.length > 0)) return []
  return (await yazmaIsi(o, () => cakismalariEleAl(o, kimlik, okunan))) ?? [] // birleştirme yazabilir: kapanış bekler (F2-63)
}

async function cakismalariEleAl(o: VeriOrtami, kimlik: string, okunan: Map<string, BolumOkumaSonucu>): Promise<CakismaSorusu[]> {
  const yazilan = await yazilanKayitlar(o.yerelKok, kimlik)
  const ayar = (): { bakimKoku: string; tarih: Date } => ({ bakimKoku: o.agYolu, tarih: o.simdi?.() ?? new Date() })
  const sorular: CakismaSorusu[] = []
  for (const [bolum, ilk] of okunan) {
    if (cakismalariBul(ilk).dalUclari.length === 0) continue
    try {
      if (kapanisBasladi(o)) return sorular // kapanış başladı: sonraki bölümler yazılmaz (iş erken biter)
      if (await bekleyenKaydiVar(o, kimlik, bolum)) continue
      if (GECMIS_BOLUMU.test(bolum)) {
        await gecmisBolumunuBirlestir(join(o.agYolu, 'projeler', kimlik), bolum, ayar())
        continue
      }
      for (let tur = 0; tur < 1000; tur++) {
        const s = await agdanBolum(o, kimlik, bolum)
        const c = cakismalariBul(s)
        if (c.dalUclari.length === 0 || s.esas === null || semaDenetimi(s) !== null) break
        const esas = s.esas.ad
        const buTur: CakismaSorusu[] = []
        let birlesti = false
        for (const dal of c.dalUclari) {
          const h = birlestirmeyiHazirla(s, esas, dal, null, ayar())
          if (h.durum === 'hazır') {
            const y = await birlesigiYaz(o, kimlik, s, { esas, dal }, h.kayit, h.secilmeyenler, false)
            if (y.durum !== 'yazıldı') return sorular // bakım, kapanış ya da ağ hatası: bu açılışta başka bir şey yazılmaz
            birlesti = true
            break
          }
          if (h.durum !== 'soru gerekiyor') return sorular // yeni şema
          buTur.push(soru(kimlik, s, esas, dal, h.cakismalar, yazilan, await bagliVeriler(o, kimlik, bolum)))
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
  return (await yazmaIsi(o, () => yanitiYaz(o, y))) ?? { durum: 'geçersiz istek', hata: 'KAPANIS' } // kapanış işareti (MIM-55)
}

async function yanitiYaz(o: VeriOrtami, y: CakismaYaniti): Promise<CakismaYanitSonucu> {
  try {
    const s = await agdanBolum(o, y.kimlik, y.bolum)
    if (s.esas?.ad !== y.esas || !cakismalariBul(s).dalUclari.includes(y.dal)) return { durum: 'soru değişti' }
    let h: ReturnType<typeof birlestirmeyiHazirla>
    try {
      h = birlestirmeyiHazirla(s, y.esas, y.dal, { ...y.secimler }, { tarih: o.simdi?.() ?? new Date() })
    } catch {
      return { durum: 'soru değişti' } // çakışan alanlar seçimlerle aynı değil
    }
    if (h.durum === 'soru gerekiyor') return { durum: 'soru değişti' }
    if (h.durum !== 'hazır') return h
    const r = await birlesigiYaz(o, y.kimlik, s, y, h.kayit, h.secilmeyenler, true) // kullanıcının seçimi: bu bilgisayarın kaydı
    if (r.durum === 'yazıldı' || r.durum === 'bekliyor' || r.durum === 'bellekte') return { durum: 'birleştirildi', ad: r.ad }
    if (r.durum === 'bakım modu' || r.durum === 'güncelleme gerekiyor') return r
    if (r.durum === 'kaydedilemedi' || r.durum === 'geçersiz istek') return r
    return { durum: 'kaydedilemedi', hata: 'bilinmeyen hata' }
  } catch (e) {
    return { durum: 'kaydedilemedi', hata: (e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata' }
  }
}
