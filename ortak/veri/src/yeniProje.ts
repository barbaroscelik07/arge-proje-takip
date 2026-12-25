import { bakimDenetimi, type BakimAyari, type BakimModu } from './bakimModu'
import { join } from 'node:path'
import { hataKodu, klasorAc, klasorAcVeyaVar, metinOku } from './agIslemi'
import { kayitAdiCoz, kayitAdiUret, kayitMetni, VERI_SEMA_SURUMU, type Kayit } from './kayitDosyasi'
import { klasorYapisiniKur } from './klasorYapisi'
import { kayitYaz } from './kayitYazma'
import { projeKimligi, siradakiProjeNumarasi, type NumaraKaynagi, type ProjeNumarasiSonucu } from './projeNumarasi'
import { BILGI_DOSYALARI, yeniProjeBilgiVerileri, type BilgiDosyasiVerisi } from './bilgiBolumleri'
import { bosDokumanlar } from './dokumanlar'
import { sonSablonuOku, VARSAYILAN_SABLON_V1, type Sablon } from './sablon'

// F1-18: Yeni proje. projeler\P-<no>\ klasörü, dokumanlar\ alt klasörü ve her bölümün ilk kaydı (n=1, dayanaksız)
// oluşturulur (TASARIM.md "Klasör yapısı"). Kilit kullanılmaz: proje klasörü recursive olmayan mkdir ile oluşturulur;
// klasör zaten varsa (başka bir yazar aynı numarayı almışsa) o klasöre hiçbir şey yazılmaz, bir sonraki numara denenir.
// F1-18a: Numara, proje numarası kuralına göre (projeNumarasi.ts) bulunur; okunamayan kaynak varsa proje oluşturulmaz.
// F2-12: Bilgiler bölümlerinin dosyalarına (genel, referans, patent, dmf_cep, grls, formulasyon) şablonun Bilgiler
// bölümleri boş değerlerle kopyalanır.
// F1-25: gorevler bölümünün ilk kaydına en son şablonun grupları ve görevleri kopyalanır (sistem\sablonlar\). Şablon
// henüz kurulmamışsa varsayılan şablon v1 kullanılır. Şablon klasörü ya da en son sürüm okunamazsa proje oluşturulmaz.
// F2-48 (şirket ağı, WebDAV):
// - Ortak klasörde programın klasörlerinden biri yoksa klasör yapısı kurulur (klasorYapisiniKur; TASARIM.md "Klasör
//   yapısı"). Olmadığı görülen bir klasör o sırada "zaten var" çıkarsa numara kaynakları yeniden okunur.
// - Klasörün zaten var olduğu, ağın hata kodundan ya da projeler\ listesinden anlaşılır.
// - Birbirini beklemesi gerekmeyen okumalar ve yazmalar birlikte yürür. genel bölümü en son yazılır: genel kaydı olan
//   projenin bütün bölümleri vardır; yarıda kalan projede genel yoktur (ILK_KAYDI_EN_SON_YAZILAN). Yarım klasör silinmez,
//   numarası yeniden kullanılmaz.
export const PROJE_BOLUMLERI = ['genel', 'etkin_madde', 'referans', 'patent', 'dmf_cep', 'grls', 'formulasyon', 'tedarik', 'gorevler', 'dokumanlar'] as const
export type ProjeBolumu = (typeof PROJE_BOLUMLERI)[number]

export const ILK_KAYDI_EN_SON_YAZILAN: ProjeBolumu = 'genel'

export const PROJE_NUMARASI_DENEME_SAYISI = 100

// F3-17: Bir projenin oluşturulma denemeleri. Aynı nesne yeniden verilirse yeni proje açılmaz, başlamış olan tamamlanır:
// yazılmış bölümler okunarak denetlenir, eksikler aynı içerikle yazılır; hepsi yazılmışsa ağa dokunulmaz. Yalnızca bellekte
// tutulur: program kapanırsa yarım proje listede görünmeden kalır, sonraki deneme yeni numara alır.
export interface ProjeOlusturmaDenemesi {
  proje?: BaslamisProje
}
interface BaslamisProje {
  kimlik: string
  klasor: string
  kayitlar: Record<ProjeBolumu, string> // bölüm → ilk kaydın dosya adı
  ilkKayitlar: Record<ProjeBolumu, Kayit>
  yazilanlar: Set<ProjeBolumu>
}

export interface YeniProjeAyarlari extends BakimAyari {
  // bölümlerin ilk kayıt verisi; verilmezse {} (gorevler için şablondan). İşlev verilirse şablon okununca çağrılır.
  veriler?: Partial<Record<ProjeBolumu, unknown>> | ((sablon: Sablon) => Partial<Record<ProjeBolumu, unknown>>)
  sablon?: Sablon // F3-21: verilirse ortak klasördeki son şablon okunmaz (aktarım, önizlemede gösterilen şablonla yazılır)
  deneme?: ProjeOlusturmaDenemesi
  urunAdi?: string // F2-28: ürün adı; genel bölümünün ilk kaydına yazılır
  tarih?: Date
  denemeSayisi?: number
}

export type YeniProjeSonucu =
  | { durum: 'oluşturuldu'; kimlik: string; klasor: string; kayitlar: Record<ProjeBolumu, string>; ilkKayitlar: Record<ProjeBolumu, Kayit> } // kayitlar: bölüm → ilk kaydın dosya adı
  | { durum: 'okunamadı'; kaynaklar: { kaynak: NumaraKaynagi | 'sablon'; hata: string }[] } // numara verilmedi ya da şablon okunamadı; hiçbir şey yazılmadı
  | BakimModu // F1-22: bakım açık (bakimKoku verildiyse); hiçbir şey yazılmadı

// Yeni projenin gorevler bölümünün ilk verisi: şablonun sürümü, grupları ve görevleri (kopya). F2-16a: Gruplar ve
// görevler kalıcı kimlikle tutulur (kimlik → kayıt, sıra ayrı listede), böylece iki kişinin aynı anda eklediği ya da
// değiştirdiği görevler birleşir (TASARIM.md "Kayıt kuralları" 6). Şablondan gelen grup ve görevlerin kimliği
// numarasıdır (metin olarak); görevin grubu "grup" alanındadır, gruptaki sırası gorevSirasi'ndaki sırasıdır.
export interface ProjeGorevi {
  no: number
  ad: string
  grup: number
  durum?: string // GOREV_DURUMLARI (ilerleme.ts); girilmemişse Başlamadı
  // F2-17: girilen tarih değerleri (gorevHesaplari.ts)
  planlanan_baslangic?: string | null
  sure?: number | null
  planlanan_bitis?: string | null
  gerceklesen_baslangic?: string | null
  gerceklesen_bitis?: string | null
  oncul?: string | null
  // F2-39
  sorumlu?: string | null
  aciklama?: string | null
}

export interface ProjeGorevleriVerisi {
  sablonSurumu: number
  grupSirasi: string[]
  gruplar: Record<string, { no: number; ad: string }>
  gorevSirasi: string[]
  gorevler: Record<string, ProjeGorevi>
}

export function projeGorevleri(sablon: Sablon): ProjeGorevleriVerisi {
  const s = structuredClone(sablon)
  return {
    sablonSurumu: s.surum,
    grupSirasi: s.gruplar.map((g) => String(g.no)),
    gruplar: Object.fromEntries(s.gruplar.map((g) => [String(g.no), { no: g.no, ad: g.ad }])),
    gorevSirasi: s.gorevler.map((g) => String(g.no)),
    gorevler: Object.fromEntries(s.gorevler.map((g) => [String(g.no), { no: g.no, ad: g.ad, grup: g.grup }]))
  }
}

// İşlerin hepsi biter; biri başarısızsa ilk hata sonra fırlatılır (arkada süren iş kalmaz).
async function hepsiBitsin(isler: Promise<unknown>[]): Promise<void> {
  const hata = (await Promise.allSettled(isler)).find((s) => s.status === 'rejected')
  if (hata !== undefined) throw (hata as PromiseRejectedResult).reason
}

// BT-042: Ağ, dosyayı yazdığı halde hata bildirebilir (doğrulanmadı). Hata veren yazma, dosya bir kez okunarak denetlenir;
// içeriği tam ise yazılmış sayılır. Böylece kullanıcı yeniden deneyip aynı projeyi iki kez açmaz.
async function yazilmisMi(dosya: string, kayit: Kayit): Promise<boolean> {
  return (await metinOku(dosya).catch(() => null)) === kayitMetni(kayit)
}

// Projenin henüz yazılmamış bölümlerini yazar. yeniden: önceki bir denemede başlamış proje; dosyası ağda tam olan bölüm
// yeniden yazılmaz, yarım kalmış dosyanın yerine yeni adla yazılır (yarım dosya bozuk sayılır; üzerine yazılmaz).
async function bolumleriYaz(p: BaslamisProje, yeniden: boolean): Promise<void> {
  const yaz = async (bolum: ProjeBolumu): Promise<void> => {
    if (p.yazilanlar.has(bolum)) return
    const kayit = p.ilkKayitlar[bolum]
    const dosya = (): string => join(p.klasor, p.kayitlar[bolum])
    const agdaki = yeniden ? await metinOku(dosya()).catch(() => null) : null
    if (agdaki !== kayitMetni(kayit)) {
      if (agdaki !== null) p.kayitlar[bolum] = kayitAdiUret(bolum, 1)
      const ek = kayitAdiCoz(p.kayitlar[bolum])!.rastgele
      try {
        await kayitYaz(p.klasor, kayit, { ekUret: () => ek, denemeSayisi: 1 })
      } catch (e) {
        if (!(await yazilmisMi(dosya(), kayit))) throw hataKodu(e) === 'bilinmeyen hata' ? Object.assign(new Error('Kayıt okunamadı'), { code: 'KAYIT_OKUNAMADI' }) : e
      }
    }
    p.yazilanlar.add(bolum)
  }
  // dokumanlar\ açılamazsa proje yine geçerlidir: ilk doküman eklenirken yeniden açılır (F2-42).
  await hepsiBitsin([yeniden ? Promise.resolve() : klasorAc(join(p.klasor, 'dokumanlar')).catch(() => undefined), ...PROJE_BOLUMLERI.filter((b) => b !== ILK_KAYDI_EN_SON_YAZILAN).map(yaz)])
  await yaz(ILK_KAYDI_EN_SON_YAZILAN)
}

const olusturuldu = ({ kimlik, klasor, kayitlar, ilkKayitlar }: BaslamisProje): YeniProjeSonucu => ({ durum: 'oluşturuldu', kimlik, klasor, kayitlar, ilkKayitlar })

// Numara; ortak klasörde programın klasörleri eksikse önce klasör yapısı kurulur.
async function numaraAl(kok: string, ilk: ProjeNumarasiSonucu): Promise<ProjeNumarasiSonucu> {
  if (ilk.durum !== 'bulundu' || ilk.olmayanlar === undefined) return ilk
  const { varOlanlar, sorunlar } = await klasorYapisiniKur(kok)
  const sorun = sorunlar.find((x) => x.klasor === 'projeler')
  if (sorun !== undefined) throw Object.assign(new Error('projeler klasörü açılamadı'), { code: sorun.hata })
  const geri = ilk.olmayanlar.filter((k) => varOlanlar.includes(k)) // yok görünen klasör var: içinde numara olabilir
  if (geri.length === 0) return ilk
  const yeni = await siradakiProjeNumarasi(kok)
  const gorulmeyen = yeni.durum === 'bulundu' ? (yeni.olmayanlar ?? []).filter((k) => geri.includes(k)) : []
  return gorulmeyen.length === 0 ? yeni : { durum: 'okunamadı', kaynaklar: gorulmeyen.map((k) => ({ kaynak: k === 'sistem' ? 'son_proje_no' : (k as NumaraKaynagi), hata: 'LISTE_TUTARSIZ' })) }
}

// kok: ortak klasörün kökü (projeler\, cop_kutusu\, ozetler\ ve sistem\ burada).
export async function yeniProjeOlustur(kok: string, ayar: YeniProjeAyarlari = {}): Promise<YeniProjeSonucu> {
  const baslamis = ayar.deneme?.proje
  if (baslamis !== undefined) {
    if (baslamis.yazilanlar.size < PROJE_BOLUMLERI.length) {
      const bakim = await bakimDenetimi(ayar)
      if (bakim !== null) return bakim
      await bolumleriYaz(baslamis, true)
    }
    return olusturuldu(baslamis)
  }
  // F1-25 / F2-12: Görevler ve Bilgiler bölümleri en son şablondan kopyalanır. Bir bölümün verisi ayar.veriler ile
  // verilirse şablon o bölüm için kullanılmaz.
  const verilen = ayar.veriler
  const sablonGerekli = typeof verilen === 'function' || verilen?.gorevler === undefined || BILGI_DOSYALARI.some((d) => verilen[d] === undefined)
  const [bakim, okunanSablon, ilkNumara] = await Promise.allSettled([bakimDenetimi(ayar), ayar.sablon ?? (sablonGerekli ? sonSablonuOku(kok) : null), siradakiProjeNumarasi(kok)])
  if (bakim.status === 'rejected') throw bakim.reason
  if (bakim.value !== null) return bakim.value
  if (okunanSablon.status === 'rejected') {
    const kod = (okunanSablon.reason as { code?: string }).code
    if (kod === undefined) throw okunanSablon.reason
    return { durum: 'okunamadı', kaynaklar: [{ kaynak: 'sablon', hata: kod }] }
  }
  if (ilkNumara.status === 'rejected') throw ilkNumara.reason
  const sablon: Sablon = okunanSablon.value ?? VARSAYILAN_SABLON_V1
  const sablonVerileri: Partial<Record<ProjeBolumu, unknown>> = { gorevler: projeGorevleri(sablon), ...yeniProjeBilgiVerileri(sablon.bilgiler), dokumanlar: bosDokumanlar() }
  let veriler = typeof verilen === 'function' ? verilen(sablon) : verilen
  const ilkVeri = (bolum: ProjeBolumu): unknown => veriler?.[bolum] ?? sablonVerileri[bolum] ?? {}
  if (ayar.urunAdi !== undefined) {
    const genel = structuredClone(ilkVeri('genel')) as BilgiDosyasiVerisi
    const alan = genel.bilgiBolumleri?.genel?.alanlar?.urun_adi
    if (alan === undefined) throw new Error('Şablonda ürün adı alanı yok') // hiçbir şey yazılmadan
    alan.deger = ayar.urunAdi
    veriler = { ...veriler, genel }
  }
  const projelerKlasoru = join(kok, 'projeler')
  const denemeSayisi = ayar.denemeSayisi ?? PROJE_NUMARASI_DENEME_SAYISI
  let ilk = await numaraAl(kok, ilkNumara.value)
  if (ilk.durum === 'okunamadı') return ilk
  let no = ilk.no
  for (let deneme = 1; deneme <= denemeSayisi; deneme++) {
    const kimlik = projeKimligi(no)
    const klasor = join(projelerKlasoru, kimlik)
    if ((await klasorAcVeyaVar(klasor)) === 'zaten var') {
      // Numara alınmış (var olan klasör kullanılmaz): kaynakları yeniden oku, en az bir fazla numarayı dene
      ilk = await siradakiProjeNumarasi(kok)
      if (ilk.durum === 'okunamadı') return ilk
      no = Math.max(no + 1, ilk.no)
      continue
    }
    const tarih = (ayar.tarih ?? new Date()).toISOString()
    const bolumden = <T>(f: (bolum: ProjeBolumu) => T): Record<ProjeBolumu, T> => Object.fromEntries(PROJE_BOLUMLERI.map((b) => [b, f(b)])) as Record<ProjeBolumu, T>
    const proje: BaslamisProje = {
      kimlik,
      klasor,
      kayitlar: bolumden((bolum) => kayitAdiUret(bolum, 1)), // klasör yeni açıldı: ad boştur
      ilkKayitlar: bolumden((bolum) => ({ sema: VERI_SEMA_SURUMU, bolum, n: 1, dayanak: [], tarih, veri: ilkVeri(bolum), degisenAlanlar: [] })),
      yazilanlar: new Set()
    }
    if (ayar.deneme !== undefined) ayar.deneme.proje = proje
    await bolumleriYaz(proje, false)
    return olusturuldu(proje)
  }
  throw new Error(`Yeni proje numarası ${denemeSayisi} denemede alınamadı`)
}
