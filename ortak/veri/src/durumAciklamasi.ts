// F1-23 / F2-13: Durum açıklaması geçmişi, iki kutu (BT-020; TASARIM.md "Proje kartı sekmeleri" → Proje Durumu ve
// Açıklamalar). genel bölümünün "Proje Durumu ve Açıklamalar" bölümünde iki ayrı serbest metin kutusu vardır:
// Formülasyon ve Analitik. Her kutu bir "aciklama" alanıdır (F2-12):
//   deger:  { metin, tarih } | null   güncel açıklama (tarih: yazıldığı an, ISO 8601; ekranda "Son güncelleme")
//   gecmis: { metin, tarih }[]        önceki haller, eskiden yeniye
// F1-23 kuralı her kutuya ayrı uygulanır: kutunun açıklaması değişince önceki hali, kendi tarihiyle yalnızca o kutunun
// geçmişine eklenir. Genel bölümünün öteki alanlarına ve öteki kutuya dokunulmaz. Bu dosyadaki işlevler dosya işlemi
// yapmaz (birleştirme kuralı F2-16c: birlestirme.ts); yeni veri, genel bölümüne her zamanki gibi yeni bir kayıt olarak yazılır (ör. kayitYazVeyaBeklet).

export interface DurumAciklamasi {
  metin: string
  tarih: string // ISO 8601
}

export interface DurumAciklamasiOkumasi {
  guncel: DurumAciklamasi | null
  gecmis: DurumAciklamasi[] // önceki haller, eskiden yeniye
}

export const DURUM_BOLUMU = 'durum'
export const DURUM_KUTULARI = { formulasyon: 'formulasyon_aciklamasi', analitik: 'analitik_aciklamasi' } as const
export type DurumKutusu = keyof typeof DURUM_KUTULARI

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

// genel verisindeki kutu alanı (yoksa null).
function kutuAlani(genelVeri: unknown, kutu: DurumKutusu): Record<string, unknown> | null {
  if (!nesneMi(genelVeri) || !nesneMi(genelVeri.bilgiBolumleri)) return null
  const bolum = genelVeri.bilgiBolumleri[DURUM_BOLUMU]
  if (!nesneMi(bolum) || !nesneMi(bolum.alanlar)) return null
  const alan = bolum.alanlar[DURUM_KUTULARI[kutu]]
  return nesneMi(alan) ? alan : null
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
// veri olduğu gibi döner. Kutu genel verisinde yoksa (bölüm ya da alan silinmişse) hata verir.
export function durumAciklamasiniDegistir(genelVeri: unknown, kutu: DurumKutusu, yeniMetin: string, tarih: Date = new Date()): Record<string, unknown> {
  const veri = (nesneMi(genelVeri) ? structuredClone(genelVeri) : {}) as Record<string, unknown>
  const alan = kutuAlani(veri, kutu)
  if (alan === null) throw new Error(`Durum açıklaması kutusu bulunamadı: ${kutu}`)
  const { guncel, gecmis } = durumAciklamasiOku(veri, kutu)
  if (guncel !== null && guncel.metin === yeniMetin) return veri
  alan.gecmis = guncel === null ? gecmis : [...gecmis, guncel]
  alan.deger = { metin: yeniMetin, tarih: tarih.toISOString() } satisfies DurumAciklamasi
  return veri
}
