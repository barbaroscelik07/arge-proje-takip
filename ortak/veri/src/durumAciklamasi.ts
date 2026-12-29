// F1-23 / F2-13: Durum açıklaması geçmişi, iki kutu (BT-020; TASARIM.md "Proje kartı sekmeleri" → Proje Durumu ve
// Açıklamalar). genel bölümünün "Proje Durumu ve Açıklamalar" bölümünde dört ayrı serbest metin kutusu vardır:
// Formülasyon, Analitik, Etkin madde siparişi ve Patent. Her kutu bir "aciklama" alanıdır (F2-12):
//   deger:  { metin, tarih } | null   güncel açıklama (tarih: yazıldığı an, ISO 8601; ekranda "Son güncelleme")
//   gecmis: { metin, tarih }[]        önceki haller, eskiden yeniye
// F1-23 kuralı her kutuya ayrı uygulanır: kutunun açıklaması değişince önceki hali, kendi tarihiyle yalnızca o kutunun
// geçmişine eklenir. Genel bölümünün öteki alanlarına ve öteki kutuya dokunulmaz. Bu dosyadaki işlevler dosya işlemi
// yapmaz (birleştirme kuralı F2-16c, F4-29: birlestirme.ts); yeni veri, genel bölümüne her zamanki gibi yeni bir kayıt olarak yazılır (ör. kayitYazVeyaBeklet).
// F4-29: Etkin madde siparişi ve Patent kutularının alanı şablonda yoktur: hiçbir projede kaydı olmadan boş görünür, ilk yazıda
// oluşur (durumAciklamasiniDegistir). 0.2.x sürümleri alanı tanımaz, ama aynı dosyaya yazarken korur.

export interface DurumAciklamasi {
  metin: string
  tarih: string // ISO 8601
}

export interface DurumAciklamasiOkumasi {
  guncel: DurumAciklamasi | null
  gecmis: DurumAciklamasi[] // önceki haller, eskiden yeniye
}

export const DURUM_BOLUMU = 'durum'
// Ekrandaki sırasıyla.
export const DURUM_KUTULARI = { formulasyon: 'formulasyon_aciklamasi', analitik: 'analitik_aciklamasi', etkinMaddeSiparisi: 'etkin_madde_siparisi_aciklamasi', patent: 'patent_aciklamasi' } as const
export type DurumKutusu = keyof typeof DURUM_KUTULARI
export const DURUM_KUTUSU_ADLARI: Readonly<Record<DurumKutusu, string>> = { formulasyon: 'Formülasyon', analitik: 'Analitik', etkinMaddeSiparisi: 'Etkin madde siparişi', patent: 'Patent' }
const KUTULAR = Object.keys(DURUM_KUTULARI) as DurumKutusu[]
const SONRADAN_EKLENENLER: readonly DurumKutusu[] = ['etkinMaddeSiparisi', 'patent']

const nesneMi = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
export const aciklamaMi = (v: unknown): v is DurumAciklamasi => nesneMi(v) && typeof v.metin === 'string' && typeof v.tarih === 'string'

// F2-16c: Kutunun "Önceki açıklamalar" listelerini birleştirir: aynı kayıt (metin ve tarih) bir kez, tarihe göre
// eskiden yeniye. Sonuç listelerin veriliş sırasına bağlı değildir (her bilgisayarda aynı). guncel verilirse listeye girmez.
export function aciklamaGecmisiBirlestir(listeler: readonly (readonly DurumAciklamasi[])[], guncel: unknown = null): DurumAciklamasi[] {
  const ayni = (a: DurumAciklamasi, b: unknown): boolean => aciklamaMi(b) && a.metin === b.metin && a.tarih === b.tarih
  const sonuc: DurumAciklamasi[] = []
  for (const a of listeler.flat()) if (!ayni(a, guncel) && !sonuc.some((x) => ayni(a, x))) sonuc.push({ metin: a.metin, tarih: a.tarih })
  const kucuk = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)
  return sonuc.sort((a, b) => kucuk(a.tarih, b.tarih) || kucuk(a.metin, b.metin))
}

// genel verisindeki bölümün alanları ve kutunun alanı (yoksa null).
function durumBolumu(genelVeri: unknown): (Record<string, unknown> & { alanlar: Record<string, unknown> }) | null {
  if (!nesneMi(genelVeri) || !nesneMi(genelVeri.bilgiBolumleri)) return null
  const bolum = genelVeri.bilgiBolumleri[DURUM_BOLUMU]
  return nesneMi(bolum) && nesneMi(bolum.alanlar) ? (bolum as Record<string, unknown> & { alanlar: Record<string, unknown> }) : null
}
function kutuAlani(genelVeri: unknown, kutu: DurumKutusu): Record<string, unknown> | null {
  const alan = durumBolumu(genelVeri)?.alanlar[DURUM_KUTULARI[kutu]]
  return nesneMi(alan) ? alan : null
}

// Kutunun alanını oluşturur; sırada, kendinden önceki kutulardan bölümde olan sonuncunun arkasına gelir.
function kutuyuOlustur(genelVeri: unknown, kutu: DurumKutusu): Record<string, unknown> | null {
  const bolum = durumBolumu(genelVeri)
  if (bolum === null || !SONRADAN_EKLENENLER.includes(kutu)) return null
  const kimlik = DURUM_KUTULARI[kutu]
  const alan = { ad: DURUM_KUTUSU_ADLARI[kutu], tur: 'aciklama', sablondan: true, deger: null, gecmis: [] }
  bolum.alanlar[kimlik] = alan
  const sira = (Array.isArray(bolum.alanSirasi) ? bolum.alanSirasi : []).filter((k) => k !== kimlik)
  const yer = Math.max(-1, ...KUTULAR.slice(0, KUTULAR.indexOf(kutu)).map((k) => sira.indexOf(DURUM_KUTULARI[k])))
  bolum.alanSirasi = yer < 0 ? [...sira, kimlik] : [...sira.slice(0, yer + 1), kimlik, ...sira.slice(yer + 1)]
  return alan
}

// F4-29: Boş kutular, sırasıyla: ekranda yer kaplamaz, "+ Patent" gibi düğmedir. Yazısı silinmiş ama önceki açıklaması olan kutu boş
// sayılmaz: önceki açıklamalarına kutudan bakılır. Bölüm yoksa boş liste.
export function bosDurumKutulari(genelVeri: unknown): { kimlik: string; ad: string }[] {
  if (durumBolumu(genelVeri) === null) return []
  return KUTULAR.filter((k) => {
    const { guncel, gecmis } = durumAciklamasiOku(genelVeri, k)
    return (guncel?.metin ?? '').trim() === '' && gecmis.length === 0 && (kutuAlani(genelVeri, k) !== null || SONRADAN_EKLENENLER.includes(k))
  }).map((k) => ({ kimlik: DURUM_KUTULARI[k], ad: DURUM_KUTUSU_ADLARI[k] }))
}

// Kutunun güncel açıklamasını ve geçmişini ayrı ayrı okur. Kutu yoksa ya da biçimi bozuksa boş okunur.
export function durumAciklamasiOku(genelVeri: unknown, kutu: DurumKutusu): DurumAciklamasiOkumasi {
  const alan = kutuAlani(genelVeri, kutu)
  if (alan === null) return { guncel: null, gecmis: [] }
  return {
    guncel: aciklamaMi(alan.deger) ? { ...alan.deger } : null,
    gecmis: Array.isArray(alan.gecmis) ? alan.gecmis.filter(aciklamaMi).map((a) => ({ ...a })) : []
  }
}

// Kutunun açıklamasını değiştirir ve genel bölümünün yeni verisini döndürür (girdi değiştirilmez). Açıklama aynıysa
// veri olduğu gibi döner; boş kutuya boş yazı da değişiklik değildir. Kutu genel verisinde yoksa hata verir; Etkin madde siparişi ve Patent
// kutusu ilk yazıda oluşur (F4-29).
export function durumAciklamasiniDegistir(genelVeri: unknown, kutu: DurumKutusu, yeniMetin: string, tarih: Date = new Date()): Record<string, unknown> {
  const veri = (nesneMi(genelVeri) ? structuredClone(genelVeri) : {}) as Record<string, unknown>
  const { guncel, gecmis } = durumAciklamasiOku(veri, kutu)
  if (guncel === null ? yeniMetin === '' && durumBolumu(veri) !== null : guncel.metin === yeniMetin) return veri
  const alan = kutuAlani(veri, kutu) ?? kutuyuOlustur(veri, kutu)
  if (alan === null) throw new Error(`Durum açıklaması kutusu bulunamadı: ${kutu}`)
  alan.gecmis = guncel === null ? gecmis : [...gecmis, guncel]
  alan.deger = { metin: yeniMetin, tarih: tarih.toISOString() } satisfies DurumAciklamasi
  return veri
}
