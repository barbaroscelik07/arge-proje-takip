import { describe, expect, it } from 'vitest'
import {
  bilgiBolumleriniOku,
  birlestirmeyiHazirla,
  farkliAlanlar,
  gecmisGirisleriUret,
  gecmisSatirlari,
  gorunenAlan,
  gorunenAd,
  kartBilgiBolumleri,
  kartIslemiUygula,
  ucYonluBirlestir,
  ustuneBirlestir,
  VARSAYILAN_BILGI_BOLUMLERI,
  VERI_SEMA_SURUMU,
  yeniProjeBilgiVerileri,
  type BolumOkumaSonucu,
  type KartIslemi,
  type Kayit
} from '../../../ortak/veri/src/index'

// F3-28: Kullanıcının tabloları ve sütunları (TASARIM.md "Kullanıcının kendi tablosu, sütunu ve dosya / bağlantı alanı" 1–10, 19).
// Veriler uydurmadır.
type D = Record<string, unknown>
const TARIH = new Date('2026-12-28T09:00:00.000Z')
const yeni = (): D => ({ ...yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI), etkin_madde: {}, tedarik: {}, gorevler: {}, dokumanlar: { dokumanlar: {} } })
function yap(d: D, ...islemler: KartIslemi[]): { d: D; eklenen: string } {
  let eklenen = ''
  for (const i of islemler) {
    const once = structuredClone(d)
    const s = kartIslemiUygula(d, i, TARIH)
    if ('hata' in s) throw new Error(`${i.tur}: ${s.hata}`)
    expect(d).toEqual(once) // girdi değişmez
    d = { ...d, ...s.degisen }
    eklenen = s.eklenen ?? ''
  }
  return { d, eklenen }
}
const hata = (d: D, i: KartIslemi): unknown => kartIslemiUygula(d, i, TARIH)
const tablo = (d: D, bolum: string, k: string) => kartBilgiBolumleri(d).find((b) => b.kimlik === bolum)?.tablolar.find((t) => t.kimlik === k)
const B = 'formulasyon'
const [S1, S2, S3] = ['aaaaaaa1', 'aaaaaaa2', 'aaaaaaa3']

// Formülasyon bölümünde "Stabilite" tablosu: Ay (sayı), Sonuç (liste), Not (kısa metin) ve iki satır.
function stabilite() {
  const t = yap(yeni(), { tur: 'tabloEkle', bolum: B, ad: ' Stabilite ', sutunlar: [{ ad: 'Ay', tur: 'sayi' }, { ad: 'Sonuç', tur: 'liste', secenekler: ['Uygun', 'Uygun değil'] }, { ad: 'Not', tur: 'metin' }] })
  const k = t.eklenen
  const [ay, sonuc, not] = tablo(t.d, B, k)!.sutunlar.map((s) => s.kimlik)
  const yer = { tur: 'bilgi', bolum: B, tablo: k } as const
  const deger = (satir: string, sutun: string, d: unknown): KartIslemi => ({ tur: 'satirDeger', yer, satir, sutun, deger: d })
  const { d } = yap(t.d, { tur: 'satirEkle', yer, satir: S1, sutun: ay, deger: 6 }, deger(S1, sonuc, 'Uygun'), { tur: 'satirEkle', yer, satir: S2, sutun: ay, deger: 12 }, deger(S2, not, 'Tekrar bakılacak'))
  const hucreler = (x: D) => tablo(x, B, k)!.satirlar
  const sutunlar = (x: D) => tablo(x, B, k)!.sutunlar.map((s) => s.ad)
  return { d, k, ay, sonuc, not, yer, deger, hucreler, sutunlar, dosya: (x: D) => x[B] }
}

describe('kullanıcının tablosu ve sütunu: işlemler (F3-28)', () => {
  it('Tablo adı ve sütunlarıyla ekleniyor; bölümün sonunda, "Bu projeye özel", satırsız; öteki dosyalara dokunulmuyor', () => {
    const d = yeni()
    const s = yap(d, { tur: 'tabloEkle', bolum: B, ad: ' Stabilite ', sutunlar: [{ ad: ' Ay ', tur: 'metin' }, { ad: 'Miktar', tur: 'sayi_birim', secenekler: ['mg', ' ', 'mg', 'g'] }] })
    expect(Object.keys(s.d).filter((x) => s.d[x] !== d[x])).toEqual([B])
    expect(kartBilgiBolumleri(s.d).find((b) => b.kimlik === B)!.tablolar.map((t) => [t.ad, t.sablondan, t.sutunEklenir, t.satirlar.length])).toEqual([['Birim formül', true, true, 0], ['Stabilite', false, true, 0]])
    expect(tablo(s.d, B, s.eklenen)!.sutunlar.map(({ kimlik: _, ...x }) => x)).toEqual([{ ad: 'Ay', tur: 'metin', sablondan: false, doluHucre: 0 }, { ad: 'Miktar', tur: 'sayi_birim', sablondan: false, birimler: ['mg', 'g'], doluHucre: 0 }])
    // Kullanıcının eklediği bölümde de (genel dosyasında durur)
    const b = yap(s.d, { tur: 'bolumEkle', ad: 'Deneyler' })
    const t = yap(b.d, { tur: 'tabloEkle', bolum: b.eklenen, ad: 'Seriler', sutunlar: [{ ad: 'Seri', tur: 'metin' }] })
    expect(tablo(t.d, b.eklenen, t.eklenen)?.ad).toBe('Seriler')
  })

  it('Boş ad, sütunsuz tablo, seçeneksiz liste, bilinmeyen tür, aynı sütun adı ve 10\'dan çok sütun kabul edilmiyor', () => {
    const d = yeni()
    const ekle = (ad: string, sutunlar: unknown): unknown => hata(d, { tur: 'tabloEkle', bolum: B, ad, sutunlar } as KartIslemi)
    const m = (ad: string) => ({ ad, tur: 'metin' })
    expect(ekle(' ', [m('Ay')])).toEqual({ hata: 'AD_BOS' })
    expect(ekle('T', [])).toEqual({ hata: 'SUTUN_YOK' })
    expect(ekle('T', undefined)).toEqual({ hata: 'SUTUN_YOK' })
    expect(ekle('T', [m('Ay'), m(' ')])).toEqual({ hata: 'AD_BOS' })
    expect(ekle('T', [m('İlk'), m(' ilk ')])).toEqual({ hata: 'AD_VAR' })
    expect(ekle('T', [{ ad: 'Ay', tur: 'liste', secenekler: [' '] }])).toEqual({ hata: 'SECENEK_YOK' })
    expect(ekle('T', [{ ad: 'Ay', tur: 'var_yok_belge' }])).toEqual({ hata: 'GECERSIZ_TUR' })
    const on = Array.from({ length: 10 }, (_, i) => m(`S${i}`))
    expect(ekle('T', [...on, m('S10')])).toEqual({ hata: 'COK_SUTUN' })
    const t = yap(d, { tur: 'tabloEkle', bolum: B, ad: 'T', sutunlar: on as never })
    expect(hata(t.d, { tur: 'sutunEkle', bolum: B, tablo: t.eklenen, yeni: { ad: 'S10', tur: 'metin' } })).toEqual({ hata: 'COK_SUTUN' })
  })

  it('Sütun Patent, GRLS ve Birim formül tablolarına ekleniyor (hazırların sağına, en çok 10); Referans ürün ve DMF / CEP tablolarına eklenmiyor', () => {
    for (const [bolum, t, hazir] of [['patent', 'patentler', 5], ['grls', 'alternatif_kaynaklar', 5], [B, 'birim_formul', 3]] as const) {
      let d = yeni()
      for (let i = hazir; i < 10; i++) d = yap(d, { tur: 'sutunEkle', bolum, tablo: t, yeni: { ad: `Ek ${i}`, tur: 'metin' } }).d
      expect(tablo(d, bolum, t)!.sutunlar.map((s) => s.sablondan)).toEqual(Array.from({ length: 10 }, (_, i) => i < hazir))
      expect(hata(d, { tur: 'sutunEkle', bolum, tablo: t, yeni: { ad: 'Fazla', tur: 'metin' } })).toEqual({ hata: 'COK_SUTUN' })
    }
    for (const [bolum, t] of [['referans', 'referans_urunler'], ['dmf_cep', 'ureticiler']]) {
      expect(hata(yeni(), { tur: 'sutunEkle', bolum, tablo: t, yeni: { ad: 'Ek', tur: 'metin' } })).toEqual({ hata: 'KORUNAN' })
      expect(tablo(yeni(), bolum, t)!.sutunEklenir).toBe(false)
    }
    expect(hata(yeni(), { tur: 'sutunEkle', bolum: 'patent', tablo: 'patentler', yeni: { ad: 'patent NO', tur: 'metin' } })).toEqual({ hata: 'AD_VAR' })
  })

  it('Ad değişse ve sütun taşınsa da değerler sütunda kalıyor; sütun hazırların önüne geçmiyor; seçenek değişince hücredeki değer duruyor', () => {
    const { d, k, ay, sonuc, not, deger, hucreler, sutunlar } = stabilite()
    const s = yap(d, { tur: 'sutunAdi', bolum: B, tablo: k, sutun: sonuc, ad: 'Değerlendirme' }, { tur: 'sutunTasi', bolum: B, tablo: k, sutun: not, yon: 'yukari' }, { tur: 'sutunSecenekleri', bolum: B, tablo: k, sutun: sonuc, secenekler: ['Geçti'] })
    expect(sutunlar(s.d)).toEqual(['Ay', 'Not', 'Değerlendirme'])
    expect(hucreler(s.d)).toEqual(hucreler(d))
    expect(yap(s.d, deger(S1, sonuc, 'Uygun')).d).toEqual(s.d) // listeden çıkmış değer yeniden yazılabilir
    expect(hata(s.d, deger(S2, sonuc, 'Uygun'))).toEqual({ hata: 'GECERSIZ_DEGER' })
    expect(hata(d, { tur: 'sutunAdi', bolum: B, tablo: k, sutun: sonuc, ad: ' ay' })).toEqual({ hata: 'AD_VAR' })
    expect(sutunlar(yap(d, { tur: 'sutunAdi', bolum: B, tablo: k, sutun: ay, ad: 'AY' }).d)[0]).toBe('AY') // kendi adının yazılışı
    expect(hata(d, { tur: 'sutunTasi', bolum: B, tablo: k, sutun: ay, yon: 'yukari' })).toEqual({ hata: 'TASINAMAZ' })
    expect(hata(d, { tur: 'sutunSecenekleri', bolum: B, tablo: k, sutun: ay, secenekler: ['x'] })).toEqual({ hata: 'SECENEKSIZ_ALAN' })
    // Hazır tabloda
    const p = yap(yeni(), { tur: 'sutunEkle', bolum: 'patent', tablo: 'patentler', yeni: { ad: 'Ülke', tur: 'metin' } })
    for (const yon of ['yukari', 0, 4] as const) expect(hata(p.d, { tur: 'sutunTasi', bolum: 'patent', tablo: 'patentler', sutun: p.eklenen, yon })).toEqual({ hata: 'TASINAMAZ' })
    for (const i of [{ tur: 'sutunAdi', ad: 'x' }, { tur: 'sutunTasi', yon: 'asagi' }, { tur: 'sutunSil' }, { tur: 'sutunSecenekleri', secenekler: ['x'] }]) expect(hata(p.d, { ...i, bolum: 'patent', tablo: 'patentler', sutun: 'patent_no' } as KartIslemi)).toEqual({ hata: 'KORUNAN' })
  })

  it('Tablo yeniden adlandırılıyor, hazır tabloların altında taşınıyor, siliniyor; hazır tabloya yapılamıyor', () => {
    const { d, k } = stabilite()
    const i = yap(d, { tur: 'tabloEkle', bolum: B, ad: 'İkinci', sutunlar: [{ ad: 'A', tur: 'metin' }] })
    const adlar = (x: D) => kartBilgiBolumleri(x).find((b) => b.kimlik === B)!.tablolar.map((t) => t.ad)
    const t = yap(i.d, { tur: 'tabloTasi', bolum: B, tablo: i.eklenen, yon: 'yukari' }, { tur: 'tabloAdi', bolum: B, tablo: k, ad: 'Stabilite 2' }).d
    expect(adlar(t)).toEqual(['Birim formül', 'İkinci', 'Stabilite 2'])
    expect(hata(t, { tur: 'tabloTasi', bolum: B, tablo: i.eklenen, yon: 'yukari' })).toEqual({ hata: 'TASINAMAZ' })
    expect(adlar(yap(t, { tur: 'tabloSil', bolum: B, tablo: k }).d)).toEqual(['Birim formül', 'İkinci'])
    for (const x of [{ tur: 'tabloAdi', ad: 'x' }, { tur: 'tabloTasi', yon: 'asagi' }, { tur: 'tabloSil' }]) expect(hata(t, { ...x, bolum: B, tablo: 'birim_formul' } as KartIslemi)).toEqual({ hata: 'KORUNAN' })
    expect(hata(t, { tur: 'tabloAdi', bolum: B, tablo: k, ad: ' ' })).toEqual({ hata: 'AD_BOS' })
    expect(hata(t, { tur: 'tabloSil', bolum: B, tablo: 'olmayan' })).toEqual({ hata: 'TABLO_YOK' })
    expect(hata(t, { tur: 'sutunSil', bolum: B, tablo: k, sutun: 'olmayan' })).toEqual({ hata: 'SUTUN_YOK' })
  })

  it('Sütun hücreleriyle siliniyor; dolu hücre sayısı biliniyor; son sütun silinemiyor', () => {
    const { d, k, ay, sonuc, not, hucreler } = stabilite()
    expect(tablo(d, B, k)!.sutunlar.map((s) => s.doluHucre)).toEqual([2, 1, 1])
    const s = yap(d, { tur: 'sutunSil', bolum: B, tablo: k, sutun: sonuc }).d
    expect(hucreler(s)).toEqual([{ kimlik: S1, [ay]: 6 }, { kimlik: S2, [ay]: 12, [not]: 'Tekrar bakılacak' }])
    expect(JSON.stringify(s)).not.toContain(sonuc)
    const son = yap(s, { tur: 'sutunSil', bolum: B, tablo: k, sutun: ay }).d
    expect(hata(son, { tur: 'sutunSil', bolum: B, tablo: k, sutun: not })).toEqual({ hata: 'SON_SUTUN' })
  })

  it('Hücre türleri: türüne uyan değer yazılıyor, uymayan yazılmıyor; satır çoğaltma, taşıma ve silme öteki tablolardaki gibi', () => {
    const TURLER = { metin: ['a', 5], uzun_metin: ['a\n b ', 5], sayi: [1.5, '1,5'], sayi_birim: [{ sayi: 2, birim: 'mg' }, { sayi: 2, birim: 'kg' }], tarih: ['2026-12-28', '28.12.2026'], liste: ['mg', 'kg'], coklu_secim: [['mg', 'g'], ['kg']], onay_kutusu: [true, 'Evet'] } as const
    const t = yap(yeni(), { tur: 'tabloEkle', bolum: B, ad: 'T', sutunlar: Object.keys(TURLER).map((tur) => ({ ad: tur, tur, secenekler: ['mg', 'g'] })) as never })
    const yer = { tur: 'bilgi', bolum: B, tablo: t.eklenen } as const
    let { d } = t
    for (const s of tablo(d, B, t.eklenen)!.sutunlar) {
      const [iyi, kotu] = TURLER[s.tur as keyof typeof TURLER]
      expect([s.tur, hata(d, { tur: 'satirEkle', yer, satir: S3, sutun: s.kimlik, deger: kotu })]).toEqual([s.tur, { hata: 'GECERSIZ_DEGER' }])
      d = yap(d, { tur: tablo(d, B, t.eklenen)!.satirlar.length === 0 ? 'satirEkle' : 'satirDeger', yer, satir: S1, sutun: s.kimlik, deger: iyi }).d
      expect(tablo(d, B, t.eklenen)!.satirlar[0][s.kimlik]).toEqual(iyi)
      expect(yap(d, { tur: 'satirDeger', yer, satir: S1, sutun: s.kimlik, deger: null }).d).toBeDefined()
    }
    const c = yap(d, { tur: 'satirCogalt', yer, satir: S1 })
    const [ilk, kopya] = tablo(c.d, B, t.eklenen)!.satirlar
    expect({ ...kopya, kimlik: S1 }).toEqual(ilk)
    const z = yap(c.d, { tur: 'satirTasi', yer, satir: S1, yon: 'asagi' }, { tur: 'satirSil', yer, satir: c.eklenen })
    expect(tablo(z.d, B, t.eklenen)!.satirlar.map((s) => s.kimlik)).toEqual([S1])
  })

  it('Eski sürümün projesi: okununca aynı, dönüşüm yok; tablo ve sütun eklenince öteki bilgiler olduğu gibi', () => {
    // 0.1.x'in yazdığı biçim: bölümde boş tablo listesi, sütunlarda yalnızca ad, tür ve sablondan
    const eski = yap(yeni(), { tur: 'satirEkle', yer: { tur: 'bilgi', bolum: 'patent', tablo: 'patentler' }, satir: S1, sutun: 'patent_no', deger: 'XX 0001' }, { tur: 'bolumEkle', ad: 'Notlar' }).d
    const once = structuredClone(eski)
    kartBilgiBolumleri(eski)
    expect(eski).toEqual(once)
    const p = yap(eski, { tur: 'sutunEkle', bolum: 'patent', tablo: 'patentler', yeni: { ad: 'Ülke', tur: 'metin' } })
    expect(farkliAlanlar(eski.patent, p.d.patent)).toEqual(['bilgiBolumleri.patent.tablolar.patentler.sutunSirasi', `bilgiBolumleri.patent.tablolar.patentler.sutunlar.${p.eklenen}`])
    expect(tablo(p.d, 'patent', 'patentler')!.satirlar).toEqual([{ kimlik: S1, patent_no: 'XX 0001' }])
  })
})

const birlestirB = (bolum: string, o: D, a: D, b: D) => ucYonluBirlestir(o[bolum], a[bolum], b[bolum])
const birlestir = (o: D, a: D, b: D) => birlestirB(B, o, a, b)

describe('kullanıcının tablosu ve sütunu: iki kişi (F3-28)', () => {
  const x = stabilite()
  const { d, k, sonuc, not, yer, deger, hucreler, sutunlar } = x
  const ekle = (ad: string): KartIslemi => ({ tur: 'sutunEkle', bolum: B, tablo: k, yeni: { ad, tur: 'metin' } })
  const sil: KartIslemi = { tur: 'sutunSil', bolum: B, tablo: k, sutun: sonuc }
  const sutunYolu = `bilgiBolumleri.${B}.tablolar.${k}.sutunlar.${sonuc}`

  it('Bitti: iki kişi aynı tabloya birer sütun ekledi: ikisi de değerleriyle kalıyor (aynı adla ve 10 sınırı aşılsa da)', () => {
    const a = yap(d, ekle('Kişi A'))
    const b = yap(d, ekle('Kişi A'))
    const [ad, bd] = [yap(a.d, deger(S1, a.eklenen, 'a')).d, yap(b.d, deger(S1, b.eklenen, 'b')).d]
    for (const [e, y] of [[ad, bd], [bd, ad]]) {
      const s = birlestir(d, e, y)
      expect(s.cakismalar).toEqual([])
      expect(sutunlar({ ...d, [B]: s.birlesik })).toEqual(['Ay', 'Sonuç', 'Not', 'Kişi A', 'Kişi A'])
      expect(hucreler({ ...d, [B]: s.birlesik })[0]).toMatchObject({ [sonuc]: 'Uygun', [a.eklenen]: 'a', [b.eklenen]: 'b' })
    }
    let dokuz = d
    for (let i = 3; i < 9; i++) dokuz = yap(dokuz, ekle(`S${i}`)).d
    const s = birlestir(dokuz, yap(dokuz, ekle('A')).d, yap(dokuz, ekle('B')).d)
    const on1 = { ...dokuz, [B]: s.birlesik }
    expect([s.cakismalar, sutunlar(on1).length]).toEqual([[], 11])
    expect(hata(on1, ekle('C'))).toEqual({ hata: 'COK_SUTUN' })
  })

  it('Bitti: biri sütunun adını (yerini, seçeneklerini) değiştirdi, öteki değer girdi: ikisi de korunuyor', () => {
    const a = yap(d, { tur: 'sutunAdi', bolum: B, tablo: k, sutun: sonuc, ad: 'Yeni ad' }, { tur: 'sutunTasi', bolum: B, tablo: k, sutun: sonuc, yon: 'asagi' }, { tur: 'sutunSecenekleri', bolum: B, tablo: k, sutun: sonuc, secenekler: ['Uygun'] }, { tur: 'tabloAdi', bolum: B, tablo: k, ad: 'Yeni tablo' }).d
    const b = yap(d, deger(S2, sonuc, 'Uygun değil'), { tur: 'satirEkle', yer, satir: S3, sutun: sonuc, deger: 'Uygun' }).d
    const s = birlestir(d, a, b)
    const son = { ...d, [B]: s.birlesik }
    expect(s.cakismalar).toEqual([])
    expect([tablo(son, B, k)!.ad, sutunlar(son), hucreler(son).map((r) => r[sonuc])]).toEqual(['Yeni tablo', ['Ay', 'Not', 'Yeni ad'], ['Uygun', 'Uygun değil', 'Uygun']])
  })

  // Kayıtlarla: soru ve seçim
  const kayitlar = (o: D, a: D, b: D, bolum = B): { s: BolumOkumaSonucu; e: string; y: string } => {
    const [t, e, y] = [`${bolum}_r1_00000000.dat`, `${bolum}_r2_aaaaaaaa.dat`, `${bolum}_r2_bbbbbbbb.dat`]
    const kayit = (n: number, dayanak: string[], veri: unknown): Kayit => ({ sema: VERI_SEMA_SURUMU, bolum, n, dayanak, tarih: TARIH.toISOString(), veri, degisenAlanlar: [] })
    const m = new Map([[t, kayit(1, [], o[bolum])], [e, kayit(2, [t], a[bolum])], [y, kayit(2, [t], b[bolum])]].map(([ad, r]) => [ad as string, { ad: ad as string, kayit: r as Kayit }]))
    return { s: { bolum, kayitlar: m, esas: m.get(e) } as unknown as BolumOkumaSonucu, e, y }
  }

  it('Bitti: biri sütunu sildi, öteki değer girdi: sütun için soru; tutulursa bütün değerleriyle dönüyor, silinirse geçmişte kalıyor', () => {
    const silen = yap(d, sil).d
    for (const [ne, giren] of [
      ['var olan hücre', yap(d, deger(S1, sonuc, 'Uygun değil')).d],
      ['boş hücre', yap(d, deger(S2, sonuc, 'Uygun değil')).d],
      ['yeni satır', yap(d, { tur: 'satirEkle', yer, satir: S3, sutun: sonuc, deger: 'Uygun değil' }).d],
      ['boşaltma', yap(d, deger(S1, sonuc, null)).d]
    ] as const) {
      for (const silenEsas of [true, false]) {
        const [a, b] = silenEsas ? [silen, giren] : [giren, silen]
        const { s, e, y } = kayitlar(d, a, b)
        const soru = birlestirmeyiHazirla(s, e, y, null)
        if (soru.durum !== 'soru gerekiyor') throw new Error(`${ne}: ${soru.durum}`)
        expect([ne, soru.cakismalar.map((c) => c.alan)]).toEqual([ne, [sutunYolu]])
        const [tut, birak] = silenEsas ? (['dal', 'esas'] as const) : (['esas', 'dal'] as const)
        const t = birlestirmeyiHazirla(s, e, y, { [sutunYolu]: tut })
        const z = birlestirmeyiHazirla(s, e, y, { [sutunYolu]: birak })
        if (t.durum !== 'hazır' || z.durum !== 'hazır') throw new Error(ne)
        const [tutulan, silinen] = [t, z].map((h) => ({ ...d, [B]: h.kayit.veri }))
        expect([ne, sutunlar(tutulan)]).toEqual([ne, ['Ay', 'Sonuç', 'Not']]) // eski yerinde
        expect(hucreler(tutulan).map((r) => r[sonuc] ?? null)).toEqual(hucreler(giren).map((r) => r[sonuc] ?? null))
        expect(sutunlar(silinen)).toEqual(['Ay', 'Not'])
        expect(hucreler(silinen).length).toBe(hucreler(giren).length)
        expect(JSON.stringify([t.kayit.veri, z.kayit.veri])).not.toContain('"hucreler"')
        expect(JSON.stringify(z.kayit.veri)).not.toContain(sonuc)
        const gecmis = gecmisSatirlari(gecmisGirisleriUret('x', z.kayit, a[B], z.secilmeyenler, { dalVerisi: b[B] }))
        expect([ne, gecmis.map((g) => [g.tur, g.satir, g.alan, g.yeni])]).toEqual([ne, [['çakışma çözüldü', 'Stabilite', 'Sütun', '(silindi)']]])
        if (ne !== 'boşaltma') expect(gecmis[0].onceki).toContain('Uygun değil')
      }
    }
  })

  it('Sorunun metni: sütunun adı ve değerleri satır adıyla; öteki taraf "(silindi)"', () => {
    const c = birlestir(d, yap(d, sil).d, yap(d, deger(S2, sonuc, 'Uygun değil')).d).cakismalar[0]
    const g = gorunenAlan(B, c.yol, { [B]: yap(d, sil).d[B] }, d[B])
    expect([gorunenAd(g), g.yazi(c.esasDeger), g.yazi(c.dalDeger)]).toEqual(['Formülasyon ve Üretim · Stabilite · Sütun', '(silindi)', 'Sütun adı: Sonuç\n6: Uygun\n12: Uygun değil'])
  })

  it('Biri sütunu sildi, öteki başka sütuna değer girdi, satır sildi ya da sıraladı: soru yok; silinen sütunun değeri satırlarda kalmıyor', () => {
    const silen = yap(d, sil).d
    const oteki = yap(d, deger(S1, not, 'yeni'), { tur: 'satirTasi', yer, satir: S2, yon: 'yukari' }).d
    for (const b of [oteki, yap(d, { tur: 'satirSil', yer, satir: S1 }).d]) {
      for (const [e, y] of [[silen, b], [b, silen]]) {
        const s = birlestir(d, e, y)
        expect(s.cakismalar).toEqual([])
        expect(JSON.stringify(s.birlesik)).not.toContain(sonuc)
        expect(hucreler({ ...d, [B]: s.birlesik }).map((r) => r.kimlik)).toEqual(hucreler(b).map((r) => r.kimlik))
      }
    }
  })

  it('Biri sütunu ve satırı sildi, öteki o hücreyi değiştirdi: ikisi için de soru; ikisi de tutulursa değer yerinde', () => {
    const silen = yap(d, sil, { tur: 'satirSil', yer, satir: S1 }).d
    const giren = yap(d, deger(S1, sonuc, 'Uygun değil')).d
    const satirYolu = `bilgiBolumleri.${B}.tablolar.${k}.satirlar.${S1}`
    const { s, e, y } = kayitlar(d, silen, giren)
    const sec = (sutun: 'esas' | 'dal', satir: 'esas' | 'dal'): D => {
      const h = birlestirmeyiHazirla(s, e, y, { [sutunYolu]: sutun, [satirYolu]: satir })
      if (h.durum !== 'hazır') throw new Error(h.durum)
      expect(JSON.stringify(h.kayit.veri)).not.toContain('"hucreler"')
      return { ...d, [B]: h.kayit.veri }
    }
    expect(hucreler(sec('dal', 'dal'))).toEqual(hucreler(giren))
    expect(hucreler(sec('esas', 'dal'))).toEqual(hucreler(yap(giren, sil).d))
    expect(hucreler(sec('dal', 'esas')).map((r) => r.kimlik)).toEqual([S2])
    expect(hucreler(sec('esas', 'esas'))).toEqual(hucreler(silen))
  })

  it('Biri tabloyu (bölümü) sildi, öteki değer girdi: tablo (bölüm) için soru; dokunmadıysa soru yok', () => {
    const giren = yap(d, deger(S1, not, 'yeni')).d
    const tabloSil = yap(d, { tur: 'tabloSil', bolum: B, tablo: k }).d
    expect(birlestir(d, tabloSil, giren).cakismalar.map((c) => c.alan)).toEqual([`bilgiBolumleri.${B}.tablolar.${k}`])
    expect(birlestir(d, tabloSil, d)).toEqual({ birlesik: tabloSil[B], cakismalar: [] })
    expect(birlestir(d, yap(d, { tur: 'bolumSil', bolum: B }).d, giren).cakismalar.map((c) => c.alan)).toEqual([`bilgiBolumleri.${B}`])
  })

  it('İkisi de aynı sütunu sildi, ya da biri sildi öteki hiçbir şey yapmadı: soru yok', () => {
    const silen = yap(d, sil).d
    expect(birlestir(d, silen, yap(silen, deger(S1, not, 'n')).d).cakismalar).toEqual([])
    for (const [e, y] of [[silen, d], [d, silen]]) expect(birlestir(d, e, y)).toEqual({ birlesik: silen[B], cakismalar: [] })
  })

  it('Bitti: silinen sütun ve tablo geri alınınca bütün değerler eski yerinde; araya giren değişiklikler kalıyor', () => {
    // Ctrl+Z: işlemin farkı (sonra → önce) güncel verinin üstüne uygulanır
    for (const islem of [sil, { tur: 'tabloSil', bolum: B, tablo: k } as KartIslemi]) {
      const sonra = yap(d, islem).d
      expect(birlestir(sonra, sonra, d)).toEqual({ birlesik: d[B], cakismalar: [] })
    }
    const sonra = yap(d, sil).d
    const guncel = yap(sonra, deger(S1, not, 'sonradan'), { tur: 'satirSil', yer, satir: S2 }, { tur: 'satirEkle', yer, satir: S3, sutun: not, deger: 'yeni satır' }, ekle('Ek')).d
    const s = birlestir(sonra, guncel, d)
    const son = { ...d, [B]: s.birlesik }
    expect(s.cakismalar).toEqual([])
    expect(sutunlar(son)).toEqual(['Ay', 'Sonuç', 'Not', 'Ek'])
    expect(hucreler(son).map((r) => [r.kimlik, r[sonuc], r[not]])).toEqual([[S1, 'Uygun', 'sonradan'], [S3, undefined, 'yeni satır']])
  })

  it('Aynı kullanıcının bekleyen değişikliği üstüne: sütun silinmişse silinmiş kalıyor, değer girilmişse sütun değeriyle kalıyor', () => {
    const silen = yap(d, sil).d
    const giren = yap(d, deger(S1, sonuc, 'Uygun değil')).d
    expect(ustuneBirlestir(d[B], giren[B], silen[B])).toEqual(silen[B])
    expect(hucreler({ ...d, [B]: ustuneBirlestir(d[B], silen[B], giren[B]) })).toEqual(hucreler(giren))
  })

  // DEN-192: kullanıcının tablosu ve hazır tablo
  it.each([
    ['kullanıcının tablosu', B, k],
    ['hazır tablo', 'patent', 'patentler']
  ])('Bitti: biri yeni sütunda bir satıra değer girdi, öteki o satırı sildi (%s): satır için soru, değeriyle; tutulursa değer yerinde', (_ad, bolum, t) => {
    const yeri = { tur: 'bilgi', bolum, tablo: t } as const
    const ilkSutun = tablo(d, bolum, t)!.sutunlar.find((q) => q.tur === 'metin')!.kimlik
    const taban = yap(d, { tur: 'satirEkle', yer: yeri, satir: S3, sutun: ilkSutun, deger: 'eski' }).d
    const s = yap(taban, { tur: 'sutunEkle', bolum, tablo: t, yeni: { ad: 'Yeni sütun', tur: 'metin' } })
    const giren = yap(s.d, { tur: 'satirDeger', yer: yeri, satir: S3, sutun: s.eklenen, deger: 'yeni değer' }).d
    const silen = yap(taban, { tur: 'satirSil', yer: yeri, satir: S3 }).d
    const satirYolu = `bilgiBolumleri.${bolum}.tablolar.${t}.satirlar.${S3}`
    for (const girenEsas of [true, false]) {
      const [a, b] = girenEsas ? [giren, silen] : [silen, giren]
      const { s: okunan, e, y } = kayitlar(taban, a, b, bolum)
      const soru = birlestirmeyiHazirla(okunan, e, y, null)
      if (soru.durum !== 'soru gerekiyor') throw new Error(soru.durum)
      expect(soru.cakismalar.map((c) => c.alan)).toEqual([satirYolu])
      const g = gorunenAlan(bolum, soru.cakismalar[0].yol, { [bolum]: a[bolum] }, b[bolum])
      const yazilar = [g.yazi(soru.cakismalar[0].esasDeger), g.yazi(soru.cakismalar[0].dalDeger)]
      expect(girenEsas ? yazilar : [...yazilar].reverse()).toEqual([expect.stringContaining('Yeni sütun: yeni değer'), '(silindi)'])
      for (const secim of ['esas', 'dal'] as const) {
        const h = birlestirmeyiHazirla(okunan, e, y, { [satirYolu]: secim })
        if (h.durum !== 'hazır') throw new Error(h.durum)
        const son = tablo({ ...d, [bolum]: h.kayit.veri }, bolum, t)!
        const tutuldu = (secim === 'esas') === girenEsas
        expect(son.sutunlar.at(-1)!.ad).toBe('Yeni sütun') // sütun iki halde de kalır
        expect(son.satirlar.find((q) => q.kimlik === S3)).toEqual(tutuldu ? { kimlik: S3, [ilkSutun]: 'eski', [s.eklenen]: 'yeni değer' } : undefined)
        if (!tutuldu) expect(JSON.stringify(h.secilmeyenler)).toContain('yeni değer')
      }
    }
    // Yeni sütunda o satıra değer girilmediyse soru yok
    expect(birlestirB(bolum, taban, s.d, silen).cakismalar).toEqual([])
  })

  it.each([1, 2, 3, 4, 5])('Rastgele 400 deneme (tohum %d): hiçbir değer sessizce kaybolmuyor (soruda ve seçimden sonra); olmayan sütunun hücresi ve geçici bilgi kalmıyor; iki yönde aynı alanlar soruluyor', (tohum) => {
    // mulberry32: düşük bitleri de iyi dağılan üreteç (basit çarpımlı üreteçte "% n" birbirine benzeyen denemeler üretiyordu)
    let t = tohum
    const r = (n: number): number => {
      t = (t + 0x6d2b79f5) | 0
      let q = Math.imul(t ^ (t >>> 15), 1 | t)
      q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q
      return ((q ^ (q >>> 14)) >>> 0) % n
    }
    const sec = <T>(l: readonly T[]): T => l[r(l.length)]
    let no = 0
    const rastgele = (ilk: D): D => {
      let v = ilk
      for (let i = 0; i < 1 + r(4); i++) {
        const g = tablo(v, B, k)!
        const s = sec(g.sutunlar).kimlik
        const satir = g.satirlar.length > 0 ? sec(g.satirlar).kimlik : null
        const metinler = g.sutunlar.filter((q) => q.tur === 'metin').map((q) => q.kimlik)
        const islem = sec<KartIslemi | null>([
          { tur: 'sutunSil', bolum: B, tablo: k, sutun: s },
          { tur: 'sutunAdi', bolum: B, tablo: k, sutun: s, ad: `ad${++no}` },
          { tur: 'sutunTasi', bolum: B, tablo: k, sutun: s, yon: 'asagi' },
          ekle(`yeni${++no}`),
          satir === null ? null : { tur: 'satirSil', yer, satir },
          ...(metinler.length === 0 ? [] : [satir === null ? null : deger(satir, sec(metinler), `deger${++no}`), satir === null ? null : deger(satir, sec(metinler), `deger${++no}`), { tur: 'satirEkle', yer, satir: (0xa0000000 + ++no).toString(16), sutun: sec(metinler), deger: `deger${no}` } as KartIslemi])
        ])
        const sonuc = islem === null ? null : kartIslemiUygula(v, islem, TARIH)
        if (sonuc !== null && !('hata' in sonuc)) v = { ...v, ...sonuc.degisen }
      }
      return v
    }
    const degerler = (v: unknown): string[] => [...new Set(JSON.stringify(v ?? null).match(/deger\d+/g) ?? [])]
    const taban = rastgele(yap(d, deger(S1, not, 'deger0')).d)
    const sirasiz = (v: unknown): unknown => JSON.parse(JSON.stringify(v), (ad, x) => (ad.endsWith('Sirasi') ? [...x].sort() : x))
    let soruSayisi = 0
    for (let i = 0; i < 400; i++) {
      const [a, b] = [rastgele(taban), rastgele(taban)]
      const [ab, ba] = [birlestir(taban, a, b), birlestir(taban, b, a)]
      expect(ab.cakismalar.map((c) => c.alan).sort()).toEqual(ba.cakismalar.map((c) => c.alan).sort())
      // Aynı yere eklenenlerin sırası ekleme zamanına bakar (burada bilinmez); içerik iki yönde aynıdır.
      if (ab.cakismalar.length === 0) expect(sirasiz(ab.birlesik)).toEqual(sirasiz(ba.birlesik))
      soruSayisi += ab.cakismalar.length
      const eski = degerler(taban[B])
      const yeniler = [...degerler(a[B]), ...degerler(b[B])].filter((q) => !eski.includes(q))
      const kalan = [...degerler(ab.birlesik), ...degerler(ab.cakismalar)]
      expect(yeniler.filter((q) => !kalan.includes(q))).toEqual([])
      // Rastgele yanıtla: girilen değer ya yerinde ya da seçilmeyen değerdedir (geçmişe yazılır)
      const { s: okunan, e, y } = kayitlar(taban, a, b)
      const h = birlestirmeyiHazirla(okunan, e, y, Object.fromEntries(ab.cakismalar.map((c) => [c.alan, sec(['esas', 'dal'] as const)])))
      if (h.durum !== 'hazır') throw new Error(h.durum)
      const yanittan = [...degerler(h.kayit.veri), ...degerler(h.secilmeyenler)]
      expect(yeniler.filter((q) => !yanittan.includes(q))).toEqual([])
      for (const c of [ab.birlesik, ba.birlesik, h.kayit.veri]) {
        const g = bilgiBolumleriniOku({ [B]: c }).find((q) => q.kimlik === B)!.tablolar.find((q) => q.kimlik === k)!
        const var_ = g.sutunlar.map((q) => q.kimlik)
        for (const { kimlik: _, ...h } of g.satirlar) expect(Object.keys(h).filter((q) => !var_.includes(q))).toEqual([])
        expect(JSON.stringify(c)).not.toContain('"hucreler"')
      }
    }
    expect(soruSayisi).toBeGreaterThan(20)
  })
})

describe('kullanıcının tablosu ve sütunu: geçmiş (F3-28)', () => {
  const satirlar = (once: D, sonra: D) => {
    const kayit: Kayit = { sema: VERI_SEMA_SURUMU, bolum: B, n: 2, dayanak: [], tarih: TARIH.toISOString(), veri: sonra[B], degisenAlanlar: farkliAlanlar(once[B], sonra[B]) }
    return gecmisSatirlari(gecmisGirisleriUret('x', kayit, once[B], [])).map((g) => [g.tur, g.satir, g.alan, g.onceki, g.yeni])
  }
  const { d, k, ay, sonuc, not, deger } = stabilite()

  it('Bitti: sütun ve tablo silinince (ve geri gelince) tek giriş; içindeki bilgi yazıyor', () => {
    const s = yap(d, { tur: 'sutunSil', bolum: B, tablo: k, sutun: sonuc }).d
    const ozet = 'Sütun adı: Sonuç · 6: Uygun'
    expect(satirlar(d, s)).toEqual([['silindi', null, 'Sütun', ozet, '']])
    expect(satirlar(s, d)).toEqual([['eklendi', null, 'Sütun', '', ozet]])
    const t = yap(d, { tur: 'tabloSil', bolum: B, tablo: k }).d
    expect(satirlar(d, t)).toEqual([['silindi', null, 'Tablo', 'Tablo adı: Stabilite · 1. satır: 6 · Uygun · 2. satır: 12 · Tekrar bakılacak', '']])
  })

  it('Ad, seçenek, yer ve değer değişikliği adlarıyla yazıyor', () => {
    const s = yap(d, { tur: 'sutunAdi', bolum: B, tablo: k, sutun: not, ad: 'Açıklama' }).d
    expect(satirlar(d, s)).toEqual([['değişti', 'Stabilite', 'Sütun adı', 'Not', 'Açıklama']])
    expect(satirlar(d, yap(d, { tur: 'tabloAdi', bolum: B, tablo: k, ad: 'Stab.' }).d)).toEqual([['değişti', 'Stab.', 'Tablo adı', 'Stabilite', 'Stab.']])
    expect(satirlar(d, yap(d, { tur: 'sutunSecenekleri', bolum: B, tablo: k, sutun: sonuc, secenekler: ['Uygun'] }).d)).toEqual([['değişti', 'Stabilite', 'Sonuç · Seçenekler', 'Uygun\nUygun değil', 'Uygun']])
    expect(satirlar(d, yap(d, { tur: 'sutunTasi', bolum: B, tablo: k, sutun: not, yon: 'yukari' }).d)).toEqual([['sıra değişti', 'Stabilite', 'Sütun sırası', 'Sonuç\nNot', 'Not\nSonuç']])
    expect(satirlar(d, yap(d, deger(S1, ay, 9)).d)).toEqual([['değişti', '9', 'Ay', '6', '9']])
  })
})

describe('birden çok hücreye yapıştırma (F3-30)', () => {
  const yer = { tur: 'bilgi', bolum: 'patent', tablo: 'patentler' } as const
  const [S1, YENI] = ['a0000001', 'a0000002']
  const bir = (): D => yap(yeni(), { tur: 'satirEkle', yer, satir: S1, sutun: 'patent_turu', deger: 'Hammadde' }).d
  const yapistir = (hucreler: { satir: string; sutun: string; deger: unknown }[], y?: string): KartIslemi => ({ tur: 'satirYapistir', yer, hucreler, ...(y === undefined ? {} : { yeni: y }) })
  const satirlari = (d: D): unknown => tablo(d, 'patent', 'patentler')!.satirlar

  it('hücreler tek işlemde yazılıyor; boş satır yalnızca dolu değerle ve sona ekleniyor', () => {
    const s = yap(bir(), yapistir([{ satir: S1, sutun: 'patent_no', deger: 'EP1' }, { satir: YENI, sutun: 'patent_no', deger: 'EP2' }, { satir: YENI, sutun: 'patent_turu', deger: null }], YENI))
    expect(satirlari(s.d)).toEqual([{ kimlik: S1, patent_turu: 'Hammadde', patent_no: 'EP1' }, { kimlik: YENI, patent_no: 'EP2', patent_turu: null }])
    expect(s.eklenen).toBe(YENI)
    expect(satirlari(yap(bir(), yapistir([{ satir: S1, sutun: 'patent_no', deger: 'EP1' }, { satir: YENI, sutun: 'patent_no', deger: null }], YENI)).d)).toHaveLength(1)
  })

  it('bir hücre bile yazılamıyorsa hiçbiri yazılmıyor', () => {
    const d = bir()
    const iyi = { satir: S1, sutun: 'patent_no', deger: 'EP1' }
    expect(hata(d, yapistir([]))).toEqual({ hata: 'GECERSIZ_DEGER' })
    expect(hata(d, yapistir([iyi, { satir: S1, sutun: 'talep_tarihi', deger: 'dün' }]))).toEqual({ hata: 'GECERSIZ_DEGER' })
    expect(hata(d, yapistir([iyi, { satir: 'a0000009', sutun: 'patent_no', deger: 'x' }]))).toEqual({ hata: 'SATIR_YOK' })
    for (const y of [S1, '__proto__']) expect(hata(d, yapistir([{ satir: y, sutun: 'patent_no', deger: 'x' }], y))).toEqual({ hata: 'GECERSIZ_KIMLIK' })
    const t = yap(d, { tur: 'sutunEkle', bolum: 'patent', tablo: 'patentler', yeni: { ad: 'Belge', tur: 'dosya' } })
    expect(hata(t.d, yapistir([{ satir: S1, sutun: t.eklenen, deger: { dokuman: 'd0000001' } }]))).toEqual({ hata: 'GECERSIZ_DEGER' })
    expect(satirlari(yap(t.d, yapistir([{ satir: S1, sutun: t.eklenen, deger: { adres: 'https://ornek.test/a', ad: '' } }])).d)).toMatchObject([{ [t.eklenen]: { adres: 'https://ornek.test/a', ad: '' } }])
  })
})
