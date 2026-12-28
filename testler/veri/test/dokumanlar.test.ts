import { describe, expect, it } from 'vitest'
import { agAdresiMi, birlestirmeyiHazirla, bosDokumanlar, calistirilabilirMi, CALISTIRILABILIR_UZANTILAR, dokumanlarSekmesi, kartIslemiUygula, numaraliAd, projeGorevleri, VARSAYILAN_SABLON_V1, VERI_SEMA_SURUMU, type BolumOkumaSonucu, type DokumanlarVerisi, type Kayit, type KartIslemi } from '../../../ortak/veri/src/index'

// F2-42: Doküman listesi ve ad kuralları (dosya işlemi yok). Adlar uydurmadır.
const gorevler = projeGorevleri(VARSAYILAN_SABLON_V1)
const uygula = (veri: unknown, islem: KartIslemi, gun = 23, g: unknown = gorevler) => kartIslemiUygula({ dokumanlar: veri, gorevler: g }, islem, new Date(`2026-12-${gun}T09:00:00.000Z`))
function yap(veri: unknown, islem: KartIslemi, gun?: number): { veri: DokumanlarVerisi; eklenen: string } {
  const once = structuredClone(veri)
  const s = uygula(veri, islem, gun)
  if ('hata' in s) throw new Error(s.hata)
  expect(veri).toEqual(once)
  return { veri: s.degisen.dokumanlar as DokumanlarVerisi, eklenen: s.eklenen ?? '' }
}
const kopya = (ad: string, gorev: string | null = null): KartIslemi => ({ tur: 'dokumanEkle', dokuman: { ad, saklama: 'kopya', yol: ad, gorev, aciklama: null } })
const bag = (ad: string, yol: string): KartIslemi => ({ tur: 'dokumanEkle', dokuman: { ad, saklama: 'bağlantı', yol, gorev: null, aciklama: 'Not  ' } })

describe('doküman listesi (F2-42)', () => {
  it('eklenen doküman listede, en yeni üstte; görev ve açıklama değişiyor; bağlantı yalnızca bağlantıda değişiyor', () => {
    const a = yap(bosDokumanlar(), kopya('Rapor.docx', '17'), 20)
    const b = yap(a.veri, bag('Plan.xlsx', '\\\\sunucu\\arge\\Plan.xlsx'), 21)
    expect(dokumanlarSekmesi({ dokumanlar: b.veri, gorevler }).map((d) => [d.ad, d.saklama, d.gorev, d.aciklama, d.eklenmeTarihi.slice(0, 10)])).toEqual([
      ['Plan.xlsx', 'bağlantı', null, 'Not', '2026-12-21'],
      ['Rapor.docx', 'kopya', '17', null, '2026-12-20']
    ])
    const c = yap(b.veri, { tur: 'dokumanAlani', dokuman: b.eklenen, alan: 'gorev', deger: '5' })
    const d = yap(c.veri, { tur: 'dokumanBaglantisi', dokuman: b.eklenen, ad: 'Plan v2.xlsx', yol: '\\\\sunucu\\arge\\Plan v2.xlsx' })
    expect(d.veri.dokumanlar[b.eklenen]).toMatchObject({ ad: 'Plan v2.xlsx', gorev: '5', eklenme_tarihi: '2026-12-21T09:00:00.000Z' })
    expect(uygula(d.veri, { tur: 'dokumanBaglantisi', dokuman: a.eklenen, ad: 'x.docx', yol: '\\\\s\\p\\x.docx' })).toEqual({ hata: 'GECERSIZ_DOSYA' })
    expect(uygula(d.veri, { tur: 'dokumanAlani', dokuman: a.eklenen, alan: 'gorev', deger: '99' })).toEqual({ hata: 'GOREV_YOK' })
    expect(uygula(d.veri, { tur: 'dokumanAlani', dokuman: a.eklenen, alan: 'yol' as 'gorev', deger: 'x' })).toEqual({ hata: 'GECERSIZ_DEGER' })
    expect(Object.keys(yap(d.veri, { tur: 'dokumanKaldir', dokuman: a.eklenen }).veri.dokumanlar)).toEqual([b.eklenen])
  })

  it('Bitti: dokümanın görevi silinince "Proje geneli" görünüyor; görev geri gelince bağı da geri geliyor', () => {
    const { veri } = yap(bosDokumanlar(), kopya('Rapor.docx', '17'))
    const s = kartIslemiUygula({ gorevler }, { tur: 'gorevSil', gorev: '17' }, new Date())
    if ('hata' in s) throw new Error(s.hata)
    expect(dokumanlarSekmesi({ dokumanlar: veri, gorevler: s.degisen.gorevler })[0].gorev).toBeNull()
    expect(dokumanlarSekmesi({ dokumanlar: veri, gorevler })[0].gorev).toBe('17')
  })

  it('Bitti: çalıştırılabilir dosyalar kopya da bağlantı da olamıyor; klasör dışına çıkan ad ve bilgisayardaki yol kabul edilmiyor', () => {
    expect(CALISTIRILABILIR_UZANTILAR).toHaveLength(17)
    for (const u of CALISTIRILABILIR_UZANTILAR) {
      expect(uygula(bosDokumanlar(), kopya(`x${u.toUpperCase()}`))).toEqual({ hata: 'GECERSIZ_DOSYA' })
      expect(uygula(bosDokumanlar(), bag('x.docx', `\\\\s\\p\\x${u}`))).toEqual({ hata: 'GECERSIZ_DOSYA' })
    }
    expect(['x.exe.', 'x.exe ', 'x.exe. .', 'a.docx', 'exe', 'x.exe.pdf'].map(calistirilabilirMi)).toEqual([true, true, true, false, false, false])
    for (const ad of ['..', '..\\x.docx', 'a/b.docx', 'x.docx:gizli', '']) expect(uygula(bosDokumanlar(), kopya(ad))).toEqual({ hata: 'GECERSIZ_DOSYA' })
    for (const yol of ['C:\\Users\\x.docx', 'x.docx', '\\\\s\\x.docx', '\\\\?\\C:\\x.docx', '\\\\.\\C:\\x.docx', '\\\\s\\p\\..\\x.docx', '//s/p/x.docx']) expect(agAdresiMi(yol)).toBe(false)
    expect(agAdresiMi('\\\\sunucu@SSL\\DavWWWRoot\\Ar-Ge klasörü\\x.docx')).toBe(true)
  })

  it('numaralı ad: "Rapor (2).docx"', () => {
    expect([numaraliAd('Rapor.docx', 1), numaraliAd('Rapor.docx', 2), numaraliAd('a.b.pdf', 3), numaraliAd('Oku', 2)]).toEqual(['Rapor.docx', 'Rapor (2).docx', 'a.b (3).pdf', 'Oku (2)'])
  })

  it('Bitti: iki bilgisayarın eklediği dokümanlar sorusuz birleşiyor; biri kaldırdı, öteki başkasını değiştirdi → ikisi de geçerli', () => {
    const kayit = (n: number, dayanak: string[], veri: unknown): Kayit => ({ sema: VERI_SEMA_SURUMU, bolum: 'dokumanlar', n, dayanak, tarih: '2026-12-23T09:00:00.000Z', veri, degisenAlanlar: [] })
    const birlestir = (temel: unknown, esas: unknown, dal: unknown): string[] => {
      const [t, e, d] = ['dokumanlar_r1_00000000.dat', 'dokumanlar_r2_22222222.dat', 'dokumanlar_r2_11111111.dat']
      const kayitlar = new Map([[t, { ad: t, kayit: kayit(1, [], temel) }], [e, { ad: e, kayit: kayit(2, [t], esas) }], [d, { ad: d, kayit: kayit(2, [t], dal) }]])
      const h = birlestirmeyiHazirla({ bolum: 'dokumanlar', esas: kayitlar.get(e)!, kayitlar, bozukDosyaVar: false } as unknown as BolumOkumaSonucu, e, d, null)
      if (h.durum !== 'hazır') throw new Error(h.durum)
      return dokumanlarSekmesi({ dokumanlar: h.kayit.veri, gorevler }).map((x) => `${x.ad} ${x.gorev ?? '-'}`).sort()
    }
    const bos = bosDokumanlar()
    expect(birlestir(bos, yap(bos, kopya('A.docx')).veri, yap(bos, kopya('B.docx')).veri)).toEqual(['A.docx -', 'B.docx -'])
    const a = yap(bos, kopya('A.docx'))
    const b = yap(a.veri, kopya('B.docx'))
    expect(birlestir(b.veri, yap(b.veri, { tur: 'dokumanKaldir', dokuman: a.eklenen }).veri, yap(b.veri, { tur: 'dokumanAlani', dokuman: b.eklenen, alan: 'gorev', deger: '5' }).veri)).toEqual(['B.docx 5'])
  })
})
