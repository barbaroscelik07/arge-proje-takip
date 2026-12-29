import { describe, it, expect } from 'vitest'
import { join } from 'node:path'
import {
  xlsxOku, okuDurum, etkinMaddeOku, lotlariOku, formulasyonOku, miktarOku,
  gorevleriOku, gorevDurumu, sorumlulariAyir, yuzdeleriOku, lotVeGelisOku, lotlariBirlestir, durumNotlari,
  type HamGorev, type HamDurumProje, type HamDeger
} from '../../../ortak/raporlar/src/index.js'
import { durumYaz, geciciKlasor } from './yardimci/uydur.js'
import type { KisiListesi } from '../../../ortak/veri/src/index.js'

const liste: KisiListesi = { kisiler: [{ ad: 'Kişi A', yazilislar: ['Kisi A'], rol: 'Formülasyon sorumlusu' }] }
const bos = (over: Partial<HamGorev> = {}): HamGorev => ({
  no: 1, ad: null, sorumlu: null, planlananBaslangic: null, planlananSure: 5, planlananBitis: null,
  gerceklesenBaslangic: null, gerceklesenBitis: null, gerceklesenSure: null, sapma: null, yuzde: 0, yuzdeBicimli: false, durum: null, aciklama: null, ...over
})

describe('F3-08 durum alanları', () => {
  it('etken, BCS, lot ve formülasyon alanları örnek dosyadan okunur', async () => {
    const k = await geciciKlasor()
    try {
      const yol = join(k.yol, 'durum.xlsx')
      await durumYaz(yol)
      const [p] = okuDurum(await xlsxOku(yol))
      const e = etkinMaddeOku(p!)
      expect(e.api).toBe('Örnek Etken A')
      expect(e.bcs).toBe('Sınıf II')
      expect(e.hedefPsd).toBeNull() // "[PSD hedef değeri]" yer tutucu
      const l = lotlariOku(p!)
      expect(l.lotlar[0]).toMatchObject({ uretici: 'Üretici A', lot: 'LOT-UYDURMA-1', miktar: { deger: 2, birim: 'kg' }, skt: '2028-01', d10: 5, d50: 20, d90: 60 })
      expect(formulasyonOku(p!).uretimYontemi).toBe('Yöntem metni')
      expect(formulasyonOku(p!).uretimFormati).toBeNull()
    } finally {
      await k.temizle()
    }
  })

  it('miktar: sayı+birim ayrılır; birimsiz metin null', () => {
    expect(miktarOku('2 kg')).toEqual({ deger: 2, birim: 'kg' })
    expect(miktarOku('500 mL')).toEqual({ deger: 500, birim: 'mL' })
    expect(miktarOku('12')).toEqual({ deger: 12, birim: null })
    expect(miktarOku('birkaç')).toBeNull()
  })
})

describe('F3-08 PSD, notlar, proje durumu', () => {
  const proje = (ustAlanlar: HamDurumProje['ustAlanlar'], projeDurumu: HamDurumProje['projeDurumu'] = null): HamDurumProje =>
    ({ sayfaAdi: 'Ürün A', ustAlanlar, lotlar: [], projeDurumu })

  it('PSD hedefi üç değer olarak okunur; Etken Sipariş Durumu kendi kutusuna, Proje Durumu Formülasyon kutusuna gider', () => {
    const p = proje([['PSD Hedefi', 'D10 10 / D50 50 / D90 90'], ['Etken Sipariş Durumu', 'Sipariş edildi']], 'Formülasyon metni')
    expect(etkinMaddeOku(p).hedefPsd).toEqual({ d10: '10', d50: '50', d90: '90' })
    expect(durumNotlari(p)).toEqual([{ baslik: 'Etken Sipariş Durumu', metin: 'Sipariş edildi', kaynak: 'Ürün A', yer: { tur: 'kutu', kutu: 'etkinMaddeSiparisi', yazi: 'Sipariş edildi' } }])
    expect(formulasyonOku(p).projeDurumu).toBe('Formülasyon metni')
  })
})

describe('F3-08 lot ve geliş tarihi', () => {
  it('lot hücresindeki tarih Geliş tarihi olur, kalanı Lot', () => {
    expect(lotVeGelisOku('LOT-9 / 12.03.2026')).toEqual({ lot: 'LOT-9', gelisTarihi: '2026-03-12', ayrilamadi: false })
    expect(lotVeGelisOku('LOT-9')).toEqual({ lot: 'LOT-9', gelisTarihi: null, ayrilamadi: false })
  })

  it('tarih ayrılamazsa metnin tamamı lot olur ve uyarılır', () => {
    expect(lotVeGelisOku('LOT-9 / 31.02.2026')).toEqual({ lot: 'LOT-9 / 31.02.2026', gelisTarihi: null, ayrilamadi: true })
  })

  it('aynı üretici ve lot iki kaynakta varsa tek satır olur, boşlar dolar', () => {
    const a = [{ uretici: 'Üretici A', lot: 'L1', miktar: null, gelisTarihi: null, skt: null, d10: null, d50: null, d90: null, kaliteDegerlendirmesi: null }]
    const b = [{ uretici: 'Üretici A', lot: 'L1', miktar: null, gelisTarihi: '2026-03-12', skt: '2028-01', d10: null, d50: null, d90: null, kaliteDegerlendirmesi: null }]
    const s = lotlariBirlestir(a, b)
    expect(s).toHaveLength(1)
    expect(s[0]).toMatchObject({ gelisTarihi: '2026-03-12', skt: '2028-01' })
  })
})

describe('F3-08 ek kurallar', () => {
  it('hedef PSD programdaki gibi serbest metindir; ayrışmayan ya da fazladan yazı taşıyan metin notlara da gider', () => {
    const p = (psd: string): HamDurumProje => ({ sayfaAdi: 'S', ustAlanlar: [['PSD Hedefi', psd]], lotlar: [], projeDurumu: null })
    expect(etkinMaddeOku(p('D10 ≤ 5 µm, D50: 20, D90 <60')).hedefPsd).toEqual({ d10: '≤ 5', d50: '20', d90: '<60' })
    expect(durumNotlari(p('D10 ≤ 5 µm, D50: 20, D90 <60'))).toEqual([])
    expect(etkinMaddeOku(p('5 / 20 / 60')).hedefPsd).toEqual({ d10: '5', d50: '20', d90: '60' })
    expect(durumNotlari(p('5 / 20 / 60 (lazer)')).map((n) => n.metin)).toEqual(['5 / 20 / 60 (lazer)'])
    expect(etkinMaddeOku(p('mikronize')).hedefPsd).toBeNull()
    expect(durumNotlari(p('mikronize')).map((n) => n.metin)).toEqual(['mikronize'])
  })

  it('yalnızca sıra numarası olan lot satırı atlanır; yazıyla yazılmış geliş uyarılır', () => {
    expect(lotlariOku({ sayfaAdi: 'S', ustAlanlar: [], lotlar: [[1], [2, null, 'Üretici A', 'L-2 Mart 2026']], projeDurumu: null })).toMatchObject({
      lotlar: [{ lot: 'L-2 Mart 2026', gelisTarihi: null }], uyarilar: [{ kod: 'lot-tarih-ayrilamadi' }]
    })
  })

  it('üretici adı farklı yazılsa da aynı lot tek satır olur; iki dosyada farklı değer bildirilir', () => {
    const lot = { miktar: null, gelisTarihi: null, d10: null, d50: null, d90: null, kaliteDegerlendirmesi: null }
    const farklar: string[] = []
    const s = lotlariBirlestir([{ ...lot, uretici: 'Üretici A', lot: 'L1', skt: '2028-01' }], [{ ...lot, uretici: 'ÜRETİCİ A', lot: 'l1', skt: '2028-03' }], (l, alan, oteki) => farklar.push(`${l.lot} ${alan} ${oteki}`))
    expect(s).toHaveLength(1)
    expect(s[0]!.skt).toBe('2028-01')
    expect(farklar).toEqual(['L1 skt 2028-03'])
  })
})

describe('F3-09 görevler', () => {
  it('durum kuralları: %100 Tamamlandı, kısmi Devam ediyor, sıfırda başlangıç varsa Devam ediyor, aksi Başlamadı', () => {
    expect(gorevDurumu(100, null, '2026-02-01')).toBe('Tamamlandı')
    expect(gorevDurumu(40, null, null)).toBe('Devam ediyor')
    expect(gorevDurumu(0, '2026-01-01', null)).toBe('Devam ediyor')
    expect(gorevDurumu(0, null, null)).toBe('Başlamadı')
  })

  it('yüzde kuralı (MIM-103): biçimli kesir, sayı 50, biçimsiz 0–1, metin, aralık dışı', () => {
    const g = (deger: HamDeger, bicimli = false, etiket = 'g') => ({ deger, bicimli, etiket })
    // Biçimli kesir
    expect(yuzdeleriOku([g(0.5, true)]).degerler).toEqual([50])
    // Biçimsiz sayı 50 (sütunda 1'den büyük değer var): doğrudan yüzde
    expect(yuzdeleriOku([g(50), g(0.5)]).degerler).toEqual([50, 0.5])
    // Biçimsiz 0–1 (sütunun hepsi 0–1): kesir
    expect(yuzdeleriOku([g(0.5), g(1)]).degerler).toEqual([50, 100])
    // Metin: "50%" ve "%50"
    expect(yuzdeleriOku([g('50%'), g('%50')]).degerler).toEqual([50, 50])
    // Aralık dışı ve okunamayan: önizlemede soru, değer boş
    const aralik = yuzdeleriOku([g(5, true, 'a'), g('abc', false, 'b')])
    expect(aralik.degerler).toEqual([null, null])
    expect(aralik.okunamayan).toEqual(['a', 'b'])
  })

  it('bitiş dolu ama tamamlanmamış görevde bitiş ve yüzde açıklamaya yazılır, bitiş alanı boş kalır; "Tamamlandı" seçeneği bitişi geri koyar', () => {
    const s = gorevleriOku([bos({ ad: 'Görev 1', yuzde: 0.9, yuzdeBicimli: true, gerceklesenBitis: new Date(2026, 3, 27), aciklama: 'Not' })], [{ no: 1, ad: 'Görev 1', grup: 1 }], liste, 'k')
    expect(s.gorevler[0]).toMatchObject({ durum: 'Devam ediyor', gerceklesenBitis: null, aciklama: 'Not · Bitiş tarihi: 27.04.2026 · Yüzde: %90' })
    expect(s.sorular[0]!.secenekler[1]!.degisiklikler).toContainEqual({ yol: ['gorevler', 0, 'gerceklesenBitis'], deger: '2026-04-27' })
  })

  it('önce ada, sonra numaraya göre eşlenir: numarası kaymış görev doğru yerine gider', () => {
    const sablon = [{ no: 1, ad: 'Görev 1', grup: 1 }, { no: 2, ad: 'Görev 2', grup: 2 }, { no: 3, ad: 'Görev 3', grup: 3 }]
    const s = gorevleriOku([bos({ no: 1, ad: 'Yeni iş' }), bos({ no: 2, ad: 'GÖREV 1' }), bos({ no: 3, ad: 'Görev 2' })], sablon, liste, 'k')
    expect(s.gorevler.map((g) => [g.no, g.ad, g.grup])).toEqual([[null, 'Yeni iş', null], [1, 'Görev 1', 1], [2, 'Görev 2', 2]])
    expect(s.uyarilar.map((u) => u.kod)).toEqual(['gorev-eksik'])
    const farkli = gorevleriOku([bos({ no: 3, ad: 'Başka yazılmış ad' })], sablon.slice(2), liste, 'k')
    expect(farkli.gorevler[0]).toMatchObject({ no: 3, ad: 'Görev 3' })
    expect(farkli.uyarilar.map((u) => u.kod)).toEqual(['gorev-adi-farkli'])
    expect(farkli.notlar.map((n) => n.metin)).toEqual(['Başka yazılmış ad'])
  })

  it('şablonda olmayan satır üstündeki görevin grubunu alır', () => {
    const sablon = [{ no: 1, ad: 'Görev 1', grup: 2 }]
    const s = gorevleriOku([bos({ no: 1, ad: 'Görev 1', yuzde: 0 }), bos({ no: null, ad: 'Yeni iş', yuzde: 0 })], sablon, liste, 'k')
    expect(s.gorevler.map((g) => g.grup)).toEqual([2, 2])
  })

  it('planlanan süre boşsa proje başına tek uyarı', () => {
    const s = gorevleriOku([bos({ no: 1, ad: 'G1', planlananSure: null }), bos({ no: 2, ad: 'G2', planlananSure: null })], [{ no: 1, ad: 'G1', grup: 1 }, { no: 2, ad: 'G2', grup: 1 }], liste, 'k')
    expect(s.uyarilar.map((u) => u.metin)).toEqual(['2 görevin planlanan süresi dosyada yok; boş gelir.'])
  })

  it('sorumlu ad listesinde varsa rolü alır; yoksa Analist', () => {
    expect(sorumlulariAyir('Kişi A, Bilinmeyen', liste)).toEqual([
      { ad: 'Kişi A', rol: 'Formülasyon sorumlusu' },
      { ad: 'Bilinmeyen', rol: 'Analist' }
    ])
  })

  it('bitiş dolu ama %100 değilse Devam ediyor + soru; %100 ve bitiş yoksa açıklamaya bir şey yazılmaz; eksik görev uyarılır', () => {
    const sablon = [{ no: 1, ad: 'Görev 1', grup: 1 }, { no: 2, ad: 'Görev 2', grup: 1 }]
    const s = gorevleriOku([
      bos({ no: 1, ad: 'Görev 1', gerceklesenBitis: new Date(2026, 1, 1) as unknown as HamGorev['gerceklesenBitis'], yuzde: 0.5 as unknown as HamGorev['yuzde'] }),
      bos({ no: 2, ad: 'Görev 2', yuzde: 1 as unknown as HamGorev['yuzde'] })
    ], sablon, liste, 'Süreç Takibi')
    expect(s.gorevler[0]!.durum).toBe('Devam ediyor')
    expect(s.sorular).toHaveLength(1)
    expect(s.gorevler[1]!.durum).toBe('Tamamlandı')
    expect(s.gorevler[1]!.aciklama).toBeNull() // "Tarih girilmedi" yazılmaz; program kendisi gösterir (MIM-105)
    expect(s.uyarilar).toEqual([])
  })
})
