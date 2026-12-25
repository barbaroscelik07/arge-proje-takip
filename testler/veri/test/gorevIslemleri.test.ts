import { describe, expect, it } from 'vitest'
import {
  gorevlerSekmesi,
  kartIslemiUygula,
  milestoneHesabi,
  milestoneSekmesi,
  projeGorevleri,
  VARSAYILAN_MILESTONE_TANIMI as TANIM,
  VARSAYILAN_SABLON_V1,
  type GorevAlani,
  type KartIslemi,
  type ProjeGorevleriVerisi
} from '../../../ortak/veri/src/index'

// F2-39 – F2-41: Görevler ve Milestone sekmelerinin işlemleri ve görünümleri. Veriler uydurmadır.
const BUGUN = '2026-12-23'

function proje() {
  let gorevler = projeGorevleri(VARSAYILAN_SABLON_V1)
  const dene = (islem: KartIslemi) => {
    const once = structuredClone(gorevler)
    const s = kartIslemiUygula({ gorevler }, islem, new Date('2026-12-23T10:00:00.000Z'))
    expect(gorevler).toEqual(once) // girdi değişmez
    return s
  }
  const yap = (islem: KartIslemi): string => {
    const s = dene(islem)
    if ('hata' in s) throw new Error(s.hata)
    gorevler = s.degisen.gorevler as ProjeGorevleriVerisi
    return s.eklenen ?? ''
  }
  const sekme = () => gorevlerSekmesi(gorevler, TANIM, BUGUN)
  return {
    dene,
    yap,
    veri: () => gorevler,
    yukle: (v: ProjeGorevleriVerisi) => void (gorevler = v),
    sekme,
    alan: (gorev: string, alan: GorevAlani, deger: unknown) => void yap({ tur: 'gorevAlani', gorev, alan, deger }),
    g: (kimlik: string) => sekme().gruplar.flatMap((x) => x.gorevler).find((x) => x.kimlik === kimlik)!,
    grup: (no: number) => sekme().gruplar.find((x) => x.no === no)!,
    milestone: () => milestoneSekmesi(gorevler, TANIM, BUGUN)!
  }
}

describe('Görevler sekmesi (F2-39)', () => {
  it('Bitti: yeni projede 32 görev 9 grupta; uygulanamaz görev grup sayısına yansıyor', () => {
    const p = proje()
    expect(p.sekme().gruplar.map((x) => [x.no, x.gorevler.map((y) => y.no)])).toEqual([
      [1, [1, 12]], [2, [2, 3, 4]], [3, [6, 18, 19]], [4, [5, 7, 10, 22]], [5, [8, 9, 31]], [6, [16, 20, 11]], [7, [13, 14, 15, 17, 32]], [8, [21, 24]], [9, [23, 25, 26, 27, 28, 29, 30]]
    ])
    p.alan('22', 'durum', 'Uygulanamaz')
    p.alan('5', 'durum', 'Tamamlandı')
    expect(p.grup(4)).toMatchObject({ tamamlanan: 1, uygulanabilir: 3, uygulanamaz: 1, yuzde: 33 })
  })

  it('Bitti: süre girilince planlanan bitiş hesaplanıyor; elle girilen bitiş süreyi değiştiriyor', () => {
    const p = proje()
    p.alan('17', 'planlanan_baslangic', '2026-10-15')
    p.alan('17', 'sure', 79)
    expect(p.g('17')).toMatchObject({ planlananBaslangic: { tarih: '2026-10-15', hesaplandi: false }, planlananBitis: { tarih: '2027-01-01', hesaplandi: true }, gecikmeli: false })
    p.alan('17', 'planlanan_bitis', '2026-12-01')
    expect(p.g('17')).toMatchObject({ planlananBitis: { tarih: '2026-12-01', hesaplandi: false }, gecikmeli: true })
    expect(p.g('17').sure).toBe(48)
    for (const sure of [0, 2.5, '5']) expect(p.dene({ tur: 'gorevAlani', gorev: '17', alan: 'sure', deger: sure })).toEqual({ hata: 'GECERSIZ_DEGER' })
  })

  it('Bitti: görev adı değişince numara ve Milestone bağlantısı aynı; ad boş bırakılamıyor', () => {
    const p = proje()
    p.alan('17', 'ad', ' BE çalışması ')
    expect(p.g('17')).toMatchObject({ no: 17, ad: 'BE çalışması', milestonelar: [TANIM.adimlar.find((a) => a.no === 14)!.ad] })
    for (const deger of [null, ' ']) expect(p.dene({ tur: 'gorevAlani', gorev: '17', alan: 'ad', deger })).toEqual({ hata: 'GECERSIZ_DEGER' })
    expect(p.dene({ tur: 'gorevAlani', gorev: '17', alan: 'no' as GorevAlani, deger: 5 })).toEqual({ hata: 'GECERSIZ_DEGER' })
  })

  it('BT-041: gerçekleşen tarihler durumu değiştiriyor; Uygulanamaz ve silinen tarih değiştirmiyor; "Tamamlandı" tarih yazmıyor', () => {
    const p = proje()
    p.alan('1', 'gerceklesen_baslangic', '2026-12-01')
    expect(p.g('1').durum).toBe('Devam ediyor')
    p.alan('1', 'durum', 'Beklemede')
    p.alan('1', 'gerceklesen_baslangic', '2026-12-02')
    expect(p.g('1').durum).toBe('Beklemede') // yalnızca Başlamadı değişir
    p.alan('1', 'gerceklesen_bitis', '2026-12-10')
    expect(p.g('1').durum).toBe('Tamamlandı')
    p.alan('1', 'gerceklesen_bitis', null)
    expect(p.g('1').durum).toBe('Tamamlandı')
    p.alan('2', 'durum', 'Uygulanamaz')
    p.alan('2', 'gerceklesen_bitis', '2026-12-10')
    expect(p.g('2')).toMatchObject({ durum: 'Uygulanamaz', gerceklesenBitis: '2026-12-10' })
    p.alan('3', 'durum', 'Tamamlandı')
    expect(p.g('3').gerceklesenBitis).toBeNull()
  })

  it('BT-041: görev yeniden açılınca gerçekleşen bitiş aynı işlemde boşalıyor; Uygulanamaz yapılınca silinmiyor', () => {
    for (const durum of ['Başlamadı', 'Devam ediyor', 'Beklemede']) {
      const p = proje()
      p.alan('1', 'gerceklesen_bitis', '2026-12-10')
      p.alan('1', 'durum', durum)
      expect(p.g('1')).toMatchObject({ durum, gerceklesenBitis: null })
    }
    const p = proje()
    p.alan('1', 'gerceklesen_bitis', '2026-12-10')
    p.alan('1', 'durum', 'Uygulanamaz')
    expect(p.g('1').gerceklesenBitis).toBe('2026-12-10')
  })

  it('BT-041: öncül: başlangıç hesaplanıyor; zinciri kendine döndürecek görev seçilemiyor; eşzamanlı değişiklikle oluşan döngüde tarih boş, program takılmıyor', () => {
    const p = proje()
    p.alan('13', 'planlanan_baslangic', '2026-10-01')
    p.alan('13', 'sure', 10)
    p.alan('14', 'oncul', '13')
    p.alan('14', 'sure', 5)
    p.alan('15', 'oncul', '14')
    expect(p.g('14')).toMatchObject({ planlananBaslangic: { tarih: '2026-10-11', hesaplandi: true }, planlananBitis: { tarih: '2026-10-15', hesaplandi: true }, ardillar: 1 })
    expect(p.g('15').planlananBaslangic).toEqual({ tarih: '2026-10-16', hesaplandi: true })
    expect(p.g('13').onculOlamaz.sort()).toEqual(['13', '14', '15'])
    for (const oncul of ['13', '15', 'olmayan']) expect(p.dene({ tur: 'gorevAlani', gorev: '13', alan: 'oncul', deger: oncul })).toEqual({ hata: 'GECERSIZ_DEGER' })
    // İki bilgisayarın ayrı ayrı geçerli iki değişikliği birleşince döngü oluşur.
    const dongulu = structuredClone(p.veri())
    Object.assign(dongulu.gorevler['13'], { oncul: '15', planlanan_baslangic: null })
    dongulu.gorevler['15'].sure = 3
    p.yukle(dongulu)
    for (const k of ['13', '14', '15']) expect(p.g(k)).toMatchObject({ planlananBaslangic: { tarih: null }, planlananBitis: { tarih: null } })
    p.alan('13', 'oncul', null) // döngü elle çözülebiliyor
    p.alan('13', 'planlanan_baslangic', '2026-10-01')
    expect(p.g('15').planlananBaslangic.tarih).toBe('2026-10-16')
  })
})

describe('görev ekleme, silme ve sıra (F2-40, F2-41b)', () => {
  it('Bitti: eklenen görev seçilen grubun sonunda ve yeni numarayla; adsız ya da grupsuz görev eklenmiyor', () => {
    const p = proje()
    const yeni = p.yap({ tur: 'gorevEkle', ad: ' Ek stabilite ', grup: 6 })
    expect(p.grup(6).gorevler.map((x) => [x.no, x.ad]).at(-1)).toEqual([33, 'Ek stabilite'])
    expect(p.g(yeni)).toMatchObject({ durum: 'Başlamadı', milestonelar: [] })
    expect(p.dene({ tur: 'gorevEkle', ad: ' ', grup: 6 })).toEqual({ hata: 'GECERSIZ_AD' })
    expect(p.dene({ tur: 'gorevEkle', ad: 'x', grup: 10 })).toEqual({ hata: 'GRUP_YOK' })
  })

  it('Bitti: çoğaltılan görev hemen altta, yeni ve tekil numarayla; ad, sorumlu, süre, açıklama geçiyor, durum ve tarihler geçmiyor', () => {
    const p = proje()
    for (const [alan, deger] of [['sorumlu', 'Kişi A'], ['sure', 5], ['aciklama', 'Not'], ['oncul', '1'], ['planlanan_baslangic', '2026-10-01'], ['gerceklesen_bitis', '2026-10-05']] as const) p.alan('17', alan, deger)
    const kopya = p.yap({ tur: 'gorevCogalt', gorev: '17' })
    expect(p.grup(7).gorevler.map((x) => x.no)).toEqual([13, 14, 15, 17, 33, 32])
    expect(p.g(kopya)).toMatchObject({ ad: 'Pivotal BE çalışması', sorumlu: 'Kişi A', sure: 5, aciklama: 'Not', durum: 'Başlamadı', oncul: null, gerceklesenBitis: null, planlananBaslangic: { tarih: null }, milestonelar: [] })
    expect(p.g('17').durum).toBe('Tamamlandı')
    p.yap({ tur: 'gorevCogalt', gorev: '17' })
    expect(new Set(Object.values(p.veri().gorevler).map((x) => x.no)).size).toBe(34)
  })

  it('BT-041: öncülü silinen görevin son hesaplanan başlangıcı kalıyor; elle girilmiş başlangıç değişmiyor', () => {
    const p = proje()
    p.alan('13', 'planlanan_baslangic', '2026-10-01')
    p.alan('13', 'sure', 10)
    p.alan('14', 'oncul', '13')
    p.alan('15', 'oncul', '13')
    p.alan('15', 'planlanan_baslangic', '2026-11-01')
    p.yap({ tur: 'gorevSil', gorev: '13' })
    expect(p.g('14')).toMatchObject({ oncul: null, planlananBaslangic: { tarih: '2026-10-11', hesaplandi: false } })
    expect(p.g('15').planlananBaslangic.tarih).toBe('2026-11-01')
    expect(p.grup(7).gorevler.map((x) => x.no)).toEqual([14, 15, 17, 32])
  })

  it('Bitti: sıra kendi grubunda değişiyor; öteki gruplar ve numaralar aynı; sürükleme yeni sırayı veriyor', () => {
    const p = proje()
    const oteki = (): unknown => p.sekme().gruplar.filter((x) => x.no !== 7).map((x) => x.gorevler.map((y) => y.no))
    const once = oteki()
    p.yap({ tur: 'gorevTasi', gorev: '17', yon: 'yukari' })
    expect(p.grup(7).gorevler.map((x) => x.no)).toEqual([13, 14, 17, 15, 32])
    p.yap({ tur: 'gorevTasi', gorev: '32', yon: 0 })
    p.yap({ tur: 'gorevTasi', gorev: '13', yon: 4 })
    expect(p.grup(7).gorevler.map((x) => x.no)).toEqual([32, 14, 17, 15, 13])
    expect(oteki()).toEqual(once)
    for (const yon of ['asagi', 5, -1, 1.5] as const) expect(p.dene({ tur: 'gorevTasi', gorev: '13', yon })).toEqual({ hata: 'TASINAMAZ' })
  })
})

describe('Milestone sekmesi (F2-41)', () => {
  it('Bitti: adım durumları ve PM yüzdesi F2-19 sonucuyla aynı; fazlar ve bağlı görevler; eşleştirilmemiş adım', () => {
    const p = proje()
    p.alan('15', 'durum', 'Uygulanamaz')
    p.alan('17', 'gerceklesen_bitis', '2026-12-01')
    p.yap({ tur: 'gorevSil', gorev: '24' })
    const h = milestoneHesabi(TANIM, p.veri(), BUGUN)
    const m = p.milestone()
    expect(m).toMatchObject({ tamamlanan: h.tamamlanan, uygulanabilir: h.uygulanabilir, yuzde: h.yuzde, eslestirilmemis: 1 })
    expect(m.fazlar.flatMap((f) => f.adimlar).map((a) => [a.no, a.durum])).toEqual(h.adimlar.map((a) => [a.no, a.durum]))
    expect(m.fazlar.map((f) => [f.no, f.adimlar.length])).toEqual([[1, 4], [2, 3], [3, 4], [4, 3], [5, 2]])
    expect(m.fazlar[3].adimlar.find((a) => a.no === 14)).toMatchObject({ durum: 'Tamamlandı', gorevler: [{ no: 15, uygulanamaz: true }, { no: 17, uygulanamaz: false }] })
    expect(m.fazlar[4].adimlar.find((a) => a.no === 16)).toMatchObject({ durum: 'Eşleştirilmemiş', gorevler: [] })
    expect(milestoneSekmesi(p.veri(), null, BUGUN)).toBeNull()
  })

  it('BT-041: bağlı görevlerden biri tarihsizse adım tamamlandı ama tarihi yok', () => {
    const p = proje()
    const adim = () => p.milestone().fazlar[2].adimlar.find((a) => a.no === 9)!
    p.alan('8', 'gerceklesen_bitis', '2026-09-05')
    p.alan('9', 'durum', 'Tamamlandı')
    expect(adim()).toMatchObject({ durum: 'Tamamlandı', tamamlanmaTarihi: null })
    p.alan('9', 'gerceklesen_bitis', '2026-09-20')
    expect(adim().tamamlanmaTarihi).toBe('2026-09-20')
  })
})

describe('Planlanan başlangıç, süre ve bitiş birbirine bağlı (F3-20c)', () => {
  const TERS = { hata: 'BITIS_BASLANGICTAN_ONCE' }
  // Görevin ekrandaki planı ve kayıttaki hali: [başlangıç, süre, bitiş]
  const kur = (degerler: Record<string, Partial<ProjeGorevleriVerisi['gorevler'][string]>>) => {
    const p = proje()
    const v = structuredClone(p.veri())
    for (const [k, d] of Object.entries(degerler)) Object.assign(v.gorevler[k], d)
    p.yukle(v)
    return {
      ...p,
      ekran: (k: string) => [p.g(k).planlananBaslangic.tarih, p.g(k).sure, p.g(k).planlananBitis.tarih],
      kayit: (k: string) => { const g = p.veri().gorevler[k]; return [g.planlanan_baslangic ?? null, g.sure ?? null, g.planlanan_bitis ?? null] },
      ters: (k: string, alan: GorevAlani, deger: unknown) => expect(p.dene({ tur: 'gorevAlani', gorev: k, alan, deger })).toEqual(TERS)
    }
  }

  it('Bitti: süre değişince bitiş, bitiş değişince süre, başlangıç değişince bitiş kayıyor', () => {
    const p = kur({ 1: { planlanan_baslangic: '2026-10-01', sure: 31 } })
    expect(p.ekran('1')).toEqual(['2026-10-01', 31, '2026-10-31'])
    p.alan('1', 'planlanan_bitis', '2026-10-10')
    expect(p.kayit('1')).toEqual(['2026-10-01', 10, '2026-10-10'])
    p.alan('1', 'planlanan_baslangic', '2026-10-05')
    expect(p.kayit('1')).toEqual(['2026-10-05', 10, '2026-10-14'])
    p.alan('1', 'sure', 3)
    expect(p.kayit('1')).toEqual(['2026-10-05', 3, null])
    expect(p.ekran('1')).toEqual(['2026-10-05', 3, '2026-10-07'])
    p.alan('1', 'planlanan_baslangic', '2026-11-01')
    expect(p.ekran('1')).toEqual(['2026-11-01', 3, '2026-11-03'])
    p.alan('1', 'planlanan_bitis', '2026-11-01') // tek gün
    expect(p.ekran('1')).toEqual(['2026-11-01', 1, '2026-11-01'])
  })

  it('Bitti: süre boşken bitiş yazılınca süre doluyor; bitiş silinince süre, süre silinince bitiş boşalıyor', () => {
    const p = kur({ 1: { planlanan_baslangic: '2026-10-01' } })
    p.alan('1', 'planlanan_bitis', '2026-10-05')
    expect(p.kayit('1')).toEqual(['2026-10-01', 5, '2026-10-05'])
    p.alan('1', 'planlanan_bitis', null)
    expect(p.kayit('1')).toEqual(['2026-10-01', null, null])
    p.alan('1', 'planlanan_bitis', '2026-10-05')
    p.alan('1', 'sure', null)
    expect(p.kayit('1')).toEqual(['2026-10-01', null, null])
  })

  it('Bitti: başlangıç boşken hiçbiri hesaplanmıyor, yazılanlar duruyor; başlangıç girilince süre aynı, bitiş ona göre', () => {
    const p = kur({})
    p.alan('1', 'sure', 5)
    p.alan('1', 'planlanan_bitis', '2026-10-20')
    expect([p.ekran('1'), p.kayit('1')]).toEqual([[null, 5, '2026-10-20'], [null, 5, '2026-10-20']])
    p.alan('1', 'sure', null)
    expect(p.kayit('1')).toEqual([null, null, '2026-10-20'])
    p.alan('1', 'sure', 5)
    p.alan('1', 'planlanan_baslangic', '2026-10-01')
    expect(p.kayit('1')).toEqual(['2026-10-01', 5, '2026-10-05'])
    p.alan('1', 'planlanan_baslangic', null)
    expect(p.kayit('1')).toEqual([null, 5, '2026-10-05'])
    p.alan('1', 'planlanan_bitis', null)
    expect(p.kayit('1')).toEqual([null, 5, null])
  })

  it('Bitti: başlangıçtan önceki bitiş kabul edilmiyor; yalnızca bitiş yazılıysa başlangıç girilince bitiş kaymıyor, süre aynı işlemde yazılıyor', () => {
    const p = kur({ 1: { planlanan_baslangic: '2026-10-10', sure: 5 }, 2: { planlanan_bitis: '2026-10-20' }, 3: { oncul: '1' } })
    p.ters('1', 'planlanan_bitis', '2026-10-09')
    p.ters('3', 'planlanan_bitis', '2026-10-14') // başlangıcı öncülden: 15.10
    p.ters('2', 'planlanan_baslangic', '2026-10-21')
    p.alan('2', 'planlanan_baslangic', '2026-10-11')
    expect(p.kayit('2')).toEqual(['2026-10-11', 10, '2026-10-20'])
  })

  it('Bitti: öncül kayınca süre aynı kalıyor, elle yazılmış bitiş de zincir boyunca kayıyor', () => {
    const p = kur({ 1: { planlanan_baslangic: '2026-10-01', sure: 5 }, 2: { oncul: '1', sure: 10 }, 3: { oncul: '2', sure: 2, planlanan_bitis: '2026-10-12' } })
    p.alan('2', 'planlanan_bitis', '2026-10-08') // 06.10 – 08.10: süre aynı işlemde güncellenir, elle yazılan bitiş kayıtta durur
    expect([p.kayit('2'), p.ekran('2'), p.g('2').planlananBitis.hesaplandi]).toEqual([[null, 3, '2026-10-08'], ['2026-10-06', 3, '2026-10-08'], false])
    // 3: başlangıcı bu işlemle 16.10'dan 09.10'a kaydı; tarihleri tersti, yazılı süresi 2
    expect([p.kayit('3'), p.ekran('3')]).toEqual([[null, 2, null], ['2026-10-09', 2, '2026-10-10']])
    p.alan('1', 'sure', 7)
    expect([p.ekran('2'), p.ekran('3')]).toEqual([['2026-10-08', 3, '2026-10-10'], ['2026-10-11', 2, '2026-10-12']])
    expect([p.kayit('2'), p.g('2').planlananBitis.hesaplandi]).toEqual([[null, 3, null], true]) // kayınca hesaplanır
  })

  it('Bitti: eski kayıtta tarihler esas: öncül kayınca tarihlerden bulunan süre korunuyor; dokunulmayan görevin kaydı değişmiyor', () => {
    const eski = { 1: { planlanan_baslangic: '2026-10-01', sure: 5 }, 2: { oncul: '1', sure: 2, planlanan_bitis: '2026-10-15' }, 3: { planlanan_baslangic: '2026-10-01', sure: 2, planlanan_bitis: '2026-10-04' } }
    const p = kur(eski)
    expect([p.ekran('2'), p.ekran('3')]).toEqual([['2026-10-06', 10, '2026-10-15'], ['2026-10-01', 4, '2026-10-04']])
    p.alan('2', 'sorumlu', 'Kişi A')
    p.alan('1', 'aciklama', 'Not')
    expect([p.kayit('2'), p.kayit('3')]).toEqual([[null, 2, '2026-10-15'], ['2026-10-01', 2, '2026-10-04']])
    p.alan('1', 'planlanan_baslangic', '2026-10-02')
    expect([p.kayit('2'), p.ekran('2')]).toEqual([[null, 10, null], ['2026-10-07', 10, '2026-10-16']])
    p.alan('3', 'planlanan_baslangic', '2026-10-11')
    expect(p.kayit('3')).toEqual(['2026-10-11', 4, '2026-10-14'])
  })

  it('Bitti: öncüllü görevde yalnızca bitiş yazılıysa süre gösteriliyor, kaydedilmiyor; öncül kayınca bitiş yerinde, başlangıç geçerse süre "—"', () => {
    const p = kur({ 1: { planlanan_baslangic: '2026-10-01', sure: 5 }, 2: { oncul: '1', planlanan_bitis: '2026-10-10' } })
    expect([p.ekran('2'), p.kayit('2')]).toEqual([['2026-10-06', 5, '2026-10-10'], [null, null, '2026-10-10']])
    const elle = kur({ 1: { planlanan_baslangic: '2026-10-01', sure: 5 }, 2: { oncul: '1', planlanan_bitis: '2026-10-10' } })
    elle.alan('2', 'planlanan_baslangic', '2026-10-08')
    expect(elle.kayit('2')).toEqual(['2026-10-08', 3, '2026-10-10'])
    p.alan('1', 'sure', 8)
    expect([p.ekran('2'), p.kayit('2')]).toEqual([['2026-10-09', 2, '2026-10-10'], [null, null, '2026-10-10']])
    p.alan('1', 'sure', 15)
    expect([p.ekran('2'), p.kayit('2')]).toEqual([['2026-10-16', null, '2026-10-10'], [null, null, '2026-10-10']])
    p.alan('2', 'planlanan_baslangic', '2026-10-09') // elle: bitiş kaymaz
    expect(p.kayit('2')).toEqual(['2026-10-09', 2, '2026-10-10'])
  })

  it('Bitti: süresi boş görevde öncülün mü bitişin mi önce girildiği fark etmiyor; elle yazılan bitiş "hesaplandı" değil ve öncül kaldırılınca kalıyor', () => {
    const sonuclar = [['oncul', 'planlanan_bitis'], ['planlanan_bitis', 'oncul']].map((sira) => {
      const p = kur({ 1: { planlanan_baslangic: '2026-10-01', sure: 5 } })
      const adim = () => [p.ekran('2'), p.kayit('2'), p.g('2').planlananBitis.hesaplandi]
      for (const alan of sira) p.alan('2', alan as GorevAlani, alan === 'oncul' ? '1' : '2026-10-10')
      const girildi = adim()
      p.alan('1', 'sure', 7)
      const kaydi = adim()
      p.alan('2', 'oncul', null)
      return [girildi, kaydi, adim()]
    })
    expect(sonuclar[0]).toEqual([
      [['2026-10-06', 5, '2026-10-10'], [null, null, '2026-10-10'], false],
      [['2026-10-08', 3, '2026-10-10'], [null, null, '2026-10-10'], false],
      [[null, null, '2026-10-10'], [null, null, '2026-10-10'], false]
    ])
    expect(sonuclar[1]).toEqual(sonuclar[0])
  })

  it('Bitti: süresi dolu görevde elle yazılan bitiş ve süresi öncül kaldırılınca kalıyor', () => {
    const p = kur({ 1: { planlanan_baslangic: '2026-10-01', sure: 5 }, 2: { oncul: '1', sure: 10 } })
    p.alan('2', 'planlanan_bitis', '2026-10-08')
    p.alan('2', 'oncul', null)
    expect([p.ekran('2'), p.kayit('2')]).toEqual([[null, 3, '2026-10-08'], [null, 3, '2026-10-08']])
  })

  it('Elle girilen başlangıç silinip öncüle dönülünce ve öncül seçilince de süre aynı kalıyor', () => {
    const p = kur({ 1: { planlanan_baslangic: '2026-10-01', sure: 5 }, 2: { oncul: '1', planlanan_baslangic: '2026-11-01', sure: 4, planlanan_bitis: '2026-11-04' }, 3: { sure: 3, planlanan_bitis: '2026-12-01' } })
    p.alan('2', 'planlanan_baslangic', null)
    expect([p.kayit('2'), p.ekran('2')]).toEqual([[null, 4, null], ['2026-10-06', 4, '2026-10-09']])
    p.alan('3', 'oncul', '2')
    expect([p.kayit('3'), p.ekran('3')]).toEqual([[null, 3, null], ['2026-10-10', 3, '2026-10-12']])
  })

  it('Çoğaltılan görev ekrandaki süreyi alıyor; silinen öncülün ardılında tarihler ve süre aynı', () => {
    const p = kur({ 1: { planlanan_baslangic: '2026-10-01', sure: 2, planlanan_bitis: '2026-10-10' }, 2: { oncul: '1', planlanan_bitis: '2026-10-12' } })
    expect(p.kayit(p.yap({ tur: 'gorevCogalt', gorev: '1' }))).toEqual([null, 10, null])
    const once = p.ekran('2')
    p.yap({ tur: 'gorevSil', gorev: '1' })
    expect([once, p.ekran('2')]).toEqual([['2026-10-11', 2, '2026-10-12'], ['2026-10-11', 2, '2026-10-12']])
  })
})
