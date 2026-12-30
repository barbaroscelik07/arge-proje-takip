// Excel aktarımının modeli: dosyalardan okunan bilgilerin programdaki yerlerine göre düzenlenmiş hali.
// Ham okunuş (sayfa.ts, timeline.ts, durum.ts) yorumlanmadan döner; bu türler yorumlanmış sonucu tutar.
// F3-06 … F3-09 bu türleri doldurur. Tarihler ISO (yyyy-mm-dd), SKT programdaki gibi ay (yyyy-mm) metni olarak,
// sayılar sayı olarak tutulur.
import type { BilgiDosyasi, DurumKutusu, EtkinMaddeMetni, KisiRolu } from '../../../veri/src/index.js'

// Önizlemedeki soru. Başlık, açıklama ve seçenek açıklamaları onaylı "2 Önizleme" çizimindeki gibidir (ortak bileşen
// SoruListesi'nin istediği bilgiler). Önerilen seçenek ilk sıradadır.
export interface AktarimSorusu {
  kod: string        // kararlı kimlik; önizleme ve testler bu kimliği kullanır
  baslik: string     // ör. "Görev 5 · Hammadde analizleri"
  aciklama: string   // ör. "Bitiş tarihi dolu (27.04.2026) ama tamamlanma %90."
  secenekler: AktarimSecenegi[]
  onerilen: string   // önerilen seçeneğin kimliği
  kaynak: string     // yapı bilgisi (sayfa ve satır), değer içermez
}

export interface AktarimSecenegi {
  kimlik: string
  ad: string
  aciklama: string   // ör. "Durum dosyasından"
  degisiklikler?: AktarimDegisikligi[] // seçilince modele yazılır; yoksa model olduğu gibi kalır
  not?: { baslik: string; metin: string; etkinMaddeAdi?: string; programdaki?: boolean } // seçilmezse notlara yazılır (hiçbir değer kaybolmaz)
  yazi?: AktarimYazisi // seçilince yazı kutusu açılır; boş ya da geçersiz yazıda önerilen seçenek geçerlidir
}

// Modelde bir yere değer yazma. yol: ör. ['siparisler', 3, 'gelisTarihi']. rol verilirse yol bir sorumlu listesidir ve
// yalnızca o roldeki kişiler değişir.
export interface AktarimDegisikligi {
  yol: Array<string | number>
  deger: unknown
  rol?: KisiRolu
}

export type AktarimYazisi = { ad: string; oneriler: string[] } & (
  | { tur: 'uretici'; kart: number }
  | { tur: 'yuzde'; gorev: number; temel: { aciklama: string | null; gerceklesenBaslangic: string | null; gerceklesenBitis: string | null } }
)

// Kullanıcıya bildirilen, soru sorulmayan durum (ör. mükerrer kayıt, eksik bilgi).
export interface AktarimUyarisi {
  kod: string
  metin: string
  kaynak: string
}

// Notun programdaki yeri (F4-32; TASARIM "'Excel'den aktarılan notlar'ın yerlerine taşınması"). yazi: yerine yazılacak metin.
// Yazı hedefte zaten varsa yeniden eklenmez; hedef doluysa altına eklenir.
export type AktarimNotYeri = { yazi: string } & (
  | { tur: 'kutu'; kutu: DurumKutusu } // başına "Excel'den: " yazılır, tarihi aktarımın günüdür
  | { tur: 'etkinMadde'; alan: EtkinMaddeMetni; etkinMadde: string | null } // projedeki kartın kimliği; null: aktarımın kartı
  | { tur: 'degerlendirme'; uretici: string } // DMF / CEP'te o üreticinin Değerlendirme'si; ad, modeldeki karttaki gibi
)

// Programda ayrı alanı olmayan ya da ayrıştırılamayan bilgi. yer yoksa "Excel'den aktarılan notlar" alanına yazılır.
export interface AktarimNotu {
  baslik: string
  metin: string
  kaynak: string
  yer?: AktarimNotYeri
  etkinMaddeAdi?: string // not, etkin maddenin başka bir yazılışıysa o ad
  programdaki?: boolean // o ad dosyadan değil programdansa
}

export interface AktarimMiktar {
  deger: number
  birim: string | null     // birim yazılmamışsa null; önizlemede uyarılır
}

export interface AktarimSorumlu {
  ad: string
  rol: KisiRolu
}

// Genel Proje Bilgileri ve Proje Sorumluları. Ürün adı ve proje kodu dosyadan gelir.
export interface AktarimGenel {
  urunAdi: string | null
  projeKodu: string | null
  doz: string | null
  farmasotikForm: string | null
  baslangicTarihi: string | null
  hedefBitisTarihi: string | null
  projeSorumlulari: AktarimSorumlu[]
}

// Patent Bilgileri: Hammadde ya da Bitmiş ürün tablosundaki bir satır.
export interface AktarimPatent {
  kimlik?: string  // yalnızca var olan projeden gelen satırda: programdaki satırın kimliği (F3-13)
  tur: 'Hammadde' | 'Bitmiş ürün'
  ad: string | null
  talepTarihi: string | null
  cevapTarihi: string | null
  incelemeDurumu: string | null  // metin olduğu gibi; listede yoksa gri yazılır
  incelemeListede: boolean
}

// DMF / CEP: üretici başına bir kayıt (menşei kartının parçası).
export interface AktarimDmfCep {
  var: boolean
  belgeNo: string | null
}

// Menşei kartı: Etkin Madde sekmesinde üretici başına bir kart. Batch / SKT satırları (lotlar) buraya bağlanır.
export interface AktarimMenseiKarti {
  kimlik?: string  // yalnızca var olan projeden gelen satırda: programdaki satırın kimliği (F3-13)
  uretici: string | null         // boşsa önizlemede sorulur; kart "Üretici belirtilmemiş" adıyla açılır
  dmf: AktarimDmfCep | null
  cep: AktarimDmfCep | null
  gelisTarihi: string | null
  lotlar: AktarimLot[]
}

// Etkin madde lotu (Etkin Madde sekmesi; durum dosyasındaki lot tablosu ve Batch / SKT satırları).
export interface AktarimLot {
  kimlik?: string  // yalnızca var olan projeden gelen satırda: programdaki satırın kimliği (F3-13)
  uretici: string | null
  lot: string | null
  miktar: AktarimMiktar | null
  gelisTarihi: string | null
  skt: string | null
  d10: number | null
  d50: number | null
  d90: number | null
  kaliteDegerlendirmesi: string | null
}

// GRLS ve Alternatif Kaynaklar satırı (API üreticisi, Menşei, İlgili ürün, Kaynak, Durum / açıklama).
export interface AktarimKaynak {
  kimlik?: string  // yalnızca var olan projeden gelen satırda: programdaki satırın kimliği (F3-13)
  apiUreticisi: string | null
  mensei: string | null
  ilgiliUrun: string | null
  kaynak: string | null          // GRLS, Üretici teklifi, Literatür ya da serbest metin
  durum: string | null
}

// Tedarik satırı (etkin madde dışındaki siparişler: yardımcı madde, referans ürün, standart, kolon, reaktif, impürite).
export interface AktarimSiparis {
  kimlik?: string  // yalnızca var olan projeden gelen satırda: programdaki satırın kimliği (F3-13)
  kategori: string | null        // addan önerilir; anlaşılamazsa null (zorunlu değil)
  ad: string
  miktar: AktarimMiktar | null
  siparisTarihi: string | null
  gelisTarihi: string | null
  skt: string | null
  durum: 'Sipariş edilecek' | 'Sipariş edildi' | 'Temin edildi' | 'İptal' | null
  aciklama: string | null
}

// Etkin Madde sekmesi: API adı, formu, BCS sınıfı ve hedef PSD.
export interface AktarimEtkinMadde {
  api: string | null
  formu: string | null
  bcs: string | null
  hedefPsd: { d10: string | null; d50: string | null; d90: string | null } | null  // serbest metin, ör. "≤ 5"
}

// Görev durumu: programdaki beş durumun aynısı.
export type AktarimGorevDurumu = 'Başlamadı' | 'Devam ediyor' | 'Beklemede' | 'Tamamlandı' | 'Uygulanamaz'

// Görev (Görevler sekmesi): 32 şablon görevinden biri ya da şablonda olmayan yeni satır.
export interface AktarimGorev {
  kimlik?: string  // yalnızca var olan projeden gelen satırda: programdaki satırın kimliği (F3-13)
  no: number | null              // şablon numarası; yeni satırda null
  ad: string
  grup: number | null
  sorumlular: AktarimSorumlu[]
  planlananBaslangic: string | null
  planlananSure: number | null   // boşsa null; proje başına tek uyarı yazılır
  planlananBitis: string | null
  gerceklesenBaslangic: string | null
  gerceklesenBitis: string | null
  durum: AktarimGorevDurumu
  yuzde: number | null
  aciklama: string | null        // yüzde ve tarih notları buraya yazılır
}

// Formülasyon ve Üretim ile Proje Durumu ve Açıklamalar (Formülasyon kutusu).
export interface AktarimFormulasyon {
  uretimYontemi: string | null
  uretimFormati: string | null
  projeDurumu: string | null
}

// Bir dosya çiftinden (ya da tekinden) çıkan tek proje. Kaynak sayfa yalnızca yapı bilgisidir.
export interface AktarimProjesi {
  kaynakSayfa: string
  genel: AktarimGenel
  patentler: AktarimPatent[]
  menseiKartlari: AktarimMenseiKarti[]
  kaynaklar: AktarimKaynak[]
  siparisler: AktarimSiparis[]
  etkinMadde: AktarimEtkinMadde
  referansUrunler: AktarimSiparis[]
  formulasyon: AktarimFormulasyon
  gorevler: AktarimGorev[]
  notlar: AktarimNotu[]
  zatenVar?: AktarimNotu[] // programda aynısı kayıtlı olduğu için alınmayan bilgiler; yazılmaz, önizlemede görünür
  etkinMaddeler?: Array<{ kimlik: string; ad: string }> // yalnızca var olan projede: projedeki bütün etkin madde kartları
  uyarilar: AktarimUyarisi[]
  sorular: AktarimSorusu[]
}

// Boş bir proje: okuyucular ve testler bu iskeleti doldurur.
export function bosAktarimProjesi(kaynakSayfa: string): AktarimProjesi {
  return {
    kaynakSayfa,
    genel: { urunAdi: null, projeKodu: null, doz: null, farmasotikForm: null, baslangicTarihi: null, hedefBitisTarihi: null, projeSorumlulari: [] },
    patentler: [],
    menseiKartlari: [],
    kaynaklar: [],
    siparisler: [],
    etkinMadde: { api: null, formu: null, bcs: null, hedefPsd: null },
    referansUrunler: [],
    formulasyon: { uretimYontemi: null, uretimFormati: null, projeDurumu: null },
    gorevler: [],
    notlar: [],
    uyarilar: [],
    sorular: []
  }
}

// Bilgi dosyası adları (ortak/veri) ile aktarım alanlarının hangi dosyaya düştüğü; önizlemede gruplamak için.
export type AktarimBolgesi = BilgiDosyasi | 'genel_sorumlu' | 'gorev'
