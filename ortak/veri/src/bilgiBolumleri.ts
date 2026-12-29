// F2-12: Proje kartının Bilgiler sekmesindeki 8 bölüm ve alanları (TASARIM.md "Proje kartı sekmeleri"; alanlar tasarım
// sayfasındaki "Proje kartı · Bilgiler" ekranından). Bölümler şablonda tanımlıdır ve yeni projeye kopyalanır.
// Bölüm–dosya eşleşmesi (YOL_HARITASI F2-12): Genel Proje Bilgileri, Proje Sorumluları ve Proje Durumu → genel;
// Referans → referans; Patent → patent; DMF/CEP → dmf_cep; GRLS → grls; Formülasyon ve Üretim → formulasyon.
// Yalnızca ürün adı zorunludur. Değer listeleri yalnızca tasarımda yazılı olanlardır: proje durumu ve öncelik
// (TASARIM.md "Proje durumları, öncelik ve menü"); öteki alanlar ve sütunlar serbest metin ya da tarihtir.

// Alan türleri: metin; tarih; kisi (kişi adı; kişi listesinden önerilir, F2-14); proje (ana proje); proje_durumu ve
// oncelik (TASARIM'daki listeler); proje_turu (serbest yazılabilen liste: PROJE_TURLERI ya da kullanıcının yazdığı tür;
// F2-12a); aciklama (Proje Durumu kutuları: güncel metin, tarih ve önceki haller, F2-13).
// F2-35a: Kullanıcının eklediği alanların türleri (TASARIM.md "Proje kartında ekleme, silme ve menüler" 1): metin (kısa
// metin), uzun_metin, sayi, sayi_birim ({ sayi, birim }), tarih, liste (secenekler'den biri), coklu_secim (secenekler'den
// birkaçı) ve onay_kutusu (true/false). F3-29: dosya (DosyaBagi).
export const EKLENEN_ALAN_TURLERI = ['metin', 'uzun_metin', 'sayi', 'sayi_birim', 'tarih', 'liste', 'coklu_secim', 'onay_kutusu', 'dosya'] as const
export type EklenenAlanTuru = (typeof EKLENEN_ALAN_TURLERI)[number]
// F3-29: Dosya / bağlantı alanının ve hücresinin değeri: Dokümanlar listesindeki kaydın kimliği ya da internet adresi (ad boşsa
// adresin kendisi görünür). Doküman listeden kaldırılınca bağları da boşalır; bu sırada başka bir bilgisayarda bağlanmışsa bağ
// kalır ve "Doküman listeden kaldırılmış" görünür (TASARIM.md aynı bölüm 19).
export type DosyaBagi = { dokuman: string } | { adres: string; ad: string }
export type BilgiAlanTuru = EklenenAlanTuru | 'kisi' | 'proje' | 'proje_durumu' | 'oncelik' | 'proje_turu' | 'aciklama'

// F2-12a, F4-25: "Proje türü" listesinin seçenekleri, gösterilecek sırayla (TASARIM.md "Projeler listesinde tür ve filtre" 2).
export const PROJE_TURLERI = ['Jenerik', 'Lansman', 'Yeni Ürün', 'İyileştirme', 'Pasif'] as const
// Sütun türleri: metin; tarih; var_yok_belge (DMF ve CEP: Var/Yok ve belge/versiyon no); tedarikten (Tedarik
// sekmesinden okunarak gösterilir, girilmez: referans ürünün sipariş durumu).
// F3-28: Kullanıcının eklediği sütunlarda alan türleri kullanılır (TASARIM.md "Kullanıcının kendi tablosu, sütunu ve dosya /
// bağlantı alanı" 5).
export type HazirSutunTuru = 'metin' | 'tarih' | 'var_yok_belge' | 'tedarikten'
export type BilgiSutunTuru = EklenenAlanTuru | HazirSutunTuru


export const BILGI_DOSYALARI = ['genel', 'referans', 'patent', 'dmf_cep', 'grls', 'formulasyon'] as const
export type BilgiDosyasi = (typeof BILGI_DOSYALARI)[number]

export interface SablonAlani {
  kimlik: string
  ad: string
  tur: BilgiAlanTuru
  zorunlu?: true
}

export interface SablonSutunu {
  kimlik: string
  ad: string
  tur: BilgiSutunTuru
}

export interface SablonTablosu {
  kimlik: string
  ad: string
  sutunlar: SablonSutunu[]
}

export interface SablonBilgiBolumu {
  kimlik: string
  ad: string
  dosya: BilgiDosyasi
  alanlar: SablonAlani[]
  tablolar: SablonTablosu[]
}

const alan = (kimlik: string, ad: string, tur: BilgiAlanTuru = 'metin', zorunlu = false): SablonAlani => (zorunlu ? { kimlik, ad, tur, zorunlu: true } : { kimlik, ad, tur })
const sutun = (kimlik: string, ad: string, tur: BilgiSutunTuru = 'metin'): SablonSutunu => ({ kimlik, ad, tur })

export const VARSAYILAN_BILGI_BOLUMLERI: SablonBilgiBolumu[] = [
  {
    kimlik: 'genel',
    ad: 'Genel Proje Bilgileri',
    dosya: 'genel',
    alanlar: [
      alan('urun_adi', 'Ürün adı', 'metin', true),
      alan('proje_kodu', 'Proje kodu'),
      alan('doz', 'Doz'),
      alan('farmasotik_form', 'Farmasötik form'),
      alan('baslangic_tarihi', 'Proje başlangıç tarihi', 'tarih'),
      alan('hedef_bitis_tarihi', 'Hedef bitiş tarihi', 'tarih'),
      alan('durum', 'Durum', 'proje_durumu'),
      alan('oncelik', 'Öncelik', 'oncelik'),
      alan('proje_turu', 'Proje türü', 'proje_turu'),
      alan('ana_proje', 'Ana proje', 'proje')
    ],
    tablolar: []
  },
  {
    kimlik: 'sorumlular',
    ad: 'Proje Sorumluları',
    dosya: 'genel',
    alanlar: [alan('formulasyon_sorumlusu', 'Formülasyon sorumlusu', 'kisi'), alan('analitik_sorumlusu', 'Analitik sorumlusu', 'kisi'), alan('analist', 'Analist', 'kisi')],
    tablolar: []
  },
  {
    kimlik: 'referans',
    ad: 'Referans Ürün Bilgileri',
    dosya: 'referans',
    alanlar: [],
    tablolar: [
      {
        kimlik: 'referans_urunler',
        ad: 'Referans ürünler',
        sutunlar: [sutun('referans_urun', 'Referans ürün'), sutun('doz_form', 'Doz / form'), sutun('siparis_durumu', 'Sipariş durumu', 'tedarikten'), sutun('aciklama', 'Açıklama')]
      }
    ]
  },
  {
    kimlik: 'patent',
    ad: 'Patent Bilgileri',
    dosya: 'patent',
    alanlar: [],
    tablolar: [
      {
        kimlik: 'patentler',
        ad: 'Patentler',
        sutunlar: [sutun('patent_turu', 'Patent türü'), sutun('patent_no', 'Patent no'), sutun('talep_tarihi', 'Talep tarihi', 'tarih'), sutun('cevaplanma_tarihi', 'Cevaplanma tarihi', 'tarih'), sutun('inceleme_durumu', 'İnceleme durumu')]
      }
    ]
  },
  {
    kimlik: 'dmf_cep',
    ad: 'DMF / CEP Bilgileri',
    dosya: 'dmf_cep',
    alanlar: [],
    tablolar: [
      {
        kimlik: 'ureticiler',
        ad: 'Üreticiler',
        sutunlar: [sutun('uretici', 'Üretici'), sutun('dmf', 'DMF', 'var_yok_belge'), sutun('cep', 'CEP', 'var_yok_belge'), sutun('gelis_tarihi', 'Geliş tarihi', 'tarih'), sutun('degerlendirme', 'Değerlendirme')]
      }
    ]
  },
  {
    kimlik: 'grls',
    ad: 'GRLS ve Alternatif Kaynaklar',
    dosya: 'grls',
    alanlar: [],
    tablolar: [
      {
        kimlik: 'alternatif_kaynaklar',
        ad: 'Alternatif kaynaklar',
        sutunlar: [sutun('api_ureticisi', 'API üreticisi'), sutun('mensei', 'Menşei'), sutun('ilgili_urun', 'İlgili ürün'), sutun('kaynak', 'Kaynak'), sutun('durum_aciklama', 'Durum / açıklama')]
      }
    ]
  },
  {
    kimlik: 'formulasyon',
    ad: 'Formülasyon ve Üretim',
    dosya: 'formulasyon',
    alanlar: [alan('uretim_yontemi', 'Üretim yöntemi'), alan('uretim_formati', 'Üretim formatı')],
    tablolar: [{ kimlik: 'birim_formul', ad: 'Birim formül', sutunlar: [sutun('madde', 'Madde'), sutun('miktar', 'Miktar / tablet'), sutun('islev', 'İşlev')] }]
  },
  {
    kimlik: 'durum',
    ad: 'Proje Durumu ve Açıklamalar',
    dosya: 'genel',
    alanlar: [alan('formulasyon_aciklamasi', 'Formülasyon', 'aciklama'), alan('analitik_aciklamasi', 'Analitik', 'aciklama')],
    tablolar: []
  }
]

// ---- Projedeki hali (proje dosyalarının verisi) ----
// Bir dosyanın verisi: { bilgiBolumleri: { <bölüm kimliği>: ProjeBilgiBolumu } }. Bölümler, alanlar, sütunlar ve satırlar
// kimliklerine göre nesne olarak tutulur, sıraları ayrı listelerdedir: böylece iki kişinin farklı alanlardaki
// değişiklikleri birleştirmede (F1-08) ayrı alanlar olarak görülür. F2-16a: Bölümlerin Bilgiler sekmesindeki sırası
// (dosyalar arası) genel dosyasındaki bolumSirasi listesindedir; listeler kalıcı kimlikle birleşir (birlestirme.ts).

export interface ProjeBilgiAlani {
  ad: string
  tur: BilgiAlanTuru
  zorunlu?: true
  sablondan: boolean // false: kullanıcının bu projeye eklediği alan ("Bu projeye özel")
  deger: unknown // boş alan: null
  gecmis?: unknown[] // yalnızca aciklama türünde: önceki haller (F2-13)
  secenekler?: string[] // yalnızca liste ve coklu_secim türünde (F2-35a)
  birimler?: string[] // yalnızca sayi_birim türünde (F2-35a)
}

export interface ProjeBilgiSutunu {
  ad: string
  tur: BilgiSutunTuru
  sablondan: boolean
  secenekler?: string[] // F3-28: yalnızca kullanıcının sütununda; alanlardaki gibi
  birimler?: string[]
}

export interface ProjeBilgiTablosu {
  ad: string
  sablondan: boolean
  sutunSirasi: string[]
  sutunlar: Record<string, ProjeBilgiSutunu>
  satirSirasi: string[]
  satirlar: Record<string, Record<string, unknown>> // satır kimliği → sütun kimliği → değer
}

export interface ProjeBilgiBolumu {
  ad: string
  sablondan: boolean
  alanSirasi: string[]
  alanlar: Record<string, ProjeBilgiAlani>
  tabloSirasi: string[]
  tablolar: Record<string, ProjeBilgiTablosu>
}

export interface BilgiDosyasiVerisi {
  bilgiBolumleri: Record<string, ProjeBilgiBolumu>
  // Yalnızca genel dosyasında: bütün bölümlerin sırası (F2-16a). F2-16e: Bölüm silinince kimliği bu listeden çıkarılmaz
  // (okuma, dosyasında olmayan bölümü atlar): bölümün içeriği başka dosyada olduğu için, silme–değiştirme sorusunda bölüm
  // tutulursa yeri buradan bilinir. Bölümler taşınırken silinmiş bölümlerin kimlikleri yerineKoy ile korunur.
  bolumSirasi?: string[]
}

// Şablonun bölümlerinden yeni projenin dosya verilerini üretir (değerler boş, tablolar satırsız).
export function yeniProjeBilgiVerileri(bolumler: SablonBilgiBolumu[]): Record<BilgiDosyasi, BilgiDosyasiVerisi> {
  const veriler = Object.fromEntries(BILGI_DOSYALARI.map((d) => [d, { bilgiBolumleri: {} }])) as Record<BilgiDosyasi, BilgiDosyasiVerisi>
  veriler.genel.bolumSirasi = bolumler.map((b) => b.kimlik)
  bolumler.forEach((b) => {
    veriler[b.dosya].bilgiBolumleri[b.kimlik] = {
      ad: b.ad,
      sablondan: true,
      alanSirasi: b.alanlar.map((a) => a.kimlik),
      alanlar: Object.fromEntries(
        b.alanlar.map((a) => [a.kimlik, { ad: a.ad, tur: a.tur, ...(a.zorunlu ? { zorunlu: true as const } : {}), sablondan: true, deger: null, ...(a.tur === 'aciklama' ? { gecmis: [] } : {}) }])
      ),
      tabloSirasi: b.tablolar.map((t) => t.kimlik),
      tablolar: Object.fromEntries(
        b.tablolar.map((t) => [
          t.kimlik,
          {
            ad: t.ad,
            sablondan: true,
            sutunSirasi: t.sutunlar.map((s) => s.kimlik),
            sutunlar: Object.fromEntries(t.sutunlar.map((s) => [s.kimlik, { ad: s.ad, tur: s.tur, sablondan: true }])),
            satirSirasi: [],
            satirlar: {}
          }
        ])
      )
    }
  })
  return veriler
}

// Dosyanın verisindeki bir Bilgiler alanının değeri. Bölüm ya da alan yoksa (ör. alan şablona sonradan eklendi: eski
// projede "Proje türü", F2-12a) boş sayılır: null.
export function bilgiAlaniDegeri(dosyaVerisi: unknown, bolum: string, alan: string): unknown {
  const alt = (v: unknown, k: string): unknown => (nesneMi(v) && Object.hasOwn(v, k) ? v[k] : undefined)
  return alt(alt(alt(alt(alt(dosyaVerisi, 'bilgiBolumleri'), bolum), 'alanlar'), alan), 'deger') ?? null
}

// Okuma için sıralı görünüm.
export interface BilgiBolumuGorunumu {
  kimlik: string
  ad: string
  dosya: string
  sira: number // 1'den başlayan sırası (genel dosyasındaki bolumSirasi'ndan)
  sablondan: boolean
  alanlar: (ProjeBilgiAlani & { kimlik: string })[]
  tablolar: (Omit<ProjeBilgiTablosu, 'sutunlar' | 'satirlar'> & { kimlik: string; sutunlar: (ProjeBilgiSutunu & { kimlik: string })[]; satirlar: (Record<string, unknown> & { kimlik: string })[] })[]
}

const nesneMi = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

// F3-28: Kullanıcının sütunları hazır sütunların sağında (K7), tabloları bölümün hazır tablolarının altındadır.
const hazirlarOnce = <T extends { sablondan: boolean }>(liste: T[]): T[] => [...liste.filter((x) => x.sablondan !== false), ...liste.filter((x) => x.sablondan === false)]

const PROJE_TURU_ALANI = { ad: 'Proje türü', tur: 'proje_turu', sablondan: true, deger: null } as const
const onceliktenSonra = <T>(liste: T[], oncelikMi: (x: T) => boolean, yeni: T): T[] => {
  const yer = liste.findIndex(oncelikMi) + 1 || liste.length
  return [...liste.slice(0, yer), yeni, ...liste.slice(yer)]
}

type AlanGorunumu = BilgiBolumuGorunumu['alanlar'][number]
function projeTuruyle(bolum: string, alanlar: AlanGorunumu[]): AlanGorunumu[] {
  if (bolum !== 'genel' || alanlar.some((a) => a.kimlik === 'proje_turu')) return alanlar
  return onceliktenSonra(alanlar, (a) => a.kimlik === 'oncelik', { kimlik: 'proje_turu', ...PROJE_TURU_ALANI })
}

// F2-12a: genel dosyasının verisinde proje türünü değiştirir (boş metin: null). Alan eski projede yoksa sıraya
// Öncelik'ten sonra eklenerek oluşturulur. Girdi değişmez; yeni veri döner (diske yazma çağıranın işidir).
export function projeTurunuDegistir(genel: BilgiDosyasiVerisi, tur: string | null): BilgiDosyasiVerisi {
  const yeni = structuredClone(genel)
  const b = yeni.bilgiBolumleri.genel
  if (b === undefined) throw new Error('Genel Proje Bilgileri bölümü yok')
  b.alanlar.proje_turu ??= { ...PROJE_TURU_ALANI }
  if (!b.alanSirasi.includes('proje_turu')) b.alanSirasi = onceliktenSonra(b.alanSirasi, (k) => k === 'oncelik', 'proje_turu')
  b.alanlar.proje_turu.deger = tur?.trim() || null
  return yeni
}

// Proje dosyalarının verilerinden Bilgiler bölümlerini sırasıyla döndürür. Biçime uymayan bölümler atlanır; sıra
// listesinde olmayan bölüm (dosya sırasıyla, sonra kimliğe göre), alan, sütun ya da satır sona eklenir.
// F2-12a: "Proje türü" alanı, alan şablona eklenmeden oluşturulmuş projede de görünür: boş değerle, Öncelik'ten hemen
// sonra (Öncelik yoksa sonda). Dosyaya bir şey yazılmaz.
export function bilgiBolumleriniOku(dosyaVerileri: Partial<Record<string, unknown>>): BilgiBolumuGorunumu[] {
  const sonuc: BilgiBolumuGorunumu[] = []
  const sirali = <T>(sira: unknown, nesne: Record<string, T>): [string, T][] => {
    const liste = Array.isArray(sira) ? sira.filter((k): k is string => typeof k === 'string' && k in nesne) : []
    return [...liste, ...Object.keys(nesne).filter((k) => !liste.includes(k))].map((k) => [k, nesne[k]])
  }
  for (const [dosya, veri] of Object.entries(dosyaVerileri)) {
    if (!nesneMi(veri) || !nesneMi(veri.bilgiBolumleri)) continue
    for (const [kimlik, b] of Object.entries(veri.bilgiBolumleri)) {
      if (!nesneMi(b) || typeof b.ad !== 'string') continue
      const bolum = b as unknown as ProjeBilgiBolumu
      sonuc.push({
        kimlik,
        ad: bolum.ad,
        dosya,
        sira: 0,
        sablondan: bolum.sablondan === true,
        alanlar: projeTuruyle(kimlik, sirali(bolum.alanSirasi, nesneMi(bolum.alanlar) ? bolum.alanlar : {}).map(([k, a]) => ({ kimlik: k, ...a }))),
        tablolar: hazirlarOnce(sirali(bolum.tabloSirasi, nesneMi(bolum.tablolar) ? bolum.tablolar : {}).map(([k, t]) => ({
          kimlik: k,
          ad: t.ad,
          sablondan: t.sablondan,
          sutunSirasi: t.sutunSirasi,
          satirSirasi: t.satirSirasi,
          sutunlar: hazirlarOnce(sirali(t.sutunSirasi, nesneMi(t.sutunlar) ? t.sutunlar : {}).map(([sk, s]) => ({ kimlik: sk, ...s }))),
          satirlar: sirali(t.satirSirasi, nesneMi(t.satirlar) ? t.satirlar : {}).map(([rk, r]) => ({ kimlik: rk, ...r }))
        })))
      })
    }
  }
  const genel = dosyaVerileri.genel
  const liste = nesneMi(genel) && Array.isArray(genel.bolumSirasi) ? genel.bolumSirasi.filter((k): k is string => typeof k === 'string') : []
  const yer = (b: BilgiBolumuGorunumu): number => (liste.includes(b.kimlik) ? liste.indexOf(b.kimlik) : liste.length)
  const dosyaYeri = (b: BilgiBolumuGorunumu): number => {
    const i = (BILGI_DOSYALARI as readonly string[]).indexOf(b.dosya)
    return i < 0 ? BILGI_DOSYALARI.length : i
  }
  sonuc.sort((a, b) => yer(a) - yer(b) || dosyaYeri(a) - dosyaYeri(b) || (a.kimlik < b.kimlik ? -1 : a.kimlik > b.kimlik ? 1 : 0))
  sonuc.forEach((b, i) => (b.sira = i + 1))
  return sonuc
}
