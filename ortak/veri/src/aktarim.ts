import { isDeepStrictEqual } from 'node:util'
import type { AktarimDmfCep, AktarimLot, AktarimMenseiKarti, AktarimMiktar, AktarimNotu, AktarimProjesi, AktarimSiparis } from '../../raporlar/src/aktarim/model'
import { aktarimHedefi, ayniAd, BAGSIZ, kartinDmfSatiri, REFERANS_URUN, SORUMLU_ALANLARI, sorumluYazisi, URETICI_BELIRTILMEMIS, type AktarimHedefi } from './aktarimModeli'
import { bagSatirlari, type BelgeDurumu } from './baglar'
import { bilgiBolumleriniOku, BILGI_DOSYALARI, yeniProjeBilgiVerileri, type BilgiDosyasiVerisi, type ProjeBilgiBolumu, type ProjeBilgiTablosu } from './bilgiBolumleri'
import { yeniKimlik } from './bilgiDuzenleme'
import { DURUM_BOLUMU, DURUM_KUTULARI, durumAciklamasiniDegistir, durumAciklamasiOku } from './durumAciklamasi'
import { gorevTarihHesaplari } from './gorevHesaplari'
import { gorevEkle } from './gorevNumarasi'
import { KISI_ROLLERI } from './kisiListesi'
import type { Sablon } from './sablon'
import { bosLotSatiri, bosTedarikSatiri, etkinMaddeEkle, etkinMaddeVerisi, menseiEkle, siparisDurumuKurali, tedarikKategorileri, tedarikKategorisiEkle, tedarikVerisi, type EtkinMadde, type EtkinMaddeMetni, type EtkinMaddeVerisi, type LotSatiri, type Mensei, type SiparisTarihleri, type TedarikSatiri, type TedarikVerisi } from './siparis'
import { projeGorevleri, yeniProjeOlustur, type ProjeBolumu, type ProjeGorevi, type ProjeGorevleriVerisi, type ProjeOlusturmaDenemesi, type YeniProjeAyarlari, type YeniProjeSonucu } from './yeniProje'

// F3-17, F3-18: Excel aktarım modelinin (ortak/raporlar, model.ts; önizlemenin son hali) proje dosyalarına yazılması
// (TASARIM.md "Excel alanlarının yeri" ve "Excel'den aktarma ekranları").
// - Yeni proje ve var olan proje aynı işlevden geçer (aktarimiUygula): yeni proje, şablondan gelen boş projeye
//   aktarımdır. Bu dosyada ağa yazılmaz; yeni projeyi yeniProje.ts, var olan projeyi program kendi merkezi yazma
//   işleviyle yazar.
// - Yalnızca modelin programdaki halinden (AktarimHedefi.mevcut) farklı ve dolu olan bilgileri yazılır: kullanıcının
//   önizlemede seçmediği hiçbir dolu alan değişmez.
// - Yeri bildirilen not (AktarimNotu.yer, F4-32) oraya yazılır, notlara yazılmaz (F4-43): var olan yazı durur, gelen altına
//   (Değerlendirme'de yanına) eklenir; hedefte aynısı varsa yinelenmez. Yeri bulunamazsa not, notlara yazılır.
// - Projede yeri olmayan bilgi (kullanıcının sildiği alan ya da bölüm, kaydedilemeyen süre) notlara yazılır.
export const AKTARIM_NOTLARI_ALANI = "Excel'den aktarılan notlar"

type Nesne = Record<string, unknown>
const BELGE_ADLARI: Record<string, string> = { dmf: 'DMF', cep: 'CEP', gelis_tarihi: 'Geliş tarihi' }
const bos = (v: unknown): boolean => v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0)
const degisti = (m: unknown, y: unknown): boolean => !bos(y) && !isDeepStrictEqual(m ?? null, y)
// Yerine yazılan notlar (F4-43). Excel hücresindeki satır sonları programdaki gibi olur.
const EXCELDEN = "Excel'den: "
const satirli = (s: string): string => s.replace(/\r\n?/g, '\n')
// yazi, metnin satırları arasında olduğu gibi var mı; aktarımın başa yazdığı "Excel'den: " sayılmaz.
const satirlardaVar = (metin: string, yazi: string): boolean => `\n${satirli(metin).replaceAll(`\n${EXCELDEN}`, '\n').replace(/^Excel'den: /, '')}\n`.includes(`\n${yazi}\n`)
const doluAlanlar = (n: Nesne): Nesne => Object.fromEntries(Object.entries(n).filter(([, v]) => !bos(v)))
const degisenAlanlar = (m: Nesne, y: Nesne): Nesne => Object.fromEntries(Object.entries(y).filter(([k, v]) => degisti(m[k], v)))
const miktar = (m: AktarimMiktar | null) => (m === null ? null : { sayi: m.deger, birim: m.birim ?? '' })
const belgeYazisi = (b: AktarimDmfCep): string => (b.var ? (b.belgeNo ?? 'Var') : 'Yok')
const tarihYazisi = (t: string): string => (/^\d{4}-\d{2}-\d{2}$/.test(t) ? t.split('-').reverse().join('.') : t)
const yazisi = (v: unknown): string => {
  if (typeof v === 'number') return String(v).replace('.', ',')
  if (typeof v === 'object' && v !== null) return Object.values(v).filter((x) => !bos(x)).map(yazisi).join(' / ')
  return tarihYazisi(String(v))
}

// Sipariş satırının yeni hali. Durum yalnızca tarih değiştiyse kurala göre yenilenir (elle girilen durum kalır); yeni
// satırda sipariş ve geliş tarihi yoksa boştur.
function siparisSatiri<S extends SiparisTarihleri>(satir: S, alanlar: Nesne, yeni: boolean): S {
  if (yeni && bos(alanlar.siparis_tarihi) && bos(alanlar.gelis_tarihi)) return { ...satir, ...alanlar, durum: { metin: '', elle: false } }
  return yeni || 'siparis_tarihi' in alanlar || 'gelis_tarihi' in alanlar ? siparisDurumuKurali(satir, alanlar as Partial<Omit<S, 'durum'>>) : { ...satir, ...alanlar }
}

class Aktarim {
  private readonly bilgiler: Partial<Record<string, BilgiDosyasiVerisi>>
  private etkinMaddeler: EtkinMaddeVerisi
  private etkinMadde: string | null
  private tedarik: TedarikVerisi
  private gorevler: ProjeGorevleriVerisi
  private readonly notlar: string[] = [] // alanı ya da bölümü olmayan bilgiler
  private readonly yerlesen = new Set<AktarimNotu>() // yerine yazılan ya da orada zaten yazan notlar
  private readonly mevcut: AktarimProjesi

  constructor(private readonly hedef: AktarimHedefi, private readonly proje: AktarimProjesi, private readonly simdi: Date) {
    const v = structuredClone(hedef.veriler)
    this.bilgiler = Object.fromEntries(BILGI_DOSYALARI.map((d) => [d, v[d] as BilgiDosyasiVerisi]))
    this.etkinMaddeler = etkinMaddeVerisi(v.etkin_madde)
    this.etkinMadde = hedef.etkinMadde
    this.tedarik = tedarikVerisi(v.tedarik)
    this.gorevler = v.gorevler as ProjeGorevleriVerisi
    this.mevcut = hedef.mevcut
  }

  uygula(): Record<string, unknown> {
    this.genelBilgiler()
    this.tabloyaYaz('patent', 'patentler', 'Patent Bilgileri', this.mevcut.patentler, this.proje.patentler, (s) => ({ patent_turu: s.tur, patent_no: s.ad, talep_tarihi: s.talepTarihi, cevaplanma_tarihi: s.cevapTarihi, inceleme_durumu: s.incelemeDurumu }))
    this.tabloyaYaz('grls', 'alternatif_kaynaklar', 'GRLS ve Alternatif Kaynaklar', this.mevcut.kaynaklar, this.proje.kaynaklar, (s) => ({ api_ureticisi: s.apiUreticisi, mensei: s.mensei, ilgili_urun: s.ilgiliUrun, kaynak: s.kaynak, durum_aciklama: s.durum }))
    this.etkinMaddeKarti()
    for (const k of this.proje.menseiKartlari) this.menseiKarti(k)
    for (const s of this.proje.siparisler) this.siparis(s, this.mevcut.siparisler, ayniAd(s.kategori, 'Referans ürün'))
    for (const s of this.proje.referansUrunler) this.siparis(s, this.mevcut.referansUrunler, true)
    this.kutuNotlari()
    this.etkinMaddeNotlari()
    this.gorevleriYaz()
    this.notlariYaz()
    const { veriler } = this.hedef
    const yeni: Record<string, unknown> = { ...this.bilgiler, etkin_madde: this.etkinMaddeler, tedarik: this.tedarik, gorevler: this.gorevler }
    // Boş bölüm ({}) ile hiç satırı olmayan bölüm aynıdır: karşılaştırma okunan halleriyle yapılır.
    const once: Record<string, unknown> = { ...veriler, etkin_madde: etkinMaddeVerisi(veriler.etkin_madde), tedarik: tedarikVerisi(veriler.tedarik) }
    return Object.fromEntries(Object.entries(yeni).filter(([d, v]) => !isDeepStrictEqual(once[d], v)))
  }

  private notEt(baslik: string, deger: unknown): void {
    this.notlar.push(`${baslik}: ${yazisi(deger)}`)
  }

  // ---- Bilgiler bölümleri ----

  private bolum(kimlik: string): ProjeBilgiBolumu | undefined {
    return Object.values(this.bilgiler).find((d) => d?.bilgiBolumleri?.[kimlik] !== undefined)?.bilgiBolumleri[kimlik]
  }

  private alan(bolum: string, kimlik: string, ad: string, m: unknown, y: unknown): void {
    if (!degisti(m, y)) return
    const a = this.bolum(bolum)?.alanlar?.[kimlik]
    if (a === undefined) this.notEt(ad, y)
    else a.deger = y
  }

  private genelBilgiler(): void {
    const [m, y] = [this.mevcut.genel, this.proje.genel]
    this.alan('genel', 'urun_adi', 'Ürün adı', m.urunAdi, y.urunAdi)
    this.alan('genel', 'proje_kodu', 'Proje kodu', m.projeKodu, y.projeKodu)
    this.alan('genel', 'doz', 'Doz', m.doz, y.doz)
    this.alan('genel', 'farmasotik_form', 'Farmasötik form', m.farmasotikForm, y.farmasotikForm)
    this.alan('genel', 'baslangic_tarihi', 'Proje başlangıç tarihi', m.baslangicTarihi, y.baslangicTarihi)
    this.alan('genel', 'hedef_bitis_tarihi', 'Hedef bitiş tarihi', m.hedefBitisTarihi, y.hedefBitisTarihi)
    for (const rol of KISI_ROLLERI) {
      const kisiler = (p: AktarimProjesi): string => sorumluYazisi(p.genel.projeSorumlulari.filter((s) => s.rol === rol))
      this.alan('sorumlular', SORUMLU_ALANLARI[rol], rol, kisiler(this.mevcut), kisiler(this.proje))
    }
    const [mf, yf] = [this.mevcut.formulasyon, this.proje.formulasyon]
    this.alan('formulasyon', 'uretim_yontemi', 'Üretim yöntemi', mf.uretimYontemi, yf.uretimYontemi)
    this.alan('formulasyon', 'uretim_formati', 'Üretim formatı', mf.uretimFormati, yf.uretimFormati)
    if (!degisti(mf.projeDurumu, yf.projeDurumu)) return
    if (this.bilgiler.genel?.bilgiBolumleri[DURUM_BOLUMU]?.alanlar?.[DURUM_KUTULARI.formulasyon] === undefined) this.notEt('Durum açıklaması (Formülasyon)', yf.projeDurumu)
    else this.bilgiler.genel = durumAciklamasiniDegistir(this.bilgiler.genel, 'formulasyon', yf.projeDurumu!, this.simdi) as unknown as BilgiDosyasiVerisi
  }

  private tablo(bolum: string, tablo: string): ProjeBilgiTablosu | undefined {
    return this.bolum(bolum)?.tablolar?.[tablo]
  }

  // Tabloya satır ekler, kimliğini döndürür; tablo yoksa (bölümü silinmiş) null.
  private satirEkle(bolum: string, tablo: string, satir: Nesne): string | null {
    const t = this.tablo(bolum, tablo)
    if (t === undefined) return null
    const sira = bilgiBolumleriniOku(this.bilgiler).find((b) => b.kimlik === bolum)!.tablolar.find((x) => x.kimlik === tablo)!.satirlar.map((s) => s.kimlik)
    const kimlik = yeniKimlik([...sira, ...(t.satirSirasi ?? [])])
    t.satirlar = { ...t.satirlar, [kimlik]: satir }
    t.satirSirasi = [...sira, kimlik]
    return kimlik
  }

  private tabloyaYaz<S extends { kimlik?: string }>(bolum: string, tablo: string, ad: string, mevcut: S[], satirlar: S[], sutunlar: (s: S) => Nesne): void {
    for (const s of satirlar) {
      const m = mevcut.find((x) => x.kimlik !== undefined && x.kimlik === s.kimlik)
      if (m !== undefined) Object.assign(this.tablo(bolum, tablo)!.satirlar[m.kimlik!], degisenAlanlar(sutunlar(m), sutunlar(s)))
      else {
        const yeni = doluAlanlar(sutunlar(s))
        if (Object.keys(yeni).length > 0 && this.satirEkle(bolum, tablo, yeni) === null) this.notEt(ad, yeni)
      }
    }
  }

  // ---- Etkin madde, menşei kartları ve lotlar ----

  // Etkin madde kartı; yoksa ilk gerektiğinde açılır.
  private kart(): EtkinMadde {
    if (this.etkinMadde === null) {
      const s = etkinMaddeEkle(this.etkinMaddeler, { api_adi: this.proje.etkinMadde.api })
      this.etkinMaddeler = s.veri
      this.etkinMadde = s.kimlik
    }
    return this.etkinMaddeler.etkinMaddeler[this.etkinMadde]
  }

  private etkinMaddeKarti(): void {
    const alanlar = (p: AktarimProjesi): Nesne => ({ api_adi: p.etkinMadde.api, api_formu: p.etkinMadde.formu, bcs_sinifi: p.etkinMadde.bcs, hedef_psd: p.etkinMadde.hedefPsd })
    for (const [k, v] of Object.entries(degisenAlanlar(alanlar(this.mevcut), alanlar(this.proje)))) {
      const a = this.kart().alanlar[k]
      if (a === undefined) this.notEt(`Etkin madde · ${k}`, v)
      else a.deger = v
    }
  }

  // Her üretici için menşei kartı ve ona bağlı DMF / CEP kaydı.
  private menseiKarti(k: AktarimMenseiKarti): void {
    const m = this.mevcut.menseiKartlari.find((x) => k.kimlik !== undefined && x.kimlik === k.kimlik)
    const uretici = k.uretici ?? URETICI_BELIRTILMEMIS
    const belgeler = (x: AktarimMenseiKarti | undefined): Nesne => ({ dmf: x?.dmf, cep: x?.cep, gelis_tarihi: x?.gelisTarihi })
    const belge = degisenAlanlar(belgeler(m), belgeler(k))
    const lotlar = k.lotlar.map((l) => ({ l, m: m?.lotlar.find((x) => l.kimlik !== undefined && x.kimlik === l.kimlik) })).filter(({ l, m }) => m === undefined || !isDeepStrictEqual(l, m))
    let satir = m?.kimlik?.startsWith(BAGSIZ) ? m.kimlik.slice(BAGSIZ.length) : null
    const notlar = this.degerlendirmeNotlari(uretici, m, satir)
    if (m !== undefined && Object.keys(belge).length === 0 && lotlar.length === 0 && notlar.length === 0) return

    const em = this.kart()
    let mensei: Mensei
    if (m === undefined || satir !== null) {
      const s = menseiEkle(this.etkinMaddeler, this.etkinMadde!, { uretici })
      this.etkinMaddeler = s.veri
      mensei = s.veri.etkinMaddeler[this.etkinMadde!].menseiler[s.kimlik]
    } else {
      mensei = em.menseiler[m.kimlik!]
      satir = kartinDmfSatiri(this.hedef.veriler, mensei)
    }
    if (m === undefined || satir !== null || Object.keys(belge).length > 0 || notlar.length > 0) {
      satir ??= this.satirEkle('dmf_cep', 'ureticiler', { uretici })
      const kayit = satir === null ? undefined : this.tablo('dmf_cep', 'ureticiler')?.satirlar[satir]
      if (kayit === undefined) for (const [ad, v] of Object.entries(belge)) this.notEt(`DMF / CEP · ${uretici} · ${BELGE_ADLARI[ad]}`, ad === 'gelis_tarihi' ? v : belgeYazisi(v as AktarimDmfCep))
      else {
        for (const [ad, v] of Object.entries(belge)) kayit[ad] = ad === 'gelis_tarihi' ? v : belgeDurumu(kayit[ad], v as AktarimDmfCep)
        for (const n of notlar) {
          kayit.degerlendirme = bos(kayit.degerlendirme) ? n.yer!.yazi : `${String(kayit.degerlendirme).trim()} · ${n.yer!.yazi}`
          this.yerlesen.add(n)
        }
        if (Object.keys(belge).length > 0 || notlar.length > 0 || m === undefined || m.kimlik!.startsWith(BAGSIZ)) mensei.dmf_satiri = satir
      }
    }
    for (const { l, m: eski } of lotlar) this.lot(mensei, l, eski)
  }

  // Üreticinin Değerlendirme'sine eklenecek notlar; orada zaten yazan eklenmez.
  private degerlendirmeNotlari(uretici: string, m: AktarimMenseiKarti | undefined, bagsiz: string | null): AktarimNotu[] {
    const notlar = this.proje.notlar.filter((n) => n.yer?.tur === 'degerlendirme' && n.yer.uretici === uretici)
    if (notlar.length === 0) return []
    const mensei = m === undefined || bagsiz !== null ? undefined : this.etkinMaddeler.etkinMaddeler[this.etkinMadde!].menseiler[m.kimlik!]
    const satir = bagsiz ?? (mensei === undefined ? null : kartinDmfSatiri(this.hedef.veriler, mensei))
    let metin = ` · ${String((satir === null ? undefined : this.tablo('dmf_cep', 'ureticiler')?.satirlar[satir]?.degerlendirme) ?? '').trim()} · `
    return notlar.filter((n) => {
      const yeni = !metin.includes(` · ${n.yer!.yazi} · `)
      if (yeni) metin += `${n.yer!.yazi} · `
      else this.yerlesen.add(n)
      return yeni
    })
  }

  private lot(mensei: Mensei, l: AktarimLot, m: AktarimLot | undefined): void {
    const alanlar = (x: AktarimLot): Nesne => ({ lot: x.lot, miktar: x.miktar, gelis_tarihi: x.gelisTarihi, skt: x.skt, d10: x.d10, d50: x.d50, d90: x.d90, kalite_degerlendirmesi: x.kaliteDegerlendirmesi })
    const { miktar: gelen, ...oteki } = m === undefined ? doluAlanlar(alanlar(l)) : degisenAlanlar(alanlar(m), alanlar(l))
    if (gelen === undefined && Object.keys(oteki).length === 0) return
    const kimlik = m?.kimlik ?? yeniKimlik([...Object.keys(mensei.satirlar), ...mensei.satirSirasi])
    const eski: LotSatiri = mensei.satirlar[kimlik] ?? bosLotSatiri()
    mensei.satirlar[kimlik] = siparisSatiri(eski, { ...oteki, ...(gelen === undefined ? {} : { miktar: { ...eski.miktar, gelen: miktar(gelen as AktarimMiktar) } }) }, m === undefined)
    if (m === undefined) mensei.satirSirasi.push(kimlik)
  }

  // ---- Tedarik ----

  // referans: satır bir referans ürüne bağlıdır; ürünün açıklaması ürünün kendi kaydındadır.
  private siparis(s: AktarimSiparis, mevcut: AktarimSiparis[], referans: boolean): void {
    const m = mevcut.find((x) => s.kimlik !== undefined && x.kimlik === s.kimlik)
    const alanlar = (x: AktarimSiparis): Nesne => ({ siparis_miktari: miktar(x.miktar), siparis_tarihi: x.siparisTarihi, gelis_tarihi: x.gelisTarihi, skt: x.skt })
    const degisen = m === undefined ? doluAlanlar(alanlar(s)) : degisenAlanlar(alanlar(m), alanlar(s))
    const siparissiz = m?.kimlik?.startsWith(BAGSIZ) === true
    const satir = m === undefined || siparissiz ? undefined : this.tedarik.satirlar[m.kimlik!]
    let urun = siparissiz ? m!.kimlik!.slice(BAGSIZ.length) : (satir?.referans_urun ?? null)
    if (urun !== null && this.tablo('referans', 'referans_urunler')?.satirlar[urun] === undefined) urun = null
    const yeniBag = referans && (m === undefined || !ayniAd(m.kategori, 'Referans ürün')) // kategori önizlemede seçilmiş de olabilir
    if (yeniBag) {
      urun = this.referansUrun(s)
      Object.assign(degisen, { kategori: REFERANS_URUN, referans_urun: urun })
    }

    if (degisti(m?.aciklama, s.aciklama)) {
      if (urun === null) degisen.aciklama = s.aciklama
      else this.urunAciklamasi(urun, s.aciklama!, yeniBag)
    }
    if (!referans && degisti(m?.kategori, s.kategori)) degisen.kategori = this.kategori(s.kategori!)
    // F4-17a: Dosyada geldiği yazıp tarihi yazmayan sipariş ("+", "GELDİ"). Tarihten bulunamadığı için elle girilmiş gibi yazılır;
    // sonradan girilen tarih durumu bozmaz. Var olan satırda yalnızca önizlemede durumu değişmişse yazılır.
    const geldi = s.durum === 'Temin edildi' && bos(s.gelisTarihi) && m?.durum !== 'Temin edildi'
    const durumla = (x: TedarikSatiri): TedarikSatiri => (geldi ? { ...x, durum: { metin: 'Temin edildi', elle: true } } : x)
    if (satir !== undefined) this.tedarik.satirlar[m!.kimlik!] = durumla(siparisSatiri(satir, degisen, false))
    else if (m === undefined || geldi || Object.keys(degisen).length > 0) {
      const kimlik = yeniKimlik([...Object.keys(this.tedarik.satirlar), ...this.tedarik.satirSirasi])
      const yeni: Partial<TedarikSatiri> = { malzeme: s.ad, ...(siparissiz ? { kategori: REFERANS_URUN, referans_urun: urun } : {}) }
      this.tedarik.satirlar[kimlik] = durumla(siparisSatiri({ ...bosTedarikSatiri(), ...yeni }, degisen, true))
      this.tedarik.satirSirasi.push(kimlik)
    }
  }

  // Yeni siparişin referans ürünü: adı aynı olan ürün, yoksa yeni ürün.
  private referansUrun(s: AktarimSiparis): string | null {
    const ayni = [...bagSatirlari(this.bilgiler as Nesne, 'referans_urunler')].find(([, u]) => ayniAd(u.ad, s.ad))
    return ayni?.[0] ?? this.satirEkle('referans', 'referans_urunler', { referans_urun: s.ad })
  }

  // Aynı ürünün ikinci siparişindeki farklı açıklama eklenir; ötekini silmez.
  private urunAciklamasi(urun: string, aciklama: string, ekle: boolean): void {
    const kayit = this.tablo('referans', 'referans_urunler')!.satirlar[urun]
    const eski = typeof kayit.aciklama === 'string' ? kayit.aciklama : ''
    if (!ekle || eski === '') kayit.aciklama = aciklama
    else if (!eski.split(' · ').includes(aciklama) && eski !== aciklama) kayit.aciklama = `${eski} · ${aciklama}`
  }

  private kategori(ad: string): string {
    const var_ = tedarikKategorileri(this.tedarik).find((k) => ayniAd(k.ad, ad))
    if (var_ !== undefined) return var_.kimlik
    const s = tedarikKategorisiEkle(this.tedarik, ad)
    this.tedarik = s.veri
    return s.kimlik
  }

  // ---- Görevler ----

  private gorevleriYaz(): void {
    const planlilar: { kimlik: string; baslangic: string | null; bitis: string | null }[] = []
    for (const y of this.proje.gorevler) {
      const m = this.mevcut.gorevler.find((x) => y.kimlik !== undefined && x.kimlik === y.kimlik)
      let kimlik = m?.kimlik
      if (kimlik === undefined) {
        const gruplar = Object.values(this.gorevler.gruplar)
        const grup = gruplar.find((g) => g.no === y.grup) ?? this.gorevler.gruplar[this.gorevler.grupSirasi[0]]
        const s = gorevEkle(this.gorevler, { ad: y.ad, grup: grup.no })
        this.gorevler = s.veri
        kimlik = s.kimlik
      }
      const g: ProjeGorevi = this.gorevler.gorevler[kimlik]
      const sure = y.planlananSure
      let plan = degisti(m?.planlananBaslangic, y.planlananBaslangic) || degisti(m?.planlananBitis, y.planlananBitis)
      if (degisti(m?.planlananSure, sure)) {
        if (Number.isInteger(sure) && sure! > 0) {
          g.sure = sure
          plan = true
        }
        else this.notEt(`${y.no === null ? y.ad : `Görev ${y.no} · ${y.ad}`} · Planlanan süre (gün)`, sure) // programda süre tam gündür
      }
      const sorumlu = sorumluYazisi(y.sorumlular)
      if (degisti(sorumluYazisi(m?.sorumlular ?? []), sorumlu)) g.sorumlu = sorumlu
      if (degisti(m?.gerceklesenBaslangic, y.gerceklesenBaslangic)) g.gerceklesen_baslangic = y.gerceklesenBaslangic
      if (degisti(m?.aciklama, y.aciklama)) g.aciklama = y.aciklama
      // Durum ile gerçekleşen bitiş birlikte değişir: tamamlanmamış görevde bitiş tarihi durmaz.
      if (y.durum !== (m?.durum ?? 'Başlamadı')) Object.assign(g, { durum: y.durum }, y.gerceklesenBitis === null && g.gerceklesen_bitis == null ? {} : { gerceklesen_bitis: y.gerceklesenBitis })
      else if (degisti(m?.gerceklesenBitis, y.gerceklesenBitis)) g.gerceklesen_bitis = y.gerceklesenBitis
      if (plan) planlilar.push({ kimlik, baslangic: y.planlananBaslangic, bitis: y.planlananBitis })
    }
    // Planlanan tarih, hesaplanan tarihten farklıysa elle girilmiş olarak yazılır; aynıysa hesaba bırakılır. Böylece
    // süresi değişen görevin değişmemesi gereken bitişi de olduğu gibi kalır.
    for (const { kimlik, baslangic, bitis } of planlilar) {
      const g = this.gorevler.gorevler[kimlik]
      if (baslangic !== null && gorevTarihHesaplari(this.gorevler)[kimlik].planlananBaslangic !== baslangic) g.planlanan_baslangic = baslangic
      if (bitis !== null && gorevTarihHesaplari(this.gorevler)[kimlik].planlananBitis !== bitis) g.planlanan_bitis = bitis
    }
  }

  // ---- Yeri olan notlar (F4-43) ----

  // "Etkin madde siparişi" ve "Patent" kutuları: yazı "Excel'den: " ile başlar, tarihi aktarımın günüdür. Kullanıcının değiştirdiği ya
  // da sildiği yazı "Önceki açıklamalar"dadır; yeniden eklenmez.
  private kutuNotlari(): void {
    const genel = this.bilgiler.genel
    if (genel?.bilgiBolumleri[DURUM_BOLUMU]?.alanlar === undefined) return
    for (const kutu of ['formulasyon', 'analitik', 'etkinMaddeSiparisi', 'patent'] as const) {
      const notlar = this.proje.notlar.filter((n) => n.yer?.tur === 'kutu' && n.yer.kutu === kutu)
      if (notlar.length === 0 || ((kutu === 'formulasyon' || kutu === 'analitik') && genel.bilgiBolumleri[DURUM_BOLUMU].alanlar[DURUM_KUTULARI[kutu]] === undefined)) continue
      const { guncel, gecmis } = durumAciklamasiOku(this.bilgiler.genel, kutu)
      const metin = this.altinaEkle(guncel?.metin ?? '', notlar, EXCELDEN, gecmis.map((g) => g.metin))
      if (metin !== null) this.bilgiler.genel = durumAciklamasiniDegistir(this.bilgiler.genel, kutu, metin, this.simdi) as unknown as BilgiDosyasiVerisi
    }
  }

  // Etkin madde kartının uzun metinleri. etkinMadde null ise not aktarımın kartınadır; kartı silinmişse notlara yazılır.
  private etkinMaddeNotlari(): void {
    const hedefler = new Map<string, { kart: string | null; alan: EtkinMaddeMetni; notlar: AktarimNotu[] }>()
    for (const n of this.proje.notlar) {
      if (n.yer?.tur !== 'etkinMadde') continue
      const { alan, etkinMadde: kart } = n.yer
      const anahtar = `${alan}|${kart ?? ''}`
      if (!hedefler.has(anahtar)) hedefler.set(anahtar, { kart, alan, notlar: [] })
      hedefler.get(anahtar)!.notlar.push(n)
    }
    for (const { kart, alan, notlar } of hedefler.values()) {
      const em = kart === null ? this.kart() : this.etkinMaddeler.etkinMaddeler[kart]
      if (em === undefined) continue
      const metin = this.altinaEkle(em[alan] ?? '', notlar)
      if (metin !== null) em[alan] = metin
    }
  }

  // Aynı yere giden notlar, sırasıyla ve ayrı satırlarda, var olan yazının altına eklenir. Eklenecek yoksa null.
  private altinaEkle(eski: string, notlar: readonly AktarimNotu[], onEk = '', onceki: readonly string[] = []): string | null {
    const yeni: string[] = []
    for (const n of notlar) {
      const yazi = satirli(n.yer!.yazi).trimEnd()
      if (yazi !== '' && ![eski, ...onceki, yeni.join('\n')].some((m) => satirlardaVar(m, yazi))) yeni.push(yazi)
      this.yerlesen.add(n)
    }
    if (yeni.length === 0) return null
    const eklenen = onEk + yeni.join('\n')
    return eski.trim() === '' ? eklenen : `${eski.trimEnd()}\n${eklenen}`
  }

  // ---- Notlar ----

  // Genel Proje Bilgileri'ndeki "Excel'den aktarılan notlar" alanı ("Bu projeye özel"). Yazılacak not yoksa alan
  // eklenmez; alanda zaten yazan not yinelenmez.
  private notlariYaz(): void {
    const { alanlar, alanSirasi } = this.bilgiler.genel!.bilgiBolumleri.genel
    let alan = Object.values(alanlar).find((a) => !a.sablondan && a.tur === 'uzun_metin' && a.ad === AKTARIM_NOTLARI_ALANI)
    let metin = typeof alan?.deger === 'string' ? alan.deger.trimEnd() : ''
    const yersiz = this.proje.notlar.filter((n) => !this.yerlesen.has(n)).map((n) => `${n.baslik}: ${n.metin}`)
    for (const n of [...yersiz, ...this.notlar]) if (!`\n${metin}\n`.includes(`\n${n}\n`)) metin = metin === '' ? n : `${metin}\n${n}`
    if (metin === '' || metin === alan?.deger) return
    if (alan === undefined) {
      const kimlik = yeniKimlik([...Object.keys(alanlar), ...alanSirasi])
      alan = alanlar[kimlik] = { ad: AKTARIM_NOTLARI_ALANI, tur: 'uzun_metin', sablondan: false, deger: null }
      alanSirasi.push(kimlik)
    }
    alan.deger = metin
  }
}

// Seçilen belge bilgisi; programdaki versiyon (ve "Yok" seçilince belge no) silinmez.
function belgeDurumu(eski: unknown, y: AktarimDmfCep): BelgeDurumu {
  const b: BelgeDurumu = { durum: null, belge_no: null, versiyon: null, ...(eski as Partial<BelgeDurumu> | null | undefined) }
  return { ...b, durum: y.var ? 'Var' : 'Yok', ...(y.belgeNo === null ? {} : { belge_no: y.belgeNo }) }
}

// Önizlemenin son halini projeye uygular; değişen dosyalar döner (dosya → yeni verisi). Girdi değişmez. Aynı dosyalar
// ikinci kez aktarılırsa hiçbir dosya değişmez.
export function aktarimiUygula(hedef: AktarimHedefi, proje: AktarimProjesi, simdi: Date): Record<string, unknown> {
  return new Aktarim(hedef, proje, simdi).uygula()
}

// Yeni projenin ilk verileri: şablondan gelen boş projeye aktarım. Şablon görevleri numarasıyla bulunur.
export function aktarilanProjeVerileri(proje: AktarimProjesi, sablon: Sablon, simdi: Date): Partial<Record<ProjeBolumu, unknown>> {
  const bosProje = { ...yeniProjeBilgiVerileri(sablon.bilgiler), gorevler: projeGorevleri(sablon), etkin_madde: {}, tedarik: {} }
  const gorevler = proje.gorevler.map((g) => (g.no !== null && Object.hasOwn(bosProje.gorevler.gorevler, String(g.no)) ? { ...g, kimlik: String(g.no) } : g))
  return aktarimiUygula(aktarimHedefi(bosProje, { etkinMadde: { ...proje.etkinMadde, api: null }, menseiKartlari: [] }), { ...proje, gorevler }, simdi)
}

// F3-17: Aktarılan projeyi ortak klasörde oluşturur (yeniProje.ts kuralları). deneme: aynı aktarımın bütün denemelerinde
// aynı nesne verilir; yarıda kalan proje tamamlanır, tamamlanmış proje ikinci kez yazılmaz.
export async function aktarilanProjeyiOlustur(kok: string, proje: AktarimProjesi, deneme: ProjeOlusturmaDenemesi, ayar: Omit<YeniProjeAyarlari, 'veriler' | 'urunAdi' | 'deneme'> = {}): Promise<YeniProjeSonucu | { durum: 'geçersiz istek'; hata: string }> {
  if (bos(proje.genel.urunAdi?.trim())) return { durum: 'geçersiz istek', hata: 'URUN_ADI_BOS' }
  return yeniProjeOlustur(kok, { ...ayar, deneme, veriler: (sablon) => aktarilanProjeVerileri(proje, sablon, ayar.tarih ?? new Date()) })
}
