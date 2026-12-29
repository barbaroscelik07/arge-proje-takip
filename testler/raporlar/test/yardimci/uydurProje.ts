// Uydurma proje verisi (bölüm → verisi). Bütün adlar uydurmadır.
import { durumAciklamasiniDegistir, projeGorevleri, VARSAYILAN_BILGI_BOLUMLERI, VARSAYILAN_SABLON_V1, yeniProjeBilgiVerileri, type DurumKutusu, type ProjeGorevi } from '../../../../ortak/veri/src/index.js'

export interface UydurProje {
  ad?: string
  durum?: string | null
  oncelik?: number | null
  tur?: string | null
  hedef?: string | null
  formulasyon?: string
  analitik?: string
  gorevler?: Record<number, Partial<ProjeGorevi>>
  tumGorevler?: Partial<ProjeGorevi>
  tedarik?: Array<{ malzeme: string; durum: string; tahmini_gelis?: string; kategori?: string }>
  etkin?: { ad: string; durum: string; tahmini_gelis?: string }
  aciklama?: Partial<Record<DurumKutusu, string>>
}

export function uydurProje(p: UydurProje = {}): Record<string, unknown> {
  const gorevler = projeGorevleri(VARSAYILAN_SABLON_V1)
  if (p.tumGorevler) for (const g of Object.values(gorevler.gorevler)) Object.assign(g, p.tumGorevler)
  for (const [no, d] of Object.entries(p.gorevler ?? {})) Object.assign(gorevler.gorevler[no]!, d)
  const bilgiler = yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI)
  const yaz = (bolum: string, degerler: Record<string, unknown>) => { for (const [k, deger] of Object.entries(degerler)) bilgiler.genel.bilgiBolumleri[bolum]!.alanlar[k]!.deger = deger ?? null }
  const bos = { siparis_tarihi: null, tahmini_gelis: null, gelis_tarihi: null, lot: null, skt: null }
  yaz('genel', { urun_adi: p.ad ?? 'Uydurma Ürün', durum: p.durum === undefined ? 'Devam ediyor' : p.durum, oncelik: p.oncelik, proje_turu: p.tur, hedef_bitis_tarihi: p.hedef })
  yaz('sorumlular', { formulasyon_sorumlusu: p.formulasyon, analitik_sorumlusu: p.analitik })
  for (const [kutu, metin] of Object.entries(p.aciklama ?? {})) bilgiler.genel = durumAciklamasiniDegistir(bilgiler.genel, kutu as DurumKutusu, metin, new Date('2026-12-18T09:00:00.000Z')) as unknown as typeof bilgiler.genel
  return {
    ...bilgiler,
    gorevler,
    tedarik: {
      kategoriSirasi: [], kategoriler: {}, satirSirasi: (p.tedarik ?? []).map((_, i) => `s${i}`),
      satirlar: Object.fromEntries((p.tedarik ?? []).map((s, i) => [`s${i}`, { ...bos, siparis_miktari: null, gelen_miktar: null, aciklama: null, malzeme: s.malzeme, kategori: s.kategori ?? 'kolon', tahmini_gelis: s.tahmini_gelis ?? null, durum: { metin: s.durum, elle: true } }]))
    },
    etkin_madde: p.etkin === undefined ? {} : {
      etkinMaddeSirasi: ['e'],
      etkinMaddeler: { e: { alanSirasi: ['api_adi'], alanlar: { api_adi: { ad: 'API adı', tur: 'metin', sablondan: true, deger: p.etkin.ad } }, menseiSirasi: ['m'], menseiler: { m: { uretici: 'Üretici A', ulke: null, satirSirasi: ['l'], satirlar: { l: { ...bos, miktar: { siparis: null, gelen: null }, d10: null, d50: null, d90: null, kalite_degerlendirmesi: null, tahmini_gelis: p.etkin.tahmini_gelis ?? null, durum: { metin: p.etkin.durum, elle: true } } } } } } }
    }
  }
}
