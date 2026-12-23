import { describe, expect, it } from 'vitest'
import {
  birlestirmeyiHazirla,
  farkliAlanlar,
  gecmisGirisleriUret,
  gecmisSatirlari,
  kartIslemiUygula,
  projeGorevleri,
  VARSAYILAN_BILGI_BOLUMLERI,
  VARSAYILAN_SABLON_V1,
  VERI_SEMA_SURUMU,
  yeniProjeBilgiVerileri,
  type BolumOkumaSonucu,
  type GecmisGirisi,
  type GecmisSatiri,
  type Kayit,
  type KartIslemi
} from '../../../ortak/veri/src/index'

// F2-43a: Geçmişte her durum, değişikliğin yapıldığı andaki adlarla tam bir kez görünür. Veriler uydurmadır.
const TARIH = '2026-12-23T09:00:00.000Z'
const kisa = (s: GecmisSatiri) => [s.tur, s.sekme, s.bolum, s.satir, s.alan, s.onceki, s.yeni]

function proje() {
  let dosyalar: Record<string, unknown> = { ...yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI), etkin_madde: {}, tedarik: {}, gorevler: projeGorevleri(VARSAYILAN_SABLON_V1), dokumanlar: { dokumanlar: {} } }
  const girisler: GecmisGirisi[] = []
  let no = 1
  return {
    girisler,
    dosyalar: () => dosyalar,
    // İşlemlerin hepsi tek kayda yazılır; dönen: o kaydın geçmişte görünen satırları.
    yap: (...islemler: KartIslemi[]) => {
      const once = dosyalar
      let eklenen = ''
      for (const i of islemler) {
        const s = kartIslemiUygula(dosyalar, i, new Date(TARIH))
        if ('hata' in s) throw new Error(s.hata)
        dosyalar = { ...dosyalar, ...s.degisen }
        eklenen = s.eklenen ?? eklenen
      }
      no++
      const yeniler = Object.keys(dosyalar).flatMap((bolum) => {
        const degisenAlanlar = farkliAlanlar(once[bolum], dosyalar[bolum])
        if (degisenAlanlar.length === 0) return []
        const kayit: Kayit = { sema: VERI_SEMA_SURUMU, bolum, n: no, dayanak: [], tarih: TARIH, veri: dosyalar[bolum], degisenAlanlar }
        return gecmisGirisleriUret(`${bolum}_r${no}_00000000.dat`, kayit, once[bolum], [], { bagli: dosyalar })
      })
      girisler.push(...yeniler)
      return { satirlar: gecmisSatirlari(yeniler).map(kisa), eklenen }
    }
  }
}
const TEDARIK = { tur: 'tedarik' } as const

describe('geçmişin gösterimi (F2-43a)', () => {
  it('Bitti: alan değişti → sekme, bölüm, alan adı, önceki ve yeni değer', () => {
    const p = proje()
    expect(p.yap({ tur: 'deger', bolum: 'genel', alan: 'hedef_bitis_tarihi', deger: '2027-02-28' }).satirlar).toEqual([['değişti', 'Bilgiler', 'Genel Proje Bilgileri', null, 'Hedef bitiş tarihi', '', '28.02.2027']])
    expect(p.yap({ tur: 'deger', bolum: 'genel', alan: 'hedef_bitis_tarihi', deger: '2027-03-15' }).satirlar).toEqual([['değişti', 'Bilgiler', 'Genel Proje Bilgileri', null, 'Hedef bitiş tarihi', '28.02.2027', '15.03.2027']])
    expect(p.yap({ tur: 'gorevAlani', gorev: '21', alan: 'sure', deger: 5 }).satirlar).toEqual([['değişti', 'Görevler', null, expect.stringMatching(/^21 /), 'Süre', '', '5 gün']])
  })

  it('Bitti: açıklama değişince tek giriş, yalnızca metniyle', () => {
    const p = proje()
    p.yap({ tur: 'aciklama', alan: 'formulasyon_aciklamasi', metin: 'İlk' })
    expect(p.yap({ tur: 'aciklama', alan: 'formulasyon_aciklamasi', metin: 'İkinci' }).satirlar).toEqual([['değişti', 'Bilgiler', 'Proje Durumu ve Açıklamalar', null, 'Formülasyon', 'İlk', 'İkinci']])
  })

  it('Bitti: satır, alan, bölüm, görev, kart ve doküman eklenip silinince tek giriş; dolu alanların kısa özeti', () => {
    const p = proje()
    // boş dosyaya ilk satır: sıra listesi ve hazır kategoriler ayrıca görünmüyor
    const satir: KartIslemi[] = [
      { tur: 'satirEkle', yer: TEDARIK, satir: 'a0000001', sutun: 'malzeme', deger: 'Metanol (HPLC)' },
      { tur: 'satirDeger', yer: TEDARIK, satir: 'a0000001', sutun: 'siparis_miktari', deger: { sayi: 2, birim: 'L' } },
      { tur: 'satirDeger', yer: TEDARIK, satir: 'a0000001', sutun: 'siparis_tarihi', deger: '2026-11-12' }
    ]
    const ozet = p.yap(...satir).satirlar
    expect(ozet).toEqual([['eklendi', 'Tedarik', null, null, 'Satır', '', 'Metanol (HPLC) · 2 L · Sipariş tarihi: 12.11.2026 · Sipariş edildi']])
    expect(p.yap({ tur: 'satirSil', yer: TEDARIK, satir: 'a0000001' }).satirlar).toEqual([['silindi', 'Tedarik', null, null, 'Satır', ozet[0][6], '']])

    const g = p.yap({ tur: 'gorevEkle', ad: 'Ek stabilite', grup: 6 })
    expect(g.satirlar).toEqual([['eklendi', 'Görevler', null, null, 'Görev', '', '33 · Ek stabilite']])
    expect(p.yap({ tur: 'gorevSil', gorev: g.eklenen }).satirlar).toEqual([['silindi', 'Görevler', null, null, 'Görev', '33 · Ek stabilite', '']])

    const b = p.yap({ tur: 'bolumEkle', ad: 'Stabilite' })
    expect(b.satirlar).toMatchObject([['eklendi', 'Bilgiler', 'Stabilite', null, 'Bölüm', '', expect.any(String)]])
    const a = p.yap({ tur: 'alanEkle', bolum: b.eklenen, ad: 'Sertlik', alanTuru: 'metin' })
    expect(a.satirlar).toEqual([['eklendi', 'Bilgiler', 'Stabilite', null, 'Sertlik', '', 'Sertlik']])
    p.yap({ tur: 'deger', bolum: b.eklenen, alan: a.eklenen, deger: '95 N' })
    expect(p.yap({ tur: 'bolumSil', bolum: b.eklenen }).satirlar).toEqual([['silindi', 'Bilgiler', 'Stabilite', null, 'Bölüm', 'Sertlik: 95 N', '']])

    const em = p.yap({ tur: 'etkinMaddeEkle', ad: 'Madde A' })
    expect(em.satirlar).toMatchObject([['eklendi', 'Etkin Madde', 'Madde A', null, 'Etkin madde', '', expect.stringContaining('Madde A')]])
    const m = p.yap({ tur: 'menseiEkle', etkinMadde: em.eklenen, uretici: { ad: 'Üretici B' }, ulke: null })
    expect(m.satirlar).toEqual([['eklendi', 'Etkin Madde', 'Üretici B', null, 'Menşei', '', 'Üretici B']])

    const d = p.yap({ tur: 'dokumanEkle', dokuman: { ad: 'Rapor.docx', saklama: 'kopya', yol: 'Rapor.docx', gorev: '17', aciklama: null } })
    expect(d.satirlar).toEqual([['eklendi', 'Dokümanlar', null, null, 'Doküman', '', 'Rapor.docx']])
    expect(p.yap({ tur: 'dokumanAlani', dokuman: d.eklenen, alan: 'gorev', deger: null }).satirlar).toEqual([['değişti', 'Dokümanlar', null, 'Rapor.docx', 'Görev', '17 Pivotal BE çalışması', 'Proje geneli']])
    expect(p.yap({ tur: 'dokumanKaldir', dokuman: d.eklenen }).satirlar).toEqual([['silindi', 'Dokümanlar', null, null, 'Doküman', 'Rapor.docx', '']])
  })

  it('Bitti: yalnızca sıra değişince tek giriş', () => {
    const p = proje()
    const ekle = (satir: string, deger: string): KartIslemi => ({ tur: 'satirEkle', yer: TEDARIK, satir, sutun: 'malzeme', deger })
    p.yap(ekle('a0000001', 'A'), ekle('a0000002', 'B'), ekle('a0000003', 'C'))
    expect(p.yap({ tur: 'satirTasi', yer: TEDARIK, satir: 'a0000003', yon: 0 }).satirlar).toEqual([['sıra değişti', 'Tedarik', null, null, 'Satır sırası', 'A\nB\nC', 'C\nA\nB']])
    expect(p.yap({ tur: 'gorevTasi', gorev: '17', yon: 0 }).satirlar).toEqual([['sıra değişti', 'Görevler', null, null, 'Görev sırası', '13 Pilot BE numunesi üretimi\n14 Pilot BE numunesi analizleri & MB analizi\n15 Pilot BE çalışması\n17 Pivotal BE çalışması', '17 Pivotal BE çalışması\n13 Pilot BE numunesi üretimi\n14 Pilot BE numunesi analizleri & MB analizi\n15 Pilot BE çalışması']])
    expect(p.yap({ tur: 'bolumTasi', bolum: 'durum', yon: 1 }).satirlar).toEqual([['sıra değişti', 'Bilgiler', null, null, 'Bölüm sırası', expect.stringMatching(/Proje Durumu ve Açıklamalar$/), expect.stringMatching(/^Proje Durumu ve Açıklamalar\n/)]])
    // Aynı kayıtta hem ekleme hem taşıma: ikisi de birer kez
    expect(p.yap(ekle('a0000004', 'D'), { tur: 'satirTasi', yer: TEDARIK, satir: 'a0000001', yon: 0 }).satirlar.map((s) => s[0]).sort()).toEqual(['eklendi', 'sıra değişti'])
  })

  it('Bitti: alan sonradan yeniden adlandırılınca ya da silinince eski giriş o andaki adla kalıyor', () => {
    const p = proje()
    const a = p.yap({ tur: 'alanEkle', bolum: 'formulasyon', ad: 'Sertlik', alanTuru: 'sayi_birim', secenekler: ['N'] }).eklenen
    p.yap({ tur: 'deger', bolum: 'formulasyon', alan: a, deger: { sayi: 95, birim: 'N' } })
    expect(p.yap({ tur: 'alanAdi', bolum: 'formulasyon', alan: a, ad: 'Tablet sertliği' }).satirlar).toEqual([['değişti', 'Bilgiler', 'Formülasyon ve Üretim', 'Tablet sertliği', 'Alan adı', 'Sertlik', 'Tablet sertliği']])
    expect(p.yap({ tur: 'alanSil', bolum: 'formulasyon', alan: a }).satirlar).toEqual([['silindi', 'Bilgiler', 'Formülasyon ve Üretim', null, 'Tablet sertliği', 'Tablet sertliği · 95 N', '']])
    expect(gecmisSatirlari(p.girisler).map((s) => s.alan)).toEqual(['Sertlik', 'Sertlik', 'Alan adı', 'Tablet sertliği'])
  })

  it('bağlı kaydın adı öteki dosyadan: siparişin bağı ürünün adıyla yazılıyor; ürün silinince tek giriş', () => {
    const p = proje()
    const R = { tur: 'bilgi', bolum: 'referans', tablo: 'referans_urunler' } as const
    p.yap({ tur: 'satirEkle', yer: R, satir: 'c0000001', sutun: 'referans_urun', deger: 'Ürün R' }, { tur: 'satirEkle', yer: TEDARIK, satir: 'a0000001', sutun: 'kategori', deger: 'referans_urun' })
    expect(p.yap({ tur: 'referansBagla', satir: 'a0000001', urun: 'c0000001' }).satirlar).toContainEqual(['değişti', 'Tedarik', null, 'Ürün R', 'Referans ürün bağı', '', 'Ürün R'])
    expect(p.yap({ tur: 'satirSil', yer: R, satir: 'c0000001' }).satirlar).toEqual([['silindi', 'Bilgiler', 'Referans Ürün Bilgileri', null, 'Satır', 'Ürün R', '']])
  })

  it('Bitti: eski biçimde yazılmış giriş hatasız okunuyor; adı ve türü boş', () => {
    const eski: GecmisGirisi[] = [
      { kimlik: 'a|x', tarih: TARIH, bolum: 'genel', kayit: 'a', alan: 'bilgiBolumleri.genel.alanlar.doz.deger', onceki: '5 mg', yeni: { sayi: 10, birim: 'mg' } },
      { kimlik: 'a|y', tarih: TARIH, bolum: 'genel', kayit: 'a', alan: 'y', yeni: 1, secilmeyen: true }
    ]
    expect(gecmisSatirlari(eski).map(kisa)).toEqual([
      [null, null, null, null, '', '5 mg', '10 mg'],
      [null, null, null, null, '', '', '1']
    ])
  })

  it('beklenmeyen biçimdeki veri kaydı durdurmuyor', () => {
    const kayit: Kayit = { sema: VERI_SEMA_SURUMU, bolum: 'gorevler', n: 2, dayanak: [], tarih: TARIH, veri: { gorevler: 3, gorevSirasi: 'x' }, degisenAlanlar: ['gorevler', 'gorevSirasi', 'x.y'] }
    expect(gecmisGirisleriUret('gorevler_r2_00000000.dat', kayit, null)).toHaveLength(3)
  })
})

describe('birleşik kaydın geçmişi (F2-43a)', () => {
  // İki dal: ikisi de temel kayda dayanıyor.
  function birlestir(bolum: string, temel: unknown, esas: unknown, dal: unknown, secimler: Record<string, 'esas' | 'dal'> | null) {
    const kayit = (n: number, dayanak: string[], veri: unknown): Kayit => ({ sema: VERI_SEMA_SURUMU, bolum, n, dayanak, tarih: TARIH, veri, degisenAlanlar: [] })
    const [t, e, d] = [`${bolum}_r1_00000000.dat`, `${bolum}_r2_22222222.dat`, `${bolum}_r2_11111111.dat`]
    const kayitlar = new Map([[t, kayit(1, [], temel)], [e, kayit(2, [t], esas)], [d, kayit(2, [t], dal)]].map(([ad, k]) => [ad as string, { ad: ad as string, kayit: k as Kayit }]))
    const h = birlestirmeyiHazirla({ bolum, esas: kayitlar.get(e)!, kayitlar, bozukDosyaVar: false } as unknown as BolumOkumaSonucu, e, d, secimler, { tarih: new Date(TARIH) })
    if (h.durum !== 'hazır') throw new Error(JSON.stringify(h))
    return gecmisSatirlari(gecmisGirisleriUret(`${bolum}_r3_33333333.dat`, h.kayit, esas, h.secilmeyenler, { dalVerisi: dal })).map(kisa)
  }
  const temel = projeGorevleri(VARSAYILAN_SABLON_V1)
  const gorev = (islem: KartIslemi, veri: unknown = temel): unknown => {
    const s = kartIslemiUygula({ gorevler: veri }, islem, new Date(TARIH))
    if ('hata' in s) throw new Error(s.hata)
    return s.degisen.gorevler
  }
  const durum = (deger: string): unknown => gorev({ tur: 'gorevAlani', gorev: '17', alan: 'durum', deger })

  it('Bitti: yanıtlanan soru tek giriş: önceki değer seçilmeyen, yeni değer seçilen (iki seçimde de)', () => {
    const alan = 'gorevler.17.durum'
    expect(birlestir('gorevler', temel, durum('Beklemede'), durum('Devam ediyor'), { [alan]: 'esas' })).toEqual([['çakışma çözüldü', 'Görevler', null, '17 Pivotal BE çalışması', 'Durum', 'Devam ediyor', 'Beklemede']])
    expect(birlestir('gorevler', temel, durum('Beklemede'), durum('Devam ediyor'), { [alan]: 'dal' })).toEqual([['çakışma çözüldü', 'Görevler', null, '17 Pivotal BE çalışması', 'Durum', 'Beklemede', 'Devam ediyor']])
  })

  it('silinen ve değiştirilen satırda seçim: tutulan görev ya da "(silindi)"', () => {
    const silen = gorev({ tur: 'gorevSil', gorev: '17' })
    const [esas, dal] = [durum('Beklemede'), silen]
    for (const [secim, sonuc] of [['esas', ['(silindi)', '17 · Pivotal BE çalışması · Beklemede']], ['dal', ['17 · Pivotal BE çalışması · Beklemede', '(silindi)']]] as const) {
      expect(birlestir('gorevler', temel, esas, dal, { 'gorevler.17': secim })).toEqual([['çakışma çözüldü', 'Görevler', null, '17 Pivotal BE çalışması', 'Görev', ...sonuc]])
      const ters = secim === 'esas' ? 'dal' : 'esas'
      expect(birlestir('gorevler', temel, dal, esas, { 'gorevler.17': ters })).toEqual([['çakışma çözüldü', 'Görevler', null, '17 Pivotal BE çalışması', 'Görev', ...sonuc]])
    }
  })

  it('Bitti: sorusuz birleşmede öteki dalın kendi kaydıyla yazılmış değişiklikler yinelenmiyor; yalnızca birleştirmenin değiştirdiği görünüyor', () => {
    expect(birlestir('gorevler', temel, durum('Beklemede'), gorev({ tur: 'gorevAlani', gorev: '1', alan: 'sure', deger: 5 }), null)).toEqual([])
    // İki taraf da görev ekledi: ikisi de 33; birine 34 verildi
    const s = birlestir('gorevler', temel, gorev({ tur: 'gorevEkle', ad: 'Görev X', grup: 6 }), gorev({ tur: 'gorevEkle', ad: 'Görev Y', grup: 6 }), null)
    expect(s).toEqual([['değişti', 'Görevler', null, expect.stringMatching(/^34 Görev [XY]$/), 'Görev no', '33', '34']])
  })
})
