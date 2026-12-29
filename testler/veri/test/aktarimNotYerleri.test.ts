import { describe, expect, it } from 'vitest'
import type { AktarimNotu, AktarimProjesi } from '../../../ortak/raporlar/src/aktarim/model'
import { onizlemeHazirla } from '../../../ortak/raporlar/src/aktarim/onizleme'
import {
  AKTARIM_NOTLARI_ALANI,
  aktarilanProjeVerileri,
  aktarimHedefi,
  aktarimiUygula,
  durumAciklamasiniDegistir,
  durumAciklamasiOku,
  kartGorunumu,
  kartIslemiUygula,
  projeGorevleri,
  VARSAYILAN_SABLON_V1,
  yeniProjeBilgiVerileri,
  type KartIslemi
} from '../../../ortak/veri/src/index'
import { aktarim, kart } from './yardimci/aktarim'

// F4-43: Yeri olan notların yerine yazılması (TASARIM.md "'Excel'den aktarılan notlar'ın yerlerine taşınması" 1, 6–9; YOL_HARITASI.md
// F4-P13 tablosu). Önizleme Raporlama ajanının işlevidir (onizlemeHazirla); burada onunla birlikte denenir. Veriler uydurmadır.
const ESKI = new Date('2026-12-20T09:00:00.000Z')
const SIMDI = new Date('2026-12-29T09:00:00.000Z')
type Veriler = Record<string, any>
const bosProje = (): Veriler => ({ ...yeniProjeBilgiVerileri(VARSAYILAN_SABLON_V1.bilgiler), gorevler: projeGorevleri(VARSAYILAN_SABLON_V1), etkin_madde: {}, tedarik: {} })

const kutuya = (yazi: string, kutu: 'patent' | 'etkinMaddeSiparisi' = 'patent'): AktarimNotu => ({ baslik: `Kutu · ${kutu}`, metin: yazi, kaynak: 'Uydurma', yer: { tur: 'kutu', kutu, yazi } })
const maddeye = (yazi: string, alan: 'aciklama' | 'farmakope_analitik_metot' = 'aciklama'): AktarimNotu => ({ baslik: 'Etkin madde notu', metin: yazi, kaynak: 'Uydurma', yer: { tur: 'etkinMadde', alan, etkinMadde: null, yazi } })
const ureticiye = (yazi: string, uretici = 'Üretici A'): AktarimNotu => ({ baslik: `DMF · ${uretici} · Not`, metin: yazi, kaynak: 'Uydurma', yer: { tur: 'degerlendirme', uretici, yazi } })
const yersiz = (metin: string): AktarimNotu => ({ baslik: 'Yeri olmayan', metin, kaynak: 'Uydurma' })
const dosya = (notlar: AktarimNotu[], duzenle: (p: AktarimProjesi) => void = () => undefined): AktarimProjesi =>
  aktarim((p) => {
    p.etkinMadde.api = 'Etken X'
    p.menseiKartlari = [kart({ uretici: 'Üretici A' })]
    p.notlar = notlar
    duzenle(p)
  })

function ekle(veriler: Veriler, dosyadaki: AktarimProjesi) {
  const once = structuredClone(veriler)
  const hedef = aktarimHedefi(veriler, dosyadaki)
  const onizleme = onizlemeHazirla(dosyadaki, {}, hedef.mevcut)
  const degisen = aktarimiUygula(hedef, onizleme.proje, SIMDI)
  expect(veriler).toEqual(once) // girdi değişmez
  return { degisen, onizleme, veriler: { ...veriler, ...degisen } as Veriler }
}
function islemler(veriler: Veriler, ...liste: KartIslemi[]): Veriler {
  return liste.reduce((v, i) => {
    const s = kartIslemiUygula(v, i, ESKI)
    if ('hata' in s) throw new Error(s.hata)
    return { ...v, ...s.degisen }
  }, veriler)
}
const notlar = (v: Veriler): string | undefined => (Object.values(v.genel.bilgiBolumleri.genel.alanlar) as { ad: string; deger: string }[]).find((a) => a.ad === AKTARIM_NOTLARI_ALANI)?.deger
const kutu = (v: Veriler, k: 'patent' | 'etkinMaddeSiparisi' = 'patent') => durumAciklamasiOku(v.genel, k)
const kutuyaYaz = (v: Veriler, ...yazilar: string[]): Veriler => yazilar.reduce((x, yazi) => ({ ...x, genel: durumAciklamasiniDegistir(x.genel, 'patent', yazi, ESKI) }), v)
const gorunum = (v: Veriler) => kartGorunumu(v, null, '2026-12-29')
const maddeler = (v: Veriler): Veriler[] => gorunum(v).etkinMadde.etkinMaddeler.map((e) => v.etkin_madde.etkinMaddeler[e.kimlik])
const degerlendirmeler = (v: Veriler) => gorunum(v).etkinMadde.ureticiler.map((u) => [u.ad, u.degerlendirme])
const degerlendir = (v: Veriler, deger: string): Veriler => {
  const y = structuredClone(v)
  const t = y.dmf_cep.bilgiBolumleri.dmf_cep.tablolar.ureticiler
  t.satirlar[t.satirSirasi[0]].degerlendirme = deger
  return y
}

const HEPSI = [kutuya('Uydurma patent bitti'), kutuya('Uydurma sipariş bekleniyor', 'etkinMaddeSiparisi'), maddeye('Hedef PSD: uydurma kaynak'), maddeye('EP monografı var.', 'farmakope_analitik_metot'), ureticiye('Teklif Num Geldi'), yersiz('Serbest yazı')]

describe('yeri olan notların yazılması (F4-43)', () => {
  it.each([
    ['yeni proje', () => ({ ...bosProje(), ...aktarilanProjeVerileri(onizlemeHazirla(dosya(HEPSI)).proje, VARSAYILAN_SABLON_V1, SIMDI) }) as Veriler],
    ['var olan boş proje', () => ekle(bosProje(), dosya(HEPSI)).veriler]
  ])('Hedef boş (%s): yerine yazılıyor, notlara yazılmıyor; kutuda "Excel\'den: " ile ve aktarım gününün tarihiyle', (_, kur) => {
    const v = kur()
    expect(kutu(v)).toEqual({ guncel: { metin: "Excel'den: Uydurma patent bitti", tarih: SIMDI.toISOString() }, gecmis: [] })
    expect(kutu(v, 'etkinMaddeSiparisi').guncel?.metin).toBe("Excel'den: Uydurma sipariş bekleniyor")
    expect(maddeler(v)).toMatchObject([{ aciklama: 'Hedef PSD: uydurma kaynak', farmakope_analitik_metot: 'EP monografı var.' }])
    expect(degerlendirmeler(v)).toEqual([['Üretici A', 'Teklif Num Geldi']])
    expect(notlar(v)).toBe('Yeri olmayan: Serbest yazı')
  })

  it('Yeri olmayan not yoksa notlar alanı hiç eklenmiyor', () => {
    expect(notlar(ekle(bosProje(), dosya(HEPSI.slice(0, -1))).veriler)).toBeUndefined()
  })

  it('Aynı yere giden birden çok not tek yazı: kutuda ve uzun metinde alt alta, Değerlendirme\'de " · " ile; "Excel\'den: " bir kez', () => {
    const v = ekle(bosProje(), dosya([kutuya('Birinci'), maddeye('Madde 1'), ureticiye('Not 1'), kutuya('İkinci\r\nikinci satırı'), maddeye('Madde 2'), ureticiye('Not 2'), kutuya('Birinci'), ureticiye('Not 1')])).veriler
    expect(kutu(v).guncel?.metin).toBe("Excel'den: Birinci\nİkinci\nikinci satırı")
    expect(kutu(v).gecmis).toEqual([])
    expect(maddeler(v)[0].aciklama).toBe('Madde 1\nMadde 2')
    expect(degerlendirmeler(v)).toEqual([['Üretici A', 'Not 1 · Not 2']])
    expect(notlar(v)).toBeUndefined()
    // Önizleme yinelenen notu ayıklamasa da (ör. yeni proje) iki kez yazılmıyor.
    const h = aktarimHedefi(bosProje(), dosya([]))
    const d = { ...h.veriler, ...aktarimiUygula(h, dosya([kutuya('Aynı'), maddeye('Madde'), kutuya('Aynı'), maddeye('Madde'), ureticiye('Not'), ureticiye('Not')]), SIMDI) } as Veriler
    expect([kutu(d).guncel?.metin, maddeler(d)[0].aciklama, degerlendirmeler(d)]).toEqual(["Excel'den: Aynı", 'Madde', [['Üretici A', 'Not']]])
  })

  it('Hedef dolu: var olan yazı duruyor, gelen altına ekleniyor; kutunun eski hali önceki açıklamalarda', () => {
    let once = kutuyaYaz(ekle(bosProje(), dosya([])).veriler, 'Kullanıcının yazısı')
    const em = gorunum(once).etkinMadde.etkinMaddeler[0].kimlik
    once = degerlendir(once, 'Uygun')
    once.etkin_madde.etkinMaddeler[em].aciklama = 'Kullanıcının açıklaması\n'
    const v = ekle(once, dosya([kutuya('Yeni patent'), maddeye('Yeni madde notu'), ureticiye('Yeni üretici notu')])).veriler
    expect(kutu(v)).toEqual({ guncel: { metin: "Kullanıcının yazısı\nExcel'den: Yeni patent", tarih: SIMDI.toISOString() }, gecmis: [{ metin: 'Kullanıcının yazısı', tarih: ESKI.toISOString() }] })
    expect(maddeler(v)[0].aciklama).toBe('Kullanıcının açıklaması\nYeni madde notu')
    expect(degerlendirmeler(v)).toEqual([['Üretici A', 'Uygun · Yeni üretici notu']])
    expect(notlar(v)).toBeUndefined()
  })

  it('Aynı dosyalar ikinci kez aktarıldı: hiçbir şey değişmiyor', () => {
    const { veriler } = ekle(bosProje(), dosya([...HEPSI, kutuya('İki\nsatır'), ureticiye('A · B')]))
    expect(ekle(veriler, dosya([...HEPSI, kutuya('İki\nsatır'), ureticiye('A · B')])).degisen).toEqual({})
    // Dosyaya yeni bir not eklenmişse yalnızca o ekleniyor.
    const ikinci = ekle(veriler, dosya([...HEPSI, kutuya('Sonradan yazılan')])).veriler
    expect(kutu(ikinci).guncel?.metin).toBe("Excel'den: Uydurma patent bitti\nİki\nsatır\nExcel'den: Sonradan yazılan")
  })

  it('Aynı yazı hedefte kullanıcının kendi yazısının içinde: yeniden yazılmıyor, notlara da gitmiyor; benzer yazı aynı sayılmıyor', () => {
    let once = kutuyaYaz(ekle(bosProje(), dosya([])).veriler, 'İlk satır\nPatent bitti\nSon satır')
    once = degerlendir(once, 'Uygun · Teklif Num Geldi · Not')
    expect(ekle(once, dosya([kutuya('Patent bitti'), ureticiye('Teklif Num Geldi')])).degisen).toEqual({})
    const v = ekle(once, dosya([kutuya('Patent'), ureticiye('Teklif Num')])).veriler
    expect(kutu(v).guncel?.metin).toBe("İlk satır\nPatent bitti\nSon satır\nExcel'den: Patent")
    expect(degerlendirmeler(v)[0][1]).toBe('Uygun · Teklif Num Geldi · Not · Teklif Num')
  })

  it('Aynı yazı kutunun önceki açıklamalarında: kullanıcının değiştirdiği ya da sildiği yazı geri gelmiyor', () => {
    const ilk = ekle(bosProje(), dosya([kutuya('Uydurma patent bitti')])).veriler
    for (const yeni of ['Kullanıcı değiştirdi', '']) {
      const once = kutuyaYaz(ilk, yeni)
      expect(ekle(once, dosya([kutuya('Uydurma patent bitti')])).degisen).toEqual({})
      expect(kutu(ekle(once, dosya([kutuya('Uydurma patent bitti'), kutuya('Yeni bilgi')])).veriler).guncel?.metin).toBe(`${yeni === '' ? '' : `${yeni}\n`}Excel'den: Yeni bilgi`)
    }
  })

  it('Programda zaten olduğu için alınmayan not hiçbir yere yazılmıyor; önizlemede ayrı bölümde', () => {
    const { veriler, onizleme } = ekle(bosProje(), dosya([{ baslik: 'GENEL NOTLAR / AÇIKLAMALAR', metin: 'BCS Class 2', kaynak: 'Uydurma' }], (p) => (p.etkinMadde.bcs = 'Sınıf II')))
    expect(onizleme.bolumler.at(-1)!.ad).toBe('Programda zaten olduğu için alınmayacak (1)')
    expect(JSON.stringify(veriler)).not.toContain('Class 2')
  })

  it('Yeri bulunamıyor: DMF / CEP bölümü, durum bölümü ya da kart silinmiş; not, notlara yazılıyor ve yinelenmiyor', () => {
    const once = bosProje()
    once.dmf_cep.bilgiBolumleri = {}
    const v = ekle(once, dosya([ureticiye('Teklif Num Geldi'), kutuya('Patent notu')])).veriler
    expect([notlar(v), kutu(v).guncel?.metin]).toEqual(['DMF · Üretici A · Not: Teklif Num Geldi', "Excel'den: Patent notu"])
    expect(ekle(v, dosya([ureticiye('Teklif Num Geldi'), kutuya('Patent notu')])).degisen).toEqual({})

    const durumsuz = bosProje()
    delete durumsuz.genel.bilgiBolumleri.durum
    expect(notlar(ekle(durumsuz, dosya([kutuya('Patent notu')])).veriler)).toBe('Kutu · patent: Patent notu')

    // Önizlemeden sonra silinen kart: önizleme, notu o kartın kimliğiyle verir.
    const hedef = aktarimHedefi(bosProje(), dosya([]))
    const p = dosya([{ ...maddeye('Karta giden not'), yer: { tur: 'etkinMadde', alan: 'aciklama', etkinMadde: 'silinmis1', yazi: 'Karta giden not' } }])
    expect(notlar({ ...hedef.veriler, ...aktarimiUygula(hedef, p, SIMDI) })).toBe('Etkin madde notu: Karta giden not')
  })

  it('Birden çok etkin madde: not, adı geçen karta yazılıyor; ad geçmiyorsa ya da ikisi geçiyorsa notlarda', () => {
    const once = islemler(bosProje(), { tur: 'etkinMaddeEkle', ad: 'Etken Y' }, { tur: 'etkinMaddeEkle', ad: 'Etken X' })
    const { veriler, onizleme } = ekle(once, dosya([maddeye('Etken Y için MSDS'), maddeye('Etken X notu'), maddeye('Adsız not'), maddeye('Etken X ve Etken Y')]))
    expect(gorunum(veriler).etkinMadde.etkinMaddeler.map((e) => [e.ad, veriler.etkin_madde.etkinMaddeler[e.kimlik].aciklama])).toEqual([['Etken Y', 'Etken Y için MSDS'], ['Etken X', 'Etken X notu']])
    expect(notlar(veriler)).toBe('Etkin madde notu: Adsız not\nEtkin madde notu: Etken X ve Etken Y')
    expect(onizleme.bolumler.find((b) => b.ad === 'Etkin madde')!.alanlar).toEqual(expect.arrayContaining([{ ad: 'Açıklama (Etken X)', deger: 'Etken X notu' }, { ad: 'Açıklama (Etken Y)', deger: 'Etken Y için MSDS' }]))
    // Dosyadaki etkin madde programda yok: yeni kart açılıyor, not ona yazılıyor.
    const z = ekle(once, dosya([maddeye('Etken Z notu')], (p) => (p.etkinMadde.api = 'Etken Z'))).veriler
    expect(maddeler(z).map((e) => e.aciklama ?? null)).toEqual([null, null, 'Etken Z notu'])
  })

  it('Tek kartlı projede kartın adı dosyadakinden farklı: not o karta yazılıyor, yeni kart açılmıyor', () => {
    const once = islemler(bosProje(), { tur: 'etkinMaddeEkle', ad: 'Başka ad' })
    const v = ekle(once, dosya([maddeye('Bir not')])).veriler
    expect(maddeler(v).map((e) => e.aciklama)).toEqual(['Bir not'])
  })

  it('Kartı olmayan DMF / CEP kaydı ve bağı olmayan kart: not o üreticinin satırına yazılıyor, ikinci satır açılmıyor', () => {
    const satirli = bosProje()
    Object.assign(satirli.dmf_cep.bilgiBolumleri.dmf_cep.tablolar.ureticiler, { satirlar: { bbbbbbb1: { uretici: 'ÜRETİCİ A', degerlendirme: 'Uygun' } }, satirSirasi: ['bbbbbbb1'] })
    expect(degerlendirmeler(ekle(satirli, dosya([ureticiye('Not')])).veriler)).toEqual([['ÜRETİCİ A', 'Uygun · Not']])
    expect(notlar(ekle(satirli, dosya([ureticiye('Uygun')])).veriler)).toBeUndefined()

    let bagsiz = islemler(satirli, { tur: 'etkinMaddeEkle', ad: 'Etken X' })
    bagsiz = islemler(bagsiz, { tur: 'menseiEkle', etkinMadde: gorunum(bagsiz).etkinMadde.etkinMaddeler[0].kimlik, uretici: { ad: 'Üretici A' }, ulke: 'Ülke 9' })
    expect(degerlendirmeler(ekle(bagsiz, dosya([ureticiye('Not')])).veriler)).toEqual([['ÜRETİCİ A', 'Uygun · Not']])

    const satirsiz = structuredClone(bagsiz)
    Object.assign(satirsiz.dmf_cep.bilgiBolumleri.dmf_cep.tablolar.ureticiler, { satirlar: {}, satirSirasi: [] })
    const v = ekle(satirsiz, dosya([ureticiye('Not')])).veriler
    expect([degerlendirmeler(v), notlar(v)]).toEqual([[['Üretici A', 'Not']], undefined])
  })
})
