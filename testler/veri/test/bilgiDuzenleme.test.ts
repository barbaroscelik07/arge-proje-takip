import { describe, expect, it } from 'vitest'
import { bilgiAlaniDegeri, bilgiBolumleriniOku, bilgiDegeriGecerli, bilgiIslemiUygula, bosDurumKutulari, doluMu, EKLENEN_ALAN_TURLERI, farkliAlanlar, kartBolumleri, KORUNAN_BILGILER, VARSAYILAN_BILGI_BOLUMLERI, yeniProjeBilgiVerileri, type BilgiDosyasiVerisi, type BilgiIslemi } from '../../../ortak/veri/src/index'

// F2-34: Bilgiler sekmesindeki bir işlemin veriye uygulanması.
describe('Bilgiler sekmesinde değer değiştirme (F2-34)', () => {
  const dosyalar = (): Record<string, BilgiDosyasiVerisi> => yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI)

  it('Yalnızca o alanın değeri değişiyor; girdi değişmiyor; değişen dosya bildiriliyor', () => {
    const d = dosyalar()
    const once = structuredClone(d)
    const s = bilgiIslemiUygula(d, { tur: 'deger', bolum: 'genel', alan: 'doz', deger: ' 10 mg ' })
    if ('hata' in s) throw new Error(s.hata)
    expect(s.dosya).toBe('genel')
    expect(farkliAlanlar(d.genel, s.veri)).toEqual(['bilgiBolumleri.genel.alanlar.doz.deger'])
    expect(bilgiAlaniDegeri(s.veri, 'genel', 'doz')).toBe('10 mg')
    expect(d).toEqual(once)
    expect(bilgiIslemiUygula(d, { tur: 'deger', bolum: 'formulasyon', alan: 'uretim_yontemi', deger: 'Yaş granülasyon' })).toMatchObject({ dosya: 'formulasyon' })
    expect(bilgiIslemiUygula(d, { tur: 'deger', bolum: 'sorumlular', alan: 'analist', deger: 'Kişi A' })).toMatchObject({ dosya: 'genel' })
  })

  it('Bitti: ürün adı boş bırakılamıyor; öteki alanlar boşaltılabiliyor; listede olmayan durum, öncelik ve biçimsiz tarih kabul edilmiyor', () => {
    const d = dosyalar()
    const dene = (alan: string, deger: string | number | null): unknown => bilgiIslemiUygula(d, { tur: 'deger', bolum: 'genel', alan, deger })
    for (const bos of [null, '', '  ']) expect(dene('urun_adi', bos)).toEqual({ hata: 'GECERSIZ_DEGER' })
    for (const alan of ['doz', 'baslangic_tarihi', 'durum', 'oncelik']) expect(dene(alan, null)).toMatchObject({ dosya: 'genel' })
    for (const [alan, deger] of [['durum', 'Bitti'], ['oncelik', 6], ['oncelik', '1'], ['hedef_bitis_tarihi', '15.03.2027'], ['ana_proje', 'P-0001']] as const) expect(dene(alan, deger)).toEqual({ hata: 'GECERSIZ_DEGER' })
    expect(bilgiDegeriGecerli({ tur: 'aciklama' }, 'metin')).toBe(false)
    expect(dene('olmayan', 'x')).toEqual({ hata: 'ALAN_YOK' })
    expect(bilgiIslemiUygula(d, { tur: 'deger', bolum: 'olmayan', alan: 'doz', deger: 'x' })).toEqual({ hata: 'BOLUM_YOK' })
  })

  it('"Proje türü" alanı olmayan eski projede ilk değerle oluşturuluyor', () => {
    const d = dosyalar()
    delete d.genel.bilgiBolumleri.genel.alanlar.proje_turu
    d.genel.bilgiBolumleri.genel.alanSirasi = d.genel.bilgiBolumleri.genel.alanSirasi.filter((k) => k !== 'proje_turu')
    const s = bilgiIslemiUygula(d, { tur: 'deger', bolum: 'genel', alan: 'proje_turu', deger: 'Lansman' })
    if ('hata' in s) throw new Error(s.hata)
    expect(bilgiAlaniDegeri(s.veri, 'genel', 'proje_turu')).toBe('Lansman')
    expect(s.veri.bilgiBolumleri.genel.alanSirasi).toContain('proje_turu')
  })
})

type Dosyalar = Record<string, BilgiDosyasiVerisi>
const yeniDosyalar = (): Dosyalar => yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI)
// İşlemi uygular; değişen dosyanın yerine yenisini koyar.
function uygula(d: Dosyalar, islem: BilgiIslemi): { d: Dosyalar; dosya: string; eklenen?: string } {
  const once = structuredClone(d)
  const s = bilgiIslemiUygula(d, islem)
  if ('hata' in s) throw new Error(s.hata)
  expect(d).toEqual(once) // girdi değişmez
  return { d: { ...d, [s.dosya]: s.veri }, dosya: s.dosya, eklenen: s.eklenen }
}
const kimlikler = (d: Dosyalar): string[] => bilgiBolumleriniOku(d).map((b) => b.kimlik)

describe('bölüm işlemleri (F2-35)', () => {
  const ILK = VARSAYILAN_BILGI_BOLUMLERI.map((b) => b.kimlik)

  it('Ekleme: bölüm en sona boş gelir, genel dosyasındadır; boş ad kabul edilmiyor', () => {
    const { d, dosya, eklenen } = uygula(yeniDosyalar(), { tur: 'bolumEkle', ad: '  Stabilite ' })
    expect(dosya).toBe('genel')
    expect(kimlikler(d)).toEqual([...ILK, eklenen])
    expect(bilgiBolumleriniOku(d).at(-1)).toMatchObject({ ad: 'Stabilite', sablondan: false, alanlar: [], tablolar: [] })
    expect(bilgiIslemiUygula(d, { tur: 'bolumEkle', ad: ' ' })).toEqual({ hata: 'AD_BOS' })
  })

  it('Adlandırma: yalnızca bölümün adı değişiyor, bölüm kendi dosyasında; korunan bölüm de adlandırılıyor', () => {
    const ilk = yeniDosyalar()
    const a = uygula(ilk, { tur: 'bolumAdi', bolum: 'patent', ad: 'Patentler' })
    expect(a.dosya).toBe('patent')
    expect(farkliAlanlar(ilk.patent, a.d.patent)).toEqual(['bilgiBolumleri.patent.ad'])
    expect(uygula(ilk, { tur: 'bolumAdi', bolum: 'genel', ad: 'Genel' }).dosya).toBe('genel')
    expect(bilgiIslemiUygula(ilk, { tur: 'bolumAdi', bolum: 'patent', ad: '' })).toEqual({ hata: 'AD_BOS' })
  })

  it('Taşıma: yalnızca sıra değişiyor; ilk yukarı, son aşağı taşınamıyor; silinmiş bölümün kimliği listede yerini koruyor', () => {
    let d = yeniDosyalar()
    const t = uygula(d, { tur: 'bolumTasi', bolum: 'patent', yon: 'yukari' })
    expect(farkliAlanlar(d.genel, t.d.genel)).toEqual(['bolumSirasi'])
    expect(kimlikler(t.d)).toEqual(['genel', 'sorumlular', 'patent', 'referans', 'dmf_cep', 'grls', 'formulasyon', 'durum'])
    expect(bilgiIslemiUygula(d, { tur: 'bolumTasi', bolum: 'genel', yon: 'yukari' })).toEqual({ hata: 'TASINAMAZ' })
    // F2-41b: sürüklenen bölümün yeni sırası
    expect(bilgiBolumleriniOku(uygula(d, { tur: 'bolumTasi', bolum: 'durum', yon: 0 }).d).map((b) => b.kimlik)[0]).toBe('durum')
    for (const yon of [-1, 99, 0.5]) expect(bilgiIslemiUygula(d, { tur: 'bolumTasi', bolum: 'durum', yon })).toEqual({ hata: 'TASINAMAZ' })
    expect(bilgiIslemiUygula(d, { tur: 'bolumTasi', bolum: 'durum', yon: 'asagi' })).toEqual({ hata: 'TASINAMAZ' })
    // Silinen bölümün üstünden taşıma: görünen komşuyla yer değiştirir
    d = uygula(d, { tur: 'bolumSil', bolum: 'patent' }).d
    d = uygula(d, { tur: 'bolumTasi', bolum: 'dmf_cep', yon: 'yukari' }).d
    expect(kimlikler(d)).toEqual(['genel', 'sorumlular', 'dmf_cep', 'referans', 'grls', 'formulasyon', 'durum'])
    expect(d.genel.bolumSirasi).toContain('patent')
    expect([...d.genel.bolumSirasi!].sort()).toEqual([...ILK].sort())
  })

  it('Bitti: programın kullandığı alanları ya da tabloları taşıyan bölüm silinemiyor; ötekiler siliniyor', () => {
    const d = yeniDosyalar()
    const korunan = kartBolumleri(d).filter((b) => b.korunan).map((b) => b.kimlik)
    expect(korunan).toEqual(['genel', 'sorumlular', 'referans', 'dmf_cep', 'durum'])
    for (const bolum of korunan) expect(bilgiIslemiUygula(d, { tur: 'bolumSil', bolum })).toEqual({ hata: 'KORUNAN' })
    for (const bolum of ILK.filter((k) => !korunan.includes(k))) expect(kimlikler(uygula(d, { tur: 'bolumSil', bolum }).d)).not.toContain(bolum)
    // Korunan listesindeki her kimlik şablonda var; iki açıklama kutusunun kaydı ilk yazıda oluşur (F4-29)
    for (const [b, liste] of Object.entries(KORUNAN_BILGILER)) {
      const s = VARSAYILAN_BILGI_BOLUMLERI.find((x) => x.kimlik === b)!
      expect([...s.alanlar, ...s.tablolar, ...(b === 'durum' ? bosDurumKutulari(d.genel) : [])].map((x) => x.kimlik)).toEqual(expect.arrayContaining([...liste]))
    }
  })

  it('Dolu alan ve satır sayısı: boş değerler ve hücreleri boş satır sayılmıyor', () => {
    const d = yeniDosyalar()
    const f = d.formulasyon.bilgiBolumleri.formulasyon
    f.alanlar.uretim_yontemi.deger = 'Yaş granülasyon'
    f.alanlar.uretim_formati.deger = ' '
    f.tablolar.birim_formul.satirlar = { a: { madde: 'Laktoz' }, b: { madde: null, miktar: '' }, c: { islev: 'Dolgu' } }
    f.tablolar.birim_formul.satirSirasi = ['a', 'b', 'c']
    expect(kartBolumleri(d).find((b) => b.kimlik === 'formulasyon')).toMatchObject({ doluAlan: 1, doluSatir: 2, korunan: false })
    expect([null, '', ' ', [], false, { sayi: null, birim: 'mg' }, { metin: '', tarih: 'x' }].map(doluMu)).toEqual(Array(7).fill(false))
    expect(['x', 0, 5, ['a'], true, { sayi: 0, birim: 'mg' }, { metin: 'a', tarih: 'x' }].map(doluMu)).toEqual(Array(7).fill(true))
  })
})

describe('alan işlemleri (F2-35a)', () => {
  const alanlar = (d: Dosyalar, bolum: string) => bilgiBolumleriniOku(d).find((b) => b.kimlik === bolum)!.alanlar

  it('F2-35b: seçenek ekleme, çıkarma ve yazılış değiştirme yalnızca listeyi değiştiriyor; alandaki eski değer duruyor ve kullanılabiliyor', () => {
    const DEGERLER = { liste: 'B', coklu_secim: ['A', 'B'], sayi_birim: { sayi: 5, birim: 'B' } } as const
    for (const [alanTuru, deger] of Object.entries(DEGERLER) as [keyof typeof DEGERLER, never][]) {
      const e = uygula(yeniDosyalar(), { tur: 'alanEkle', bolum: 'formulasyon', ad: 'X', alanTuru, secenekler: ['A', 'B'] })
      const yer = { bolum: 'formulasyon', alan: e.eklenen! }
      const listeAdi = alanTuru === 'sayi_birim' ? 'birimler' : 'secenekler'
      let { d } = uygula(e.d, { tur: 'deger', ...yer, deger })
      for (const secenekler of [['A', 'B', 'C'], ['A', 'C'], ['a', 'C']]) {
        const s = bilgiIslemiUygula(d, { tur: 'alanSecenekleri', ...yer, secenekler: [...secenekler, ' ', secenekler[0]] })
        if ('hata' in s) throw new Error(s.hata)
        expect(farkliAlanlar(d.formulasyon, s.veri)).toEqual([`bilgiBolumleri.formulasyon.alanlar.${yer.alan}.${listeAdi}`])
        d = { ...d, formulasyon: s.veri }
        expect(alanlar(d, 'formulasyon').at(-1)).toMatchObject({ [listeAdi]: secenekler, deger })
      }
      // Eski değer, listede olmasa da korunarak değiştirilebilir; başka olmayan seçenek kabul edilmez.
      const yaz = (v: unknown) => bilgiIslemiUygula(d, { tur: 'deger', ...yer, deger: v as never })
      expect(yaz({ liste: 'B', coklu_secim: ['C', 'B'], sayi_birim: { sayi: 6, birim: 'B' } }[alanTuru])).toMatchObject({ dosya: 'formulasyon' })
      expect(yaz({ liste: 'Z', coklu_secim: ['C', 'Z'], sayi_birim: { sayi: 6, birim: 'Z' } }[alanTuru])).toEqual({ hata: 'GECERSIZ_DEGER' })
      expect(bilgiIslemiUygula(d, { tur: 'alanSecenekleri', ...yer, secenekler: [' '] })).toEqual({ hata: 'SECENEK_YOK' })
    }
  })

  it('F2-35b: şablon alanının ve listesiz türün seçenekleri değiştirilemiyor', () => {
    const e = uygula(yeniDosyalar(), { tur: 'alanEkle', bolum: 'formulasyon', ad: 'X', alanTuru: 'metin' })
    const dene = (bolum: string, alan: string) => bilgiIslemiUygula(e.d, { tur: 'alanSecenekleri', bolum, alan, secenekler: ['A'] })
    expect([dene('formulasyon', e.eklenen!), dene('genel', 'durum'), dene('genel', 'proje_turu')]).toEqual([{ hata: 'SECENEKSIZ_ALAN' }, { hata: 'SECENEKSIZ_ALAN' }, { hata: 'SECENEKSIZ_ALAN' }])
    expect(dene('formulasyon', 'yok')).toEqual({ hata: 'ALAN_YOK' })
  })

  it('Bitti: her türden alan ekleniyor: bölümün sonunda, "Bu projeye özel", boş; türüne uyan değer yazılıyor, uymayan yazılmıyor', () => {
    const SECENEKLER = ['A', 'B', 'C']
    const degerler: Record<string, { iyi: unknown[]; kotu: unknown[] }> = {
      metin: { iyi: ['x'], kotu: [5, ' '] },
      uzun_metin: { iyi: ['bir\n  iki'], kotu: [true] },
      sayi: { iyi: [2.5, 0], kotu: ['2', NaN] },
      sayi_birim: { iyi: [{ sayi: 80, birim: 'A' }], kotu: [{ sayi: 80, birim: 'Z' }, { sayi: null, birim: 'A' }, 80] },
      tarih: { iyi: ['2026-12-23'], kotu: ['23.12.2026'] },
      liste: { iyi: ['B'], kotu: ['Z'] },
      coklu_secim: { iyi: [['A', 'C']], kotu: [['A', 'Z'], [], 'A'] },
      onay_kutusu: { iyi: [true, false], kotu: ['evet'] },
      dosya: { iyi: [{ dokuman: 'aaaaaaa1' }, { adres: 'https://ornek.test/a?b=1', ad: '' }, { adres: 'HTTP://ornek.test', ad: 'Ad' }], kotu: ['x', {}, { dokuman: '' }, { dokuman: 1 }, { dokuman: 'a', ad: 'x' }, { adres: 'https://ornek.test' }, ...['ftp://ornek.test', 'ornek.test', 'file:///c:/x', 'javascript:alert(1)', 'https://', 'https://a b.test', ''].map((adres) => ({ adres, ad: '' }))] }
    }
    let d = yeniDosyalar()
    for (const alanTuru of EKLENEN_ALAN_TURLERI) {
      const e = uygula(d, { tur: 'alanEkle', bolum: 'formulasyon', ad: ` ${alanTuru} `, alanTuru, secenekler: SECENEKLER })
      expect(e.dosya).toBe('formulasyon')
      d = e.d
      const son = alanlar(d, 'formulasyon').at(-1)!
      expect(son).toMatchObject({ kimlik: e.eklenen, ad: alanTuru, tur: alanTuru, sablondan: false, deger: null })
      expect([son.secenekler, son.birimler]).toEqual([['liste', 'coklu_secim'].includes(alanTuru) ? SECENEKLER : undefined, alanTuru === 'sayi_birim' ? SECENEKLER : undefined])
      for (const deger of [...degerler[alanTuru].iyi, null]) {
        expect(bilgiAlaniDegeri(uygula(d, { tur: 'deger', bolum: 'formulasyon', alan: e.eklenen!, deger: deger as string }).d.formulasyon, 'formulasyon', e.eklenen!)).toEqual(deger)
      }
      for (const deger of degerler[alanTuru].kotu) expect(bilgiIslemiUygula(d, { tur: 'deger', bolum: 'formulasyon', alan: e.eklenen!, deger: deger as string })).toEqual({ hata: 'GECERSIZ_DEGER' })
    }
    expect(alanlar(d, 'formulasyon').map((a) => a.ad)).toEqual(['Üretim yöntemi', 'Üretim formatı', ...EKLENEN_ALAN_TURLERI])
  })

  it('Bitti: seçeneksiz liste ve birimsiz sayı + birim eklenemiyor; boş ad ve bilinmeyen tür kabul edilmiyor; boş ve yinelenen seçenek atılıyor', () => {
    const d = yeniDosyalar()
    const ekle = (alanTuru: string, ek: object = {}): unknown => bilgiIslemiUygula(d, { tur: 'alanEkle', bolum: 'patent', ad: 'X', alanTuru, ...ek } as BilgiIslemi)
    for (const t of ['liste', 'coklu_secim', 'sayi_birim']) for (const secenekler of [undefined, [], ['', ' ']]) expect(ekle(t, { secenekler })).toEqual({ hata: 'SECENEK_YOK' })
    expect(ekle('metin', { ad: ' ' })).toEqual({ hata: 'AD_BOS' })
    expect(ekle('proje_durumu')).toEqual({ hata: 'GECERSIZ_TUR' })
    const s = uygula(d, { tur: 'alanEkle', bolum: 'patent', ad: 'X', alanTuru: 'liste', secenekler: [' A', '', 'B', 'A'] })
    expect(alanlar(s.d, 'patent')[0].secenekler).toEqual(['A', 'B'])
  })

  it('Bitti: korunan alan silinemiyor ve adlandırılamıyor, taşınabiliyor; öteki şablon alanı siliniyor ve adlandırılıyor', () => {
    const d = yeniDosyalar()
    for (const [bolum, liste] of Object.entries(KORUNAN_BILGILER)) {
      for (const alan of liste.filter((k) => alanlar(d, bolum).some((a) => a.kimlik === k))) {
        expect(bilgiIslemiUygula(d, { tur: 'alanSil', bolum, alan })).toEqual({ hata: 'KORUNAN' })
        expect(bilgiIslemiUygula(d, { tur: 'alanAdi', bolum, alan, ad: 'X' })).toEqual({ hata: 'KORUNAN' })
      }
    }
    expect(kartBolumleri(d).flatMap((b) => b.alanlar).filter((a) => !a.korunan).map((a) => a.kimlik)).toEqual(['uretim_yontemi', 'uretim_formati'])
    const t = uygula(d, { tur: 'alanTasi', bolum: 'genel', alan: 'doz', yon: 'yukari' })
    expect(alanlar(t.d, 'genel').slice(0, 3).map((a) => a.kimlik)).toEqual(['urun_adi', 'doz', 'proje_kodu'])
    expect(farkliAlanlar(d.genel, t.d.genel)).toEqual(['bilgiBolumleri.genel.alanSirasi'])
    expect(bilgiIslemiUygula(d, { tur: 'alanTasi', bolum: 'genel', alan: 'urun_adi', yon: 'yukari' })).toEqual({ hata: 'TASINAMAZ' })
    expect(alanlar(uygula(d, { tur: 'alanAdi', bolum: 'formulasyon', alan: 'uretim_yontemi', ad: 'Yöntem' }).d, 'formulasyon')[0].ad).toBe('Yöntem')
    const s = uygula(d, { tur: 'alanSil', bolum: 'formulasyon', alan: 'uretim_yontemi' })
    expect(alanlar(s.d, 'formulasyon').map((a) => a.kimlik)).toEqual(['uretim_formati'])
    expect(s.d.formulasyon.bilgiBolumleri.formulasyon.alanSirasi).toEqual(['uretim_formati'])
  })

  it('"Proje türü" alanı dosyada olmayan eski projede alanlar taşınınca ekrandaki sıra korunuyor', () => {
    const d = yeniDosyalar()
    const g = d.genel.bilgiBolumleri.genel
    delete g.alanlar.proje_turu
    g.alanSirasi = g.alanSirasi.filter((k) => k !== 'proje_turu')
    const once = alanlar(d, 'genel').map((a) => a.kimlik)
    const s = uygula(d, { tur: 'alanTasi', bolum: 'genel', alan: 'proje_turu', yon: 'yukari' })
    const i = once.indexOf('proje_turu')
    expect(alanlar(s.d, 'genel').map((a) => a.kimlik)).toEqual([...once.slice(0, i - 1), 'proje_turu', once[i - 1], ...once.slice(i + 1)])
  })
})
