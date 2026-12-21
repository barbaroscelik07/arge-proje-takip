// F1-23: Durum açıklaması geçmişi (TASARIM.md "Eklenenler": proje durum açıklamasının önceki halleri tarihleriyle
// saklanır; raporda güncel açıklama yer alır). Açıklama genel bölümünün verisinde durur:
//   durumAciklamasi:        { metin, tarih } | null   güncel açıklama (tarih: yazıldığı an, ISO 8601)
//   durumAciklamasiGecmisi: { metin, tarih }[]        önceki haller, eskiden yeniye
// Açıklama değişince önceki hali, kendi tarihiyle geçmişe eklenir. Genel bölümünün öteki alanlarına dokunulmaz. Bu
// dosyadaki işlevler dosya işlemi yapmaz; yeni veri, genel bölümüne her zamanki gibi yeni bir kayıt olarak yazılır
// (ör. kayitYazVeyaBeklet).

export interface DurumAciklamasi {
  metin: string
  tarih: string // ISO 8601
}

export interface DurumAciklamasiOkumasi {
  guncel: DurumAciklamasi | null
  gecmis: DurumAciklamasi[] // önceki haller, eskiden yeniye
}

const nesneMi = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const aciklamaMi = (v: unknown): v is DurumAciklamasi => nesneMi(v) && typeof v.metin === 'string' && typeof v.tarih === 'string'

// Genel bölümünün verisinden güncel açıklamayı ve geçmişi ayrı ayrı okur. Biçime uymayan girdiler atlanır.
export function durumAciklamasiOku(genelVeri: unknown): DurumAciklamasiOkumasi {
  if (!nesneMi(genelVeri)) return { guncel: null, gecmis: [] }
  const guncel = aciklamaMi(genelVeri.durumAciklamasi) ? { ...genelVeri.durumAciklamasi } : null
  const gecmis = Array.isArray(genelVeri.durumAciklamasiGecmisi) ? genelVeri.durumAciklamasiGecmisi.filter(aciklamaMi).map((a) => ({ ...a })) : []
  return { guncel, gecmis }
}

// Durum açıklamasını değiştirir ve genel bölümünün yeni verisini döndürür (girdi değiştirilmez). Açıklama aynıysa
// veri olduğu gibi döner (geçmişe bir şey eklenmez).
export function durumAciklamasiniDegistir(genelVeri: unknown, yeniMetin: string, tarih: Date = new Date()): Record<string, unknown> {
  const veri: Record<string, unknown> = nesneMi(genelVeri) ? structuredClone(genelVeri) : {}
  const { guncel, gecmis } = durumAciklamasiOku(veri)
  if (guncel !== null && guncel.metin === yeniMetin) return veri
  veri.durumAciklamasiGecmisi = guncel === null ? gecmis : [...gecmis, guncel]
  veri.durumAciklamasi = { metin: yeniMetin, tarih: tarih.toISOString() } satisfies DurumAciklamasi
  return veri
}
