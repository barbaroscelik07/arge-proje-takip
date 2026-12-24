import type { HamDurumProje } from './durum.js'
import { formBasligindanAd, type HamBolum, type HamTimeline } from './timeline.js'
import { bosAktarimProjesi, type AktarimLot, type AktarimMenseiKarti, type AktarimProjesi } from './model.js'
import { OkumaIzi, hucreYazisi } from './iz.js'
import { tabloKalanlari, satirKalanlari } from './notlar.js'
import { URETICI_BELIRTILMEMIS, bosUreticiSorusu, dmfCepOku, genelBilgiOku, kaynakOku, patentOku } from './genel.js'
import { adAnahtari, kopyalariBirlestir, malzemeOku, referansUrun, referansUrunleriOku } from './malzeme.js'
import { durumNotlari, etiketDegeri, etkinMaddeOku, formulasyonOku, grlsOku, lotlariBirlestir, lotlariOku, type LotAlani } from './durumAlanlari.js'
import { gorevleriOku, sorumlulariAyir } from './gorev.js'
import { degerYazisi, metinOku, tarihOku } from './yardimci.js'
import type { KisiListesi } from '../../../veri/src/index.js'

// F3-11: Okunan bir dosya çiftini (ya da tek dosyayı) programdaki yerlerine göre tek projede toplar. Sorularda önerilen
// seçenek modele yazılmış gelir; cevaplar onizleme.ts'te işlenir. Hiçbir dosyaya yazılmaz.
export interface ProjeGirdisi {
  ad: string | null // Dosyalar ekranındaki (kullanıcının düzeltebildiği) proje adı
  timeline?: HamTimeline | null
  durum?: HamDurumProje | null
  sablonGorevleri: Array<{ no: number; ad: string; grup: number }>
  kisiListesi: KisiListesi
}

const URUN_SAYFASI = 'Timeline · Ürün Bilgisi'
const SUREC_SAYFASI = 'Timeline · Süreç Takibi'
const LOT_ALAN_ADLARI: Record<LotAlani, string> = { miktar: 'Miktar', gelisTarihi: 'Geliş tarihi', skt: 'SKT', d10: 'D10', d50: 'D50', d90: 'D90', kaliteDegerlendirmesi: 'Kalite değerlendirmesi' }
const ayni = (a: string | null, b: string | null) => a !== null && b !== null && adAnahtari(a) === adAnahtari(b)

export function aktarimProjesiKur(girdi: ProjeGirdisi): AktarimProjesi {
  const { timeline = null, durum = null } = girdi
  const p = bosAktarimProjesi([timeline && 'Timeline', durum && `Durum · ${durum.sayfaAdi}`].filter(Boolean).join(' + '))
  const iz = new OkumaIzi()
  const notEt = (baslik: string, metin: string, kaynak: string) => p.notlar.push({ baslik, metin, kaynak })
  let timelineLotlari: AktarimLot[] = []
  let ureticiler: string[] = []

  if (timeline) {
    const b = timeline.bolumler
    const genel = genelBilgiOku(b.find((x) => x.baslik === 'GENEL PROJE BİLGİLERİ'), iz)
    p.genel = { ...p.genel, ...genel.genel, hedefBitisTarihi: tarihOku(timeline.hedefBitis), projeSorumlulari: sorumlulariAyir(genel.sorumluHam, girdi.kisiListesi) }
    if (p.genel.hedefBitisTarihi === null && metinOku(timeline.hedefBitis) !== null && !(timeline.hedefBitis instanceof Date)) notEt('Hedef Bitiş Tarihi', hucreYazisi(timeline.hedefBitis), SUREC_SAYFASI)
    p.etkinMadde.api = genel.etkinMaddeApi
    p.patentler = patentOku(b, iz)
    p.kaynaklar = kaynakOku(b, genel.etkinMaddeApi ?? (durum && etiketDegeri(durum, 'Etken Adı')), iz)

    const dmf = dmfCepOku(b, `${URUN_SAYFASI} · DMF BİLGİLERİ`, iz)
    p.menseiKartlari = dmf.kartlar
    const malzeme = malzemeOku(b, `${URUN_SAYFASI} · Siparişler`, iz)
    const birlesik = kopyalariBirlestir(malzeme.listeler, malzeme.miktarTarihSutunlu, `${URUN_SAYFASI} · Siparişler`)
    p.siparisler = birlesik.siparisler
    timelineLotlari = malzeme.lotlar
    ureticiler = malzeme.ureticiler
    p.referansUrunler = referansUrunleriOku(b, iz)

    const gorev = gorevleriOku(timeline.gorevler, girdi.sablonGorevleri, girdi.kisiListesi, SUREC_SAYFASI)
    p.gorevler = gorev.gorevler
    p.notlar.push(...dmf.notlar, ...bolumKalanlari(b, iz), ...satirKalanlari(timeline.basSatirlari, URUN_SAYFASI, URUN_SAYFASI, iz), ...gorev.notlar)
    timeline.yeriOlmayan.forEach((x) => notEt(x.baslik, hucreYazisi(x.deger), SUREC_SAYFASI))
    p.uyarilar.push(...dmf.uyarilar, ...malzeme.uyarilar, ...birlesik.uyarilar, ...gorev.uyarilar)
    p.sorular.push(...birlesik.sorular, ...gorev.sorular)
  }

  let durumLotlari: AktarimLot[] = []
  if (durum) {
    const em = etkinMaddeOku(durum, iz)
    const timelineApi = p.etkinMadde.api
    p.etkinMadde = { ...em, api: timelineApi ?? em.api }
    if (timelineApi !== null && em.api !== null && !ayni(timelineApi, em.api)) {
      p.sorular.push({
        kod: 'api-adi-farkli',
        metin: 'Etkin madde adı iki dosyada farklı yazıyor.',
        secenekler: [timelineApi, em.api],
        onerilen: timelineApi,
        kaynak: p.kaynakSayfa,
        degisiklikler: [timelineApi, em.api].map((deger) => [{ yol: ['etkinMadde', 'api'], deger }]),
        notBasligi: 'Etkin madde adı'
      })
    }
    p.formulasyon = formulasyonOku(durum, iz)
    p.kaynaklar.push(...grlsOku(durum, iz))
    referanslariEkle(p, etiketDegeri(durum, 'Referans Ürünler', iz), etiketDegeri(durum, 'Referans Ürünlerin Durumu', iz), durum.sayfaAdi)
    const lot = lotlariOku(durum, iz)
    durumLotlari = lot.lotlar
    p.uyarilar.push(...lot.uyarilar)
    p.notlar.push(...durumNotlari(durum, iz))
  }

  lotlariKartlaraDagit(p, durumLotlari, timelineLotlari, ureticiler)

  // Proje adı: kullanıcının onayladığı ad yazılır. Dosyalarda farklı yazan adlar notlara gider.
  const formAdi = timeline && formBasligindanAd(timeline.formBasligi)
  const durumBasligi = durum?.ustAlanlar[0]
  const durumAdi = durumBasligi && iz.kalanlar(durumBasligi).length > 0 && !durumBasligi.slice(1).some((v) => metinOku(v) !== null) ? metinOku(durumBasligi[0] ?? null) : null
  if (durumAdi !== null) iz.okundu(durumBasligi!, 0)
  const dosyadakiAdlar: Array<[string, string | null]> = [['Ürün Adı', p.genel.urunAdi], ['Form başlığı', formAdi], ['Durum dosyasının başlığı', durumAdi]]
  p.genel.urunAdi = girdi.ad ?? p.genel.urunAdi ?? formAdi ?? durumAdi
  for (const [baslik, ad] of dosyadakiAdlar) if (ad !== null && !ayni(ad, p.genel.urunAdi)) notEt(baslik, ad, p.kaynakSayfa)

  if (durum) {
    const kaynak = `Durum · ${durum.sayfaAdi}`
    p.notlar.push(...satirKalanlari(durum.ustAlanlar, 'Durum dosyası', kaynak, iz), ...tabloKalanlari(durum.lotlar, durum.lotBasliklari ?? [], 'Lot tablosu', kaynak, iz), ...satirKalanlari(durum.digerSatirlar ?? [], 'Durum dosyası', kaynak, iz))
  }
  return p
}

// Ürün Bilgisi bölümlerinin modele yazılmamış hücreleri. Tablo başlığı satırı formun kendi yazısıdır.
const TABLO_BASLIKLARI = new Set([
  'Talep Edildiği Tarih', 'Cevaplanma Tarihi', 'İncelenme Durumu', 'Ürün Adı', 'Hammadde Adı', 'Menşei', 'API Kaynak', 'Durum / Açıklama', 'Kaynağı', 'Versiyon No',
  'Geliş Tarihi', 'Referans Ürün Adı', 'Son Kullanım Tarihi', 'Sipariş Tarihi', 'Açıklama', 'Malzeme / Madde Adı', 'Miktar'
])
function bolumKalanlari(bolumler: HamBolum[], iz: OkumaIzi) {
  return bolumler.flatMap(({ baslik, satirlar }) => {
    if (satirlar.length === 0) return /(BİLGİLERİ|ARAŞTIRMASI|SİPARİŞLERİ)$/.test(baslik) ? [] : [{ baslik: URUN_SAYFASI, metin: baslik, kaynak: URUN_SAYFASI }]
    const t = satirlar.findIndex((s) => s.filter((v) => typeof v === 'string' && TABLO_BASLIKLARI.has(v.trim())).length >= 2)
    if (metinOku(satirlar[0]![0] ?? null) === baslik) iz.okundu(satirlar[0]!, 0)
    if (t < 0) return satirKalanlari(satirlar, baslik, URUN_SAYFASI, iz)
    return [...satirKalanlari(satirlar.slice(0, t), baslik, URUN_SAYFASI, iz), ...tabloKalanlari(satirlar.slice(t + 1), satirlar[t]!, baslik, URUN_SAYFASI, iz)]
  })
}

// durum dosyasının referans ürünü Timeline'dakiyle aynıysa (ya da biri ötekinin içinde geçiyorsa) tek satırdır; durumu
// ürünün açıklamasına yazılır.
function referanslariEkle(p: AktarimProjesi, ad: string | null, urunDurumu: string | null, kaynak: string): void {
  const iceriyor = (a: string, b: string) => adAnahtari(a).includes(adAnahtari(b)) || adAnahtari(b).includes(adAnahtari(a))
  let urun = ad === null ? (p.referansUrunler.length === 1 ? p.referansUrunler[0] : undefined) : p.referansUrunler.find((r) => iceriyor(r.ad, ad))
  if (ad !== null && urun === undefined) p.referansUrunler.push((urun = referansUrun(ad)))
  else if (ad !== null && urun !== undefined && !ayni(urun.ad, ad)) p.notlar.push({ baslik: `Referans ürün · ${urun.ad} · Durum dosyasındaki adı`, metin: ad, kaynak })
  if (urunDurumu === null) return
  if (urun === undefined) p.notlar.push({ baslik: 'Referans Ürünlerin Durumu', metin: urunDurumu, kaynak })
  else if (urun.aciklama !== urunDurumu) urun.aciklama = [urun.aciklama, urunDurumu].filter((x) => x !== null).join(' · ')
}

// Lotlar üreticilerinin menşei kartına bağlanır; kartı olmayan üretici için kart açılır. İki dosyada farklı yazan lot
// bilgisi sorulur; durum dosyasındaki değer önerilir (lot tablosu oradadır).
function lotlariKartlaraDagit(p: AktarimProjesi, durumLotlari: AktarimLot[], timelineLotlari: AktarimLot[], ureticiler: string[]): void {
  const farklar: Array<{ lot: AktarimLot; alan: LotAlani; oteki: unknown }> = []
  const lotlar = lotlariBirlestir(durumLotlari, timelineLotlari, (lot, alan, oteki) => farklar.push({ lot, alan, oteki }))
  const kart = (uretici: string): AktarimMenseiKarti => {
    let k = p.menseiKartlari.find((x) => ayni(x.uretici, uretici))
    if (!k) p.menseiKartlari.push((k = { uretici, dmf: null, cep: null, gelisTarihi: null, lotlar: [] }))
    return k
  }
  ureticiler.forEach(kart)
  for (const lot of lotlar) {
    const k = kart(lot.uretici ?? URETICI_BELIRTILMEMIS)
    lot.uretici = k.uretici
    k.lotlar.push(lot)
  }
  p.menseiKartlari.forEach((k, i) => {
    k.lotlar.forEach((lot, j) => {
      for (const f of farklar.filter((x) => x.lot === lot)) {
        const ad = `${k.uretici} · Lot ${lot.lot}`
        p.sorular.push({
          kod: `lot-farki:${f.alan}:${adAnahtari(ad)}`,
          metin: `${ad}: ${LOT_ALAN_ADLARI[f.alan]} iki dosyada farklı.`,
          secenekler: [lot[f.alan], f.oteki].map((v) => degerYazisi(v, f.alan)),
          onerilen: degerYazisi(lot[f.alan], f.alan),
          kaynak: p.kaynakSayfa,
          degisiklikler: [lot[f.alan], f.oteki].map((deger) => [{ yol: ['menseiKartlari', i, 'lotlar', j, f.alan], deger }]),
          notBasligi: `${ad} · ${LOT_ALAN_ADLARI[f.alan]}`
        })
      }
    })
    if (k.uretici === URETICI_BELIRTILMEMIS) p.sorular.push(bosUreticiSorusu(p.menseiKartlari, i, URUN_SAYFASI))
  })
}

