import { readdir, stat } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { kisiListesiniOku, sonSablonuOku, tedarikKategorileri, VARSAYILAN_SABLON_V1, type KisiListesi, type ProjeOzeti, type Sablon } from '@arge/veri'
import { adAnahtari, aktarimProjesiKur, dosyalariEsle, formBasligindanAd, genelBilgiOku, metinOku, okuDurumProjesi, okuTimeline, onizlemeHazirla, ortakSozcukler, projeAdiBul, tanimaTuru, xlsxOku, type AktarimOnizlemesi, type AktarimProjesi, type AktarimSiparis, type HamDurumProje, type HamTimeline, type SoruCevabi } from '@arge/raporlar'
import type { AktarimCevabi, AktarimDegisikligi, AktarimDosyaOgesi, AktarimDurumu, AktarimKutusu, AktarimOnizlemeProjesi, AktarimOnizlemeSonucu, AktarimSatiri, AktarimYapilacakIslem, OzetSatiri } from '../kopru'
import type { AktarilacakProje } from './aktarimIsi'
import { aktarimTabani, type AktarimTabani } from './aktarimYazma'
import type { OtomatikKayit } from './otomatikKayit'
import type { VeriOrtami } from './veriIsleyicileri'

// F3-19, F3-20: "Excel'den aktar" ekranının ana süreçteki oturumu (TASARIM.md "Excel'den aktarma ekranları" 1, 2, 5, 6):
// okunan dosyalar, eşleştirme satırları ve önizlemedeki cevaplar. Excel dosyaları yalnızca okunur, projelere hiçbir şey
// yazılmaz. Ekran her işlemin sonunda oturumun yeni halini alır.
// - Yeni eklenen dosya, yalnızca eşleşmemiş ve kullanıcının elle ayırmadığı satırlarla eşleşir; kullanıcının değiştirdiği
//   ad, işlem ve proje korunur.
// - Kullanıcı bir işlem seçmediyse işlem ada göre kendiliğinden gelir: aynı adlı proje programda varsa "Atla".
// - Cevaplar satırın dosyasına, adına, işlemine ve projesine bağlıdır; biri değişince silinir.
// - Önizleme hazırlanırken satırlar değişmez. Önizlenen işlem ve proje sabit kalır: başka bilgisayarda aynı adlı proje
//   açılması satırı kendiliğinden "Atla" yapmaz, cevapları silmez (DEN-172).

// Eşleştirilen öğe: Timeline dosyası ya da durum dosyasının bir sayfası (her sayfa bir projedir).
interface Oge extends AktarimDosyaOgesi {
  dosyaAdi: string // ad aranırken kullanılan ad
  timeline?: HamTimeline
  durum?: HamDurumProje
  urunAdi: string | null // Timeline › Ürün Adı
  baslik: string | null // Timeline başlığındaki ad
  ilkHucre: string | null // durum sayfasının ilk hücresi
}

interface OkunanDosya {
  yol: string
  ad: string
  taraf: AktarimKutusu | null // null: tanınmadı
  ogeler: Oge[]
  taninmayan: AktarimDurumu['taninmayan']
}

interface Satir {
  kimlik: string
  timeline: string | null // öğe kimliği
  durum: string | null
  ad: string | null // kullanıcının yazdığı ad
  islem: AktarimYapilacakIslem | null // kullanıcının seçtiği işlem
  proje: string | null // kullanıcının seçtiği proje
  onizlenen: { islem: AktarimYapilacakIslem; proje: string | null } | null // son önizlemedeki hali; satır değişince boşalır
  benzer: boolean // adlar birebir aynı değil ya da aynı ad birden çok dosyada
  elle: boolean // dosyaları kullanıcı eşleştirdi ya da ayırdı
}

interface Onizleme {
  imza: string
  dosyadaki: AktarimProjesi
  taban: AktarimTabani | null // var olan projede
  okunamadi: boolean
  cevaplar: Record<string, SoruCevabi>
  kategoriler: Record<string, string>
  bakildi: boolean
}

const EXCEL = /\.(xlsx|xlsm|xls)$/i
const OFFICE_GECICI = /^~\$/ // Excel'in açık dosyalar için koyduğu gizli dosya
const TARAF_ADLARI: Record<AktarimKutusu, { kutu: string; alindi: string }> = { timeline: { kutu: 'Timeline', alindi: 'Timeline dosyalarına' }, durum: { kutu: 'Durum', alindi: 'Durum dosyalarına' } }
const DUZENLER: Record<AktarimKutusu, string> = { timeline: 'Timeline', durum: 'durum' }
const anahtar = (ad: string): string => adAnahtari(ad).replace(/\s+/g, '') // eşleştirmedeki karşılaştırma (dosyalariEsle)
const dosyaAnahtari = (yol: string): string => resolve(yol).toLocaleLowerCase('tr')

export class AktarimOturumu {
  private readonly dosyalar = new Map<string, OkunanDosya>()
  private readonly ogeler = new Map<string, Oge>()
  private satirlar: Satir[] = []
  private yanlisKutu: { ad: string; kutu: AktarimKutusu }[] = [] // o kutuya bırakılmış, öteki düzendeki dosyalar
  private bosKlasor = false // seçilen klasörde Excel dosyası yok
  private readonly onizlemeler = new Map<string, Onizleme>()
  private listeler: { sablon: Sablon; kisiler: KisiListesi } | null = null
  private no = 0
  private sira = 0
  private hazirlaniyor = false // önizleme hazırlanıyor

  constructor(
    private readonly o: VeriOrtami,
    private readonly oto: OtomatikKayit,
    private readonly ozetler: () => Promise<OzetSatiri[]>
  ) {}

  private yeniKimlik = (): string => `a${++this.no}`

  // ---- Dosyalar ----

  async dosyaEkle(kutu: AktarimKutusu, yollar: readonly string[]): Promise<AktarimDurumu> {
    const yeniler: Oge[] = []
    for (const yol of await this.dosyalariBul(yollar)) {
      const eski = this.dosyalar.get(dosyaAnahtari(yol))
      if (eski !== undefined && eski.ogeler.length > 0) continue // aynı dosya iki kez eklenmez; tanınmayan yeniden denenir
      const d = await this.oku(yol)
      this.dosyalar.set(dosyaAnahtari(yol), d)
      for (const x of d.ogeler) this.ogeler.set(x.kimlik, x)
      yeniler.push(...d.ogeler)
      if (d.taraf !== null && d.taraf !== kutu) this.yanlisKutu.push({ ad: d.ad, kutu })
    }
    this.esle(yeniler)
    return this.durum()
  }

  // Klasörlerin (alt klasörleriyle) içindeki Excel dosyaları; dosyalar olduğu gibi. Excel'in geçici dosyaları atlanır.
  private async dosyalariBul(yollar: readonly string[]): Promise<string[]> {
    const bulunan: string[] = []
    for (const yol of yollar) {
      const klasorMu = await stat(yol).then((s) => s.isDirectory(), () => false)
      if (!klasorMu) bulunan.push(yol)
      else {
        const icindeki = await this.klasordekiler(yol)
        if (icindeki.dosyalar.length === 0 && icindeki.okundu) this.bosKlasor = true
        bulunan.push(...icindeki.dosyalar)
      }
    }
    return bulunan.filter((yol) => !OFFICE_GECICI.test(basename(yol)))
  }

  // Okunamayan (alt) klasör ötekileri etkilemez; sessizce atlanmaz, açılamayanlarda adıyla görünür.
  private async klasordekiler(yol: string): Promise<{ dosyalar: string[]; okundu: boolean }> {
    const icerik = await readdir(yol, { withFileTypes: true }).catch(() => null)
    const k = dosyaAnahtari(yol)
    if (icerik === null) {
      this.dosyalar.set(k, { yol, ad: basename(yol), taraf: null, ogeler: [], taninmayan: [{ ad: basename(yol), neden: 'acilamadi' }] })
      return { dosyalar: [], okundu: false }
    }
    this.dosyalar.delete(k)
    const sonuc = { dosyalar: [] as string[], okundu: true }
    for (const d of icerik.sort((a, b) => a.name.localeCompare(b.name, 'tr', { numeric: true }))) {
      if (d.isDirectory()) {
        const alt = await this.klasordekiler(join(yol, d.name))
        sonuc.dosyalar.push(...alt.dosyalar)
        sonuc.okundu &&= alt.okundu
      } else if (d.isFile() && EXCEL.test(d.name) && !OFFICE_GECICI.test(d.name)) sonuc.dosyalar.push(join(yol, d.name))
    }
    return sonuc
  }

  private async oku(yol: string): Promise<OkunanDosya> {
    const ad = basename(yol)
    const sonuc = (taraf: AktarimKutusu | null, ogeler: Oge[], taninmayan: OkunanDosya['taninmayan'] = []): OkunanDosya => ({ yol, ad, taraf, ogeler, taninmayan })
    if (!EXCEL.test(ad)) return sonuc(null, [], [{ ad, neden: 'duzen' }])
    const sayfalar = await xlsxOku(yol).catch(() => null)
    if (sayfalar === null) return sonuc(null, [], [{ ad, neden: 'acilamadi' }])
    const oge = (x: Partial<Oge>): Oge => ({ kimlik: this.yeniKimlik(), ad, dosyaAdi: ad, urunAdi: null, baslik: null, ilkHucre: null, ...x })
    const tur = tanimaTuru(sayfalar)
    if (tur === 'timeline') {
      try {
        const timeline = okuTimeline(sayfalar)
        return sonuc('timeline', [oge({ timeline, urunAdi: genelBilgiOku(timeline.bolumler.find((b) => b.baslik === 'GENEL PROJE BİLGİLERİ')).genel.urunAdi, baslik: formBasligindanAd(timeline.formBasligi) })])
      } catch {
        return sonuc(null, [], [{ ad, neden: 'duzen' }]) // ürün bilgisi sayfası yok
      }
    }
    if (tur === 'taninmayan') return sonuc(null, [], [{ ad, neden: 'duzen' }])
    // Durum düzeninde olmayan dolu sayfa sessizce atlanmaz: tanınmayanlarda sayfa adıyla görünür.
    const dolu = sayfalar.filter((s) => Array.from({ length: s.satirSayisi }, (_, r) => r + 1).some((r) => Array.from({ length: s.sutunSayisi }, (_, c) => c + 1).some((c) => metinOku(s.deger(r, c)) !== null)))
    const projeler = dolu.filter((s) => tanimaTuru([s]) === 'durum')
    return sonuc(
      'durum',
      projeler.map((s) => oge({ durum: okuDurumProjesi(s), ilkHucre: metinOku(s.deger(1, 1)), ...(projeler.length > 1 ? { ad: `${ad} · ${s.ad}`, dosyaAdi: `${ad.replace(EXCEL, '')} ${s.ad}` } : {}) })),
      dolu.filter((s) => !projeler.includes(s)).map((s) => ({ ad: `${ad} · ${s.ad}`, neden: 'duzen' }))
    )
  }

  // ---- Eşleştirme ----

  private ortak(): Set<string> {
    return ortakSozcukler([...this.dosyalar.values()].filter((d) => d.ogeler.length > 0).map((d) => d.ad))
  }

  // Dosyalardan bulunan proje adı; hiçbir yerde yoksa dosyanın adı.
  private bulunanAd(timeline: Oge | undefined, durum: Oge | undefined, ortak: Set<string>): { ad: string; dosyaAdindan: boolean } {
    const dosyaAdi = (timeline ?? durum)!.dosyaAdi
    const { ad, kaynak } = projeAdiBul({ timelineUrunAdi: timeline?.urunAdi, timelineBaslik: timeline?.baslik, durumIlkHucre: durum?.ilkHucre, dosyaAdi }, ortak)
    return { ad: ad ?? dosyaAdi.replace(EXCEL, ''), dosyaAdindan: ad === null || kaynak === 'dosya-adi' }
  }

  private esle(yeniler: readonly Oge[]): void {
    if (yeniler.length === 0) return
    const ortak = this.ortak()
    const serbest = this.satirlar.filter((s) => !s.elle && (s.timeline === null || s.durum === null))
    const girdiler = (taraf: AktarimKutusu) => [
      ...serbest.filter((s) => s[taraf] !== null).map((s) => ({ dosyaAdi: s[taraf]!, ad: s.ad ?? this.ogeAdi(this.ogeler.get(s[taraf]!)!, ortak) })),
      ...yeniler.filter((x) => x[taraf] !== undefined).map((x) => ({ dosyaAdi: x.kimlik, ad: this.ogeAdi(x, ortak) }))
    ]
    const sonuclar = dosyalariEsle(girdiler('timeline'), girdiler('durum')).map((e): Satir => {
      const t = serbest.find((s) => s.timeline !== null && s.timeline === e.timeline)
      const d = serbest.find((s) => s.durum !== null && s.durum === e.durum)
      const eski = t ?? d
      return { kimlik: eski?.kimlik ?? this.yeniKimlik(), timeline: e.timeline, durum: e.durum, ad: t?.ad ?? d?.ad ?? null, islem: t?.islem ?? d?.islem ?? null, proje: t?.proje ?? d?.proje ?? null, onizlenen: null, benzer: e.adiKontrolEt, elle: false }
    })
    const yerinde = this.satirlar.flatMap((s) => (serbest.includes(s) ? sonuclar.filter((y) => y.kimlik === s.kimlik) : [s]))
    this.satirlar = [...yerinde, ...sonuclar.filter((y) => !yerinde.includes(y))]
  }

  private ogeAdi = (x: Oge, ortak: Set<string>): string => (x.timeline !== undefined ? this.bulunanAd(x, undefined, ortak) : this.bulunanAd(undefined, x, ortak)).ad

  async degistir(d: AktarimDegisikligi): Promise<AktarimDurumu> {
    if (this.hazirlaniyor) return this.durum()
    if (d.tur === 'uyarilariKapat') {
      this.yanlisKutu = []
      this.bosKlasor = false
    } else {
      const s = this.satirlar.find((x) => x.kimlik === d.satir)
      if (s !== undefined) {
        s.onizlenen = null
        if (d.tur === 'ad') s.ad = d.ad.trim() || s.ad
        else if (d.tur === 'islem') s.islem = d.islem
        else if (d.tur === 'proje') s.proje = d.proje
        else this.dosyaSec(s, d.taraf, d.dosya)
      }
    }
    return this.durum()
  }

  // Satırın o taraftaki dosyasını değiştirir. Satırdan çıkan dosya kendi satırına geçer; seçilen dosyanın eski satırı
  // boş kalırsa kalkar.
  private dosyaSec(s: Satir, taraf: AktarimKutusu, dosya: string | null): void {
    const eski = s[taraf]
    if (dosya === eski || (dosya === null && s[taraf === 'timeline' ? 'durum' : 'timeline'] === null)) return
    if (dosya !== null) {
      const sahibi = this.satirlar.find((x) => x[taraf] === dosya)
      if (sahibi === undefined || (sahibi.timeline !== null && sahibi.durum !== null)) return // eşleşmiş dosya seçilemez
      this.satirlar = this.satirlar.filter((x) => x !== sahibi)
    }
    Object.assign(s, { [taraf]: dosya, benzer: false, elle: true })
    if (eski !== null) {
      const yeni: Satir = { kimlik: this.yeniKimlik(), timeline: null, durum: null, ad: null, islem: null, proje: null, onizlenen: null, benzer: false, elle: true }
      yeni[taraf] = eski
      this.satirlar.splice(this.satirlar.indexOf(s) + 1, 0, yeni)
    }
  }

  // ---- Ekranın gördüğü hal ----

  async durum(): Promise<AktarimDurumu> {
    // F3-24: Çöpteki projeler listede ve "Programda var" denetiminde yoktur. Önizlenmiş proje sonradan çöpe taşındıysa satır
    // olduğu gibi kalır; aktarımda "Proje çöp kutusunda." yazar. (Arşiv henüz yoktur.)
    const tumu = (await this.ozetler()).map(({ kimlik, ozet }) => {
      const o = ozet as Partial<ProjeOzeti> | null
      return { kimlik, ad: metinOku((o?.urun_adi ?? null) as string | null) ?? '', copte: (o?.copte ?? null) !== null }
    })
    const projeler = tumu.filter((p) => !p.copte)
    const ortak = this.ortak()
    const oge = (k: string | null): Oge | undefined => (k === null ? undefined : this.ogeler.get(k))
    const goster = (x: Oge | undefined): AktarimDosyaOgesi | null => (x === undefined ? null : { kimlik: x.kimlik, ad: x.ad })
    const satirlar = this.satirlar.map((s): AktarimSatiri => {
      const [timeline, durum] = [oge(s.timeline), oge(s.durum)]
      const bulunan = this.bulunanAd(timeline, durum, ortak)
      const ad = s.ad ?? bulunan.ad
      const ayniAdlilar = projeler.filter((p) => p.ad !== '' && anahtar(p.ad) === anahtar(ad))
      const islemler: AktarimYapilacakIslem[] = projeler.length > 0 || s.onizlenen?.proje != null ? ['yeni', 'ekle', 'atla'] : ['yeni', 'atla']
      const secilen = s.islem ?? s.onizlenen?.islem
      const secilenProje = s.proje ?? s.onizlenen?.proje ?? null
      const islem = secilen !== undefined && islemler.includes(secilen) ? secilen : ayniAdlilar.length > 0 ? 'atla' : 'yeni'
      const proje = islem !== 'ekle' ? null : tumu.some((p) => p.kimlik === secilenProje && (!p.copte || s.onizlenen?.proje === p.kimlik)) ? secilenProje : ayniAdlilar.length === 1 ? ayniAdlilar[0].kimlik : null
      const kontrol = s.ad === null && (bulunan.dosyaAdindan || s.benzer)
      const sonuc = ayniAdlilar.length > 0 ? 'programdaVar' : kontrol ? 'adiKontrol' : durum === undefined ? 'yalnizcaTimeline' : timeline === undefined ? 'yalnizcaDurum' : 'hazir'
      return { kimlik: s.kimlik, ad, timeline: goster(timeline), durum: goster(durum), sonuc, islem, islemler, proje, ...(sonuc === 'adiKontrol' && bulunan.dosyaAdindan ? { sonucAciklamasi: 'Dosyada ürün adı yok; dosya adından önerildi.' } : {}) }
    })
    for (const s of satirlar) if (s.proje !== null && satirlar.some((x) => x !== s && x.proje === s.proje)) s.projeUyarisi = 'Bu proje başka satırda seçili.'
    for (const [k, o] of this.onizlemeler) if (!satirlar.some((s) => s.kimlik === k && imza(s) === o.imza)) this.onizlemeler.delete(k)
    const aktif = satirlar.filter((s) => s.islem !== 'atla')
    const eslesmemis = (taraf: AktarimKutusu, oteki: AktarimKutusu): AktarimDosyaOgesi[] => satirlar.filter((s) => s[oteki] === null).map((s) => s[taraf]!)
    const okunan = [...this.dosyalar.values()]
    return {
      sira: ++this.sira, // yukarıdaki okumadan sonra: içerikle aynı sırada artar
      dosyaSayisi: { timeline: okunan.filter((d) => d.taraf === 'timeline').length, durum: okunan.filter((d) => d.taraf === 'durum').length },
      uyarilar: this.uyarilar(),
      satirlar,
      eslesmemis: { timeline: eslesmemis('timeline', 'durum'), durum: eslesmemis('durum', 'timeline') },
      projeler: projeler.map((p) => ({ kimlik: p.kimlik, ad: p.ad === '' ? p.kimlik : `${p.ad} · ${p.kimlik}` })),
      taninmayan: okunan.flatMap((d) => d.taninmayan),
      onizlenebilir: aktif.length > 0 && aktif.every((s) => s.islem !== 'ekle' || (s.proje !== null && s.projeUyarisi === undefined)),
      cevapVar: [...this.onizlemeler.values()].some(cevaplandi)
    }
  }

  // Yanlış kutuya bırakılan dosyalar 3'e kadar tek tek, daha çoksa tek cümlede (BT-063).
  private uyarilar(): string[] {
    const yanlis = (['timeline', 'durum'] as const).flatMap((kutu) => {
      const adlar = this.yanlisKutu.filter((y) => y.kutu === kutu).map((y) => `“${y.ad}”`)
      const taraf = kutu === 'timeline' ? 'durum' : 'timeline'
      return (adlar.length > 3 ? [`${adlar.length} dosya`] : adlar).map((ad) => `${ad} ${TARAF_ADLARI[kutu].kutu} kutusuna bırakıldı, ama ${DUZENLER[taraf]} düzeninde. ${TARAF_ADLARI[taraf].alindi} alındı.`)
    })
    return this.bosKlasor ? [...yanlis, 'Klasörde Excel dosyası yok.'] : yanlis
  }

  // ---- Önizleme ----

  // "Atla" dışındaki satırların önizlemesi. Şablon, kişi listesi ve var olan projeler her girişte ağdan yeniden okunur.
  async onizle(): Promise<AktarimOnizlemeSonucu> {
    this.hazirlaniyor = true
    try {
      return await this.onizlemeyiHazirla()
    } finally {
      this.hazirlaniyor = false
    }
  }

  private async onizlemeyiHazirla(): Promise<AktarimOnizlemeSonucu> {
    try {
      // Dosyadaki görevler, yeni projenin de yazılacağı en son şablonla eşlenir (şablon yoksa varsayılan; yeniProje.ts).
      const [sablon, kisiler] = await Promise.all([sonSablonuOku(this.o.agYolu), kisiListesiniOku(this.o.agYolu)])
      this.listeler = { sablon: sablon ?? VARSAYILAN_SABLON_V1, kisiler }
    } catch (e) {
      return { hata: (e as { code?: string }).code ?? 'OKUNAMADI' }
    }
    const durum = await this.durum()
    if (!durum.onizlenebilir) return { durum }
    const onizlenecek = durum.satirlar.filter((s) => s.islem !== 'atla')
    for (const s of onizlenecek) this.satirlar.find((x) => x.kimlik === s.kimlik)!.onizlenen = { islem: s.islem, proje: s.proje }
    const projeler: AktarimOnizlemeProjesi[] = []
    for (const s of onizlenecek) projeler.push(this.goster(s, await this.hazirla(s)))
    return { projeler }
  }

  private async hazirla(s: AktarimSatiri): Promise<Onizleme> {
    const eski = this.onizlemeler.get(s.kimlik)
    const { sablon, kisiler } = this.listeler!
    const kur = (ad: string): AktarimProjesi =>
      aktarimProjesiKur({ ad, timeline: s.timeline && this.ogeler.get(s.timeline.kimlik)!.timeline, durum: s.durum && this.ogeler.get(s.durum.kimlik)!.durum, sablonGorevleri: sablon.gorevler, kisiListesi: kisiler })
    let dosyadaki = kur(s.ad)
    let taban: AktarimTabani | null = null
    if (s.proje !== null) {
      const t = await aktarimTabani(this.o, this.oto, s.proje, dosyadaki).catch(() => ({ hata: 'OKUNAMADI' }))
      if (!('hata' in t)) {
        taban = t
        // Var olan projenin adı dosyadaki adla değişmez; dosyalardaki farklı adlar notlara gider.
        dosyadaki = kur(t.hedef.mevcut.genel.urunAdi ?? s.ad)
      }
    }
    const x: Onizleme = { imza: imza(s), dosyadaki, taban, okunamadi: s.proje !== null && taban === null, cevaplar: eski?.cevaplar ?? {}, kategoriler: eski?.kategoriler ?? {}, bakildi: eski?.bakildi ?? false }
    this.onizlemeler.set(s.kimlik, x)
    return x
  }

  // Önizlemenin cevaplarla son hali; aktarımda yazılacak proje budur.
  private sonHali(x: Onizleme): AktarimOnizlemesi {
    const s = onizlemeHazirla(x.dosyadaki, x.cevaplar, x.taban?.hedef.mevcut ?? null)
    const anahtarlar = siparisAnahtarlari(s.proje.siparisler)
    return { ...s, proje: { ...s.proje, siparisler: s.proje.siparisler.map((y, i) => (Object.hasOwn(x.kategoriler, anahtarlar[i]) ? { ...y, kategori: x.kategoriler[anahtarlar[i]] } : y)) } }
  }

  // F3-21: Ekrandaki önizlemenin yazılacak hali: seçilen projeler, cevaplar ve gösterilen şablonla. Biri artık önizlenmiş
  // değilse null; hiçbir şey yazılmaz.
  yazilacaklar(satirlar: readonly string[]): AktarilacakProje[] | null {
    if (this.hazirlaniyor || this.listeler === null || satirlar.length === 0) return null
    const { sablon } = this.listeler
    const l = [...new Set(satirlar)].map((kimlik): AktarilacakProje | null => {
      const x = this.onizlemeler.get(kimlik)
      if (x === undefined || x.okunamadi) return null
      const { gorevler, siparisler } = onizlemeHazirla(x.dosyadaki, x.cevaplar).proje
      return { kimlik, ad: x.dosyadaki.genel.urunAdi ?? '', proje: this.sonHali(x).proje, taban: x.taban, sablon, gelen: { gorev: gorevler.length, tedarik: siparisler.length } }
    })
    return l.every((y) => y !== null) ? l : null
  }

  private goster(s: AktarimSatiri, x: Onizleme): AktarimOnizlemeProjesi {
    const ortak = { kimlik: s.kimlik, ad: x.dosyadaki.genel.urunAdi ?? s.ad, bakildi: x.bakildi, cevaplandi: cevaplandi(x), okunamadi: x.okunamadi }
    if (x.okunamadi) return { ...ortak, sorular: [], uyarilar: [], bolumler: [], tedarik: [], kategoriler: [], yeriOlmayan: [] }
    const { proje, sorular, bolumler } = this.sonHali(x)
    const anahtarlar = siparisAnahtarlari(proje.siparisler)
    return {
      ...ortak,
      sorular: sorular.map((q) => {
        const c = x.cevaplar[q.kod]
        const gecerli = c !== undefined && q.secenekler.some((y) => y.kimlik === c.secenek)
        return {
          kimlik: q.kod,
          baslik: q.baslik,
          aciklama: q.aciklama,
          secenekler: q.secenekler.map((y) => ({ kimlik: y.kimlik, ad: y.ad, aciklama: y.aciklama, ...(y.yazi === undefined ? {} : { yazi: { ad: y.yazi.ad, oneriler: y.yazi.oneriler } }) })),
          onerilen: q.onerilen,
          yanit: gecerli ? { secenek: c.secenek, yazi: c.yazi ?? '' } : { secenek: q.onerilen, yazi: '' }
        }
      }),
      uyarilar: proje.uyarilar.map((u) => u.metin),
      bolumler,
      tedarik: proje.siparisler.map((y, i) => ({ anahtar: anahtarlar[i], kategori: y.kategori })),
      kategoriler: tedarikKategorileri(x.taban?.hedef.veriler.tedarik).map((k) => k.ad),
      yeriOlmayan: proje.notlar.filter((n) => n.yer === undefined).map((n) => ({ ad: n.baslik, deger: n.metin }))
    }
  }

  async cevapla(satir: string, c: AktarimCevabi): Promise<AktarimOnizlemeProjesi | null> {
    // Cevap beklemeden işlenir: art arda gelen cevaplar geliş sırasıyla geçer.
    let x = this.onizlemeler.get(satir)
    if (x === undefined) return null
    if (c.tur === 'bakildi') x.bakildi = true
    else if (c.tur === 'kategori') x.kategoriler[c.anahtar] = c.kategori
    else if (c.tur === 'yanit') {
      const soru = this.sonHali(x).sorular.find((q) => q.kod === c.soru)
      if (soru === undefined || c.yanit.secenek === soru.onerilen) delete x.cevaplar[c.soru]
      else x.cevaplar[c.soru] = { ...c.yanit }
    }
    const s = (await this.durum()).satirlar.find((y) => y.kimlik === satir)
    if (s === undefined || this.onizlemeler.get(satir) !== x) return null
    if (c.tur === 'yenidenOku') x = await this.hazirla(s)
    return this.goster(s, x)
  }
}

const cevaplandi = (x: Onizleme): boolean => Object.keys(x.cevaplar).length > 0 || Object.keys(x.kategoriler).length > 0
const imza = (s: AktarimSatiri): string => JSON.stringify([s.timeline?.kimlik, s.durum?.kimlik, s.ad, s.islem, s.proje])

// Tedarik satırının, proje yeniden okununca da değişmeyen anahtarı: programdaki kimliği, yeni satırda adı ve sırası.
function siparisAnahtarlari(l: readonly AktarimSiparis[]): string[] {
  const sayac = new Map<string, number>()
  return l.map((s) => {
    if (s.kimlik !== undefined) return `p:${s.kimlik}`
    const n = (sayac.get(s.ad) ?? 0) + 1
    sayac.set(s.ad, n)
    return `d:${n}:${s.ad}`
  })
}
