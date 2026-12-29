import type { HamBolum } from './timeline.js'
import type { AktarimGenel, AktarimMenseiKarti, AktarimNotu, AktarimPatent, AktarimKaynak, AktarimUyarisi, AktarimDmfCep, AktarimSorusu } from './model.js'
import { OkumaIzi, hucreYazisi } from './iz.js'
import { uyMu } from './bos.js'
import { degerlendirmeYazisi } from './yerler.js'
import { adAnahtari } from './malzeme.js'
import { metinOku, tarihOku, bolumBul, tabloBasligi, tabloVeriSatirlari, degerYazisi } from './yardimci.js'

// Doz ve form (TASARIM "Excel alanlarının yeri"): rakam içeren bölümler Doz'a, kalanı Farmasötik form'a.
// Rakam içeren ilk ve son sözcük arasındaki sözcükler ve hemen ardındaki birim (mg, mL, mg/ml, %…) Doz'a girer.
const BIRIM_BICIMI = /^[A-Za-zµ%\/]{1,8}$/
// "180 mg/FİLM TABLET": birimden sonraki "/" bir birim ("mg/ml", "mcg/doz") değilse yalnızca ayraçtır.
const BIRIM_AYRACI = /(\d\s*(?:k?g|mg|mcg|µg|ml|l|iu|%))\s*\/\s*(?!(?:\d|(?:m?l|dl|k?g|mg|doz|saat|gün|m²|cm²)(?!\p{L})))/giu

export function dozVeForm(metin: string): { doz: string | null; form: string | null } {
  const sozcukler = metin.trim().replace(BIRIM_AYRACI, '$1 ').split(/\s+/).filter((x) => x !== '')
  const rakamli = sozcukler.map((x) => /\d/.test(x))
  const ilk = rakamli.indexOf(true)
  if (ilk < 0) return { doz: null, form: metin.trim() || null }
  let son = rakamli.lastIndexOf(true)
  if (son + 1 < sozcukler.length && BIRIM_BICIMI.test(sozcukler[son + 1]!)) son += 1
  const doz = sozcukler.slice(ilk, son + 1).join(' ')
  const form = [...sozcukler.slice(0, ilk), ...sozcukler.slice(son + 1)].join(' ')
  return { doz, form: form || null }
}

export interface GenelSonucu {
  genel: Omit<AktarimGenel, 'projeSorumlulari' | 'hedefBitisTarihi'>  // hedef bitiş Süreç Takibi sayfasındadır
  etkinMaddeApi: string | null
  sorumluHam: string | null  // Proje Sorumlusu hücresi (ayrıştırma F3-09'da)
}

// Genel Proje Bilgileri: etiket (A) → değer (B).
const GENEL_ETIKETLERI = new Set(['Ürün Adı', 'Proje Kodu', 'Etkin Madde', 'Proje Sorumlusu', 'Proje Başlangıç Tarihi', 'Doz / Farmasötik Form'])

export function genelBilgiOku(bolum: HamBolum | undefined, iz = new OkumaIzi()): GenelSonucu {
  const sonuc: GenelSonucu = {
    genel: { urunAdi: null, projeKodu: null, doz: null, farmasotikForm: null, baslangicTarihi: null },
    etkinMaddeApi: null,
    sorumluHam: null
  }
  if (!bolum) return sonuc
  for (const satir of bolum.satirlar) {
    const etiket = metinOku(satir[0] ?? null)
    if (etiket === null) continue
    const metin = () => iz.al(satir, 1, metinOku)
    if (GENEL_ETIKETLERI.has(etiket)) iz.okundu(satir, 0)
    switch (etiket) {
      case 'Ürün Adı': sonuc.genel.urunAdi = metin(); break
      case 'Proje Kodu': sonuc.genel.projeKodu = metin(); break
      case 'Etkin Madde': sonuc.etkinMaddeApi = metin(); break
      case 'Proje Sorumlusu': sonuc.sorumluHam = metin(); break
      case 'Proje Başlangıç Tarihi': sonuc.genel.baslangicTarihi = iz.al(satir, 1, tarihOku); break
      case 'Doz / Farmasötik Form': {
        const m = metin()
        if (m !== null) {
          const { doz, form } = dozVeForm(m)
          sonuc.genel.doz = doz
          sonuc.genel.farmasotikForm = form
        }
        break
      }
      default: break
    }
  }
  return sonuc
}

const PATENT_BASLIKLARI = ['Talep Edildiği Tarih', 'Cevaplanma Tarihi', 'İncelenme Durumu']
export const LISTEDEKI_INCELEME: readonly string[] = ['İncelendi', 'Cevap bekleniyor']

// Patent tabloları (Hammadde ve Bitmiş ürün). Tür, bölüm başlığından gelir.
export function patentOku(bolumler: HamBolum[], iz = new OkumaIzi()): AktarimPatent[] {
  const sonuc: AktarimPatent[] = []
  for (const bolum of bolumler) {
    if (!bolum.baslik.includes('PATENT BİLGİLERİ')) continue
    const tur = bolum.baslik.startsWith('BİTMİŞ') ? 'Bitmiş ürün' : 'Hammadde'
    const baslik = tabloBasligi(bolum, PATENT_BASLIKLARI)
    if (!baslik) continue
    for (const satir of tabloVeriSatirlari(bolum, baslik)) {
      const ad = iz.al(satir, 0, metinOku)
      const talep = iz.al(satir, baslik.sutunlar.get('Talep Edildiği Tarih'), tarihOku)
      const cevap = iz.al(satir, baslik.sutunlar.get('Cevaplanma Tarihi'), tarihOku)
      const durum = iz.al(satir, baslik.sutunlar.get('İncelenme Durumu'), metinOku)
      if (ad === null && talep === null && cevap === null && durum === null) continue
      sonuc.push({
        tur,
        ad,
        talepTarihi: talep,
        cevapTarihi: cevap,
        incelemeDurumu: durum,
        incelemeListede: durum !== null && LISTEDEKI_INCELEME.includes(durum)
      })
    }
  }
  return sonuc
}

const KAYNAK_BASLIKLARI = ['Ürün Adı', 'Hammadde Adı', 'Menşei', 'API Kaynak', 'Durum / Açıklama']

// Hammadde kaynak araştırması: API Kaynak → API üreticisi, Ürün Adı → İlgili ürün (TASARIM "Excel alanlarının yeri").
// Hammadde adı etkin maddeden farklıysa açıklamaya yazılır.
export function kaynakOku(bolumler: HamBolum[], etkinMadde: string | null = null, iz = new OkumaIzi()): AktarimKaynak[] {
  const bolum = bolumBul(bolumler, 'HAMMADDE KAYNAK ARAŞTIRMASI')
  if (!bolum) return []
  const baslik = tabloBasligi(bolum, KAYNAK_BASLIKLARI)
  if (!baslik) return []
  const sonuc: AktarimKaynak[] = []
  for (const satir of tabloVeriSatirlari(bolum, baslik)) {
    const oku = (ad: string) => iz.al(satir, baslik.sutunlar.get(ad), metinOku)
    const hammadde = oku('Hammadde Adı')
    const farkli = hammadde !== null && (etkinMadde === null || adAnahtari(hammadde) !== adAnahtari(etkinMadde))
    const kayit: AktarimKaynak = {
      apiUreticisi: oku('API Kaynak'),
      mensei: oku('Menşei'),
      ilgiliUrun: oku('Ürün Adı'),
      kaynak: null,
      durum: [oku('Durum / Açıklama'), farkli ? `Hammadde: ${hammadde}` : null].filter((x) => x !== null).join(' · ') || null
    }
    if (kayit.apiUreticisi || kayit.mensei || kayit.ilgiliUrun || kayit.durum) sonuc.push(kayit)
  }
  return sonuc
}

const DMF_BASLIKLARI = ['Kaynağı', 'Versiyon No', 'Geliş Tarihi', 'Durum / Açıklama']

export interface DmfCepSonucu {
  kartlar: AktarimMenseiKarti[]
  notlar: AktarimNotu[]
  uyarilar: AktarimUyarisi[]
}

export const URETICI_BELIRTILMEMIS = 'Üretici belirtilmemiş'

// "CEP" ile başlayan metin: "CEP YOK" / "CEPSİZ" → CEP yok (yanında başka yazı varsa hücre ayrıca nota gider); "CEP VAR" / "CEPLİ" → var, belge no yazmıyor; ötekiler →
// var ve belge no (metnin tamamı). CEP'le başlamıyorsa null.
const CEP_YOK = /^cep\s*(yok|siz)(?![a-z0-9])/
function cepOku(metin: string | null): AktarimDmfCep | null {
  const a = metin === null ? '' : adAnahtari(metin)
  if (!a.startsWith('cep')) return null
  if (CEP_YOK.test(a)) return { var: false, belgeNo: null }
  return { var: true, belgeNo: /^cep\s*(var|li)$/.test(a) ? null : metin }
}

// DMF tablosu: Kaynağı = üretici; her üretici için bir menşei kartı. Versiyon No → DMF;
// "U.Y" → DMF yok. Açıklamada ya da Versiyon No'da "CEP" ile başlayan metin → CEP; kalanlar üreticinin
// adıyla notlara.
export function dmfCepOku(bolumler: HamBolum[], kaynakAdi = 'Ürün Bilgisi · DMF BİLGİLERİ', iz = new OkumaIzi()): DmfCepSonucu {
  const sonuc: DmfCepSonucu = { kartlar: [], notlar: [], uyarilar: [] }
  const bolum = bolumBul(bolumler, 'DMF BİLGİLERİ')
  if (!bolum) return sonuc
  const baslik = tabloBasligi(bolum, DMF_BASLIKLARI)
  if (!baslik) return sonuc
  const basliklar = bolum.satirlar[baslik.satir]!
  const gorulen = new Map<string, AktarimMenseiKarti>()

  for (const satir of tabloVeriSatirlari(bolum, baslik)) {
    // A sütunu satır türüdür ("DMF"); başka bir şey yazıyorsa bilgi sayılır ve notlara gider.
    if (metinOku(satir[0] ?? null)?.toLocaleUpperCase('tr-TR') === 'DMF') iz.okundu(satir, 0)
    if (iz.kalanlar(satir).length === 0) continue
    const ureticiHam = iz.al(satir, baslik.sutunlar.get('Kaynağı'), metinOku)
    const versiyon = iz.al(satir, baslik.sutunlar.get('Versiyon No'), (v) => (uyMu(v) ? String(v).trim() : metinOku(v)))
    const gelis = iz.al(satir, baslik.sutunlar.get('Geliş Tarihi'), tarihOku)
    const aciklama = metinOku(satir[baslik.sutunlar.get('Durum / Açıklama') ?? -1] ?? null)

    const cepVersiyonu = cepOku(versiyon)
    let dmf: AktarimDmfCep | null = null
    if (versiyon !== null) {
      dmf = uyMu(versiyon) ? { var: false, belgeNo: null } : cepVersiyonu ? null : { var: true, belgeNo: versiyon }
    }
    const aciklamadaki = cepOku(aciklama)
    const uretici = ureticiHam ?? URETICI_BELIRTILMEMIS
    const notEt = (ad: string, metin: string) => sonuc.notlar.push({ baslik: `DMF · ${uretici} · ${ad}`, metin, kaynak: kaynakAdi, yer: { tur: 'degerlendirme', uretici, yazi: degerlendirmeYazisi(ad, metin) } })
    // İki hücre de CEP'i anlatıyorsa belge no'su olan yazılır; ikisinde de varsa açıklamadaki (sertifika numarası oradadır).
    const cep = aciklamadaki !== null && (cepVersiyonu === null || aciklamadaki.belgeNo !== null) ? aciklamadaki : cepVersiyonu
    // Hücrenin söylediği yazılan CEP'ten farklıysa ya da "CEP YOK"un yanında başka yazı varsa hücre nota gider.
    const cepteVar = (okunan: AktarimDmfCep, metin: string) => okunan.var === cep!.var
      && (okunan.var ? okunan.belgeNo === null || okunan.belgeNo === cep!.belgeNo : adAnahtari(metin).replace(CEP_YOK, '') === '')
    if (cepVersiyonu !== null && !cepteVar(cepVersiyonu, versiyon!)) notEt('Versiyon No', versiyon!)
    if (aciklamadaki !== null && cepteVar(aciklamadaki, aciklama!)) iz.okundu(satir, baslik.sutunlar.get('Durum / Açıklama')!)
    // Kalan açıklama, başlıksız sütun ve okunamayan hücreler notlara.
    for (const i of iz.kalanlar(satir)) {
      notEt(metinOku(basliklar[i] ?? null) ?? `${i + 1}. sütun`, hucreYazisi(satir[i]!))
      iz.okundu(satir, i)
    }

    const mevcut = ureticiHam === null ? undefined : gorulen.get(adAnahtari(ureticiHam))
    if (mevcut) {
      // Aynı üreticinin ikinci satırı: karttaki boş bilgiler dolar, farklı olanlar notlara yazılır.
      sonuc.uyarilar.push({ kod: 'dmf-ayni-uretici', metin: `${uretici} DMF tablosunda birden çok kez geçiyor; tek kartta birleştirildi, farklı bilgiler notlara yazıldı.`, kaynak: kaynakAdi })
      sonuc.notlar.push(...kartaKat(mevcut, { uretici, dmf, cep, gelisTarihi: gelis, lotlar: [] }, kaynakAdi))
      continue
    }
    const kart: AktarimMenseiKarti = { uretici, dmf, cep, gelisTarihi: gelis, lotlar: [] }
    if (ureticiHam !== null) gorulen.set(adAnahtari(ureticiHam), kart)
    sonuc.kartlar.push(kart)
  }
  return sonuc
}

// Aynı üreticinin ikinci kartını birinciye katar: boş alan dolar, lotlar eklenir, farklı dolu alanlar not olarak döner.
export function kartaKat(hedef: AktarimMenseiKarti, ek: AktarimMenseiKarti, kaynak: string): AktarimNotu[] {
  const notlar: AktarimNotu[] = []
  const belge = (d: AktarimDmfCep) => (d.var ? (d.belgeNo ?? 'Var') : 'Yok')
  // Belge sürümü üreticinin Değerlendirme'sine gider (F4-32); ikinci bir geliş tarihi notlarda kalır.
  const notEt = (ad: string, metin: string) => {
    const uretici = hedef.uretici ?? URETICI_BELIRTILMEMIS
    notlar.push({ baslik: `DMF · ${hedef.uretici} · ${ad}`, metin, kaynak, ...(ad === 'Geliş tarihi' ? {} : { yer: { tur: 'degerlendirme' as const, uretici, yazi: degerlendirmeYazisi(ad, metin) } }) })
  }
  for (const alan of ['dmf', 'cep'] as const) {
    const e = ek[alan]
    if (e === null) continue
    if (hedef[alan] === null) hedef[alan] = e
    else if (belge(hedef[alan]!) !== belge(e)) notEt(alan.toLocaleUpperCase('en'), belge(e))
  }
  if (hedef.gelisTarihi === null) hedef.gelisTarihi = ek.gelisTarihi
  else if (ek.gelisTarihi !== null && ek.gelisTarihi !== hedef.gelisTarihi) notEt('Geliş tarihi', degerYazisi(ek.gelisTarihi, 'gelisTarihi'))
  hedef.lotlar.push(...ek.lotlar)
  return notlar
}

// Üreticisi boş kart için soru (TASARIM "Yazı isteyen soru"): dosyadaki öteki üreticiler önerilir.
export function bosUreticiSorusu(kartlar: AktarimMenseiKarti[], kart: number, kaynak: string): AktarimSorusu {
  const k = kartlar[kart]!
  const taninan = [k.dmf?.belgeNo, k.cep?.belgeNo, ...k.lotlar.map((l) => l.lot && `Lot ${l.lot}`)].filter((x) => x).join(', ')
  return {
    kod: `uretici-bos:${kart}`,
    baslik: 'DMF / CEP · Üretici',
    aciklama: `Dosyada üretici adı boş${taninan === '' ? '' : ` (${taninan})`}.`,
    onerilen: 'belirtilmemis',
    kaynak,
    secenekler: [
      { kimlik: 'belirtilmemis', ad: URETICI_BELIRTILMEMIS, aciklama: 'Kart bu adla açılır; adı sonra değiştirebilirsiniz.' },
      {
        kimlik: 'yazin', ad: 'Üretici adını yazın', aciklama: 'Kart yazdığınız adla açılır.',
        yazi: { ad: 'Üretici adı', tur: 'uretici', kart, oneriler: kartlar.flatMap((x) => (x.uretici === null || x.uretici === URETICI_BELIRTILMEMIS ? [] : [x.uretici])) }
      }
    ]
  }
}
