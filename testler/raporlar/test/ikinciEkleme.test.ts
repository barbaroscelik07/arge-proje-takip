import { join } from 'node:path'
import { beforeAll, describe, it, expect } from 'vitest'
import { aktarimProjesiKur, okuDurum, okuTimeline, onizlemeHazirla, xlsxOku, type AktarimProjesi, type AktarimSiparis } from '../../../ortak/raporlar/src/index.js'
import { VARSAYILAN_SABLON_V1 } from '../../../ortak/veri/src/index.js'
import { durumYaz, geciciKlasor, timelineYaz } from './yardimci/uydur.js'

// F3-13b: Aynı dosyalar aynı projeye ikinci kez eklenince hiçbir tabloda satır artmaz.

// Önizlemenin son halinin programa yazılıp yeniden okunmuş hali: kategorisi "Referans ürün" seçilen malzeme referans
// ürünlerin başındadır, satırların kimliği vardır; notlar ve sorular modele geri gelmez.
function programdaki(p: AktarimProjesi): AktarimProjesi {
  const s = structuredClone(p)
  const referans = (x: AktarimSiparis) => x.kategori === 'Referans ürün'
  const kimlikli = <T extends object>(l: T[], on: string) => l.map((x, i) => ({ ...x, kimlik: `${on}${i}` }))
  return {
    ...s, kaynakSayfa: 'Program', notlar: [], uyarilar: [], sorular: [],
    patentler: kimlikli(s.patentler, 'p'), kaynaklar: kimlikli(s.kaynaklar, 'k'), gorevler: kimlikli(s.gorevler, 'g'), siparisler: kimlikli(s.siparisler.filter((x) => !referans(x)), 's'),
    referansUrunler: kimlikli([...s.siparisler.filter(referans), ...s.referansUrunler], 'r'), menseiKartlari: kimlikli(s.menseiKartlari, 'm').map((m) => ({ ...m, lotlar: kimlikli(m.lotlar, 'l') }))
  }
}
const satirSayilari = (p: AktarimProjesi) => ({
  patent: p.patentler.length, kaynak: p.kaynaklar.length, mensei: p.menseiKartlari.length, lot: p.menseiKartlari.map((m) => m.lotlar.length), gorev: p.gorevler.length, siparis: p.siparisler.length, referans: p.referansUrunler.length,
  sorumlu: p.genel.projeSorumlulari.length, gorevSorumlusu: p.gorevler.map((g) => g.sorumlular.length)
})

describe('F3-13b aynı dosyanın ikinci kez eklenmesi', () => {
  let dosya: AktarimProjesi
  beforeAll(async () => {
    const k = await geciciKlasor()
    try {
      const t = join(k.yol, 't.xlsx'), d = join(k.yol, 'd.xlsx')
      await timelineYaz(t, { fazlalik: true, urunAdiVar: true })
      await durumYaz(d, { fazlalik: true })
      dosya = aktarimProjesiKur({ ad: 'Uydurma Alfa', timeline: okuTimeline(await xlsxOku(t)), durum: okuDurum(await xlsxOku(d))[0]!, sablonGorevleri: VARSAYILAN_SABLON_V1.gorevler, kisiListesi: { kisiler: [] } })
    } finally {
      await k.temizle()
    }
  })

  const ikinciKez = (sec: (p: AktarimProjesi) => void = () => undefined, dosyadaki = dosya) => {
    const ilk = structuredClone(onizlemeHazirla(dosyadaki).proje)
    sec(ilk)
    const mevcut = programdaki(ilk)
    return { mevcut, o: onizlemeHazirla(dosyadaki, {}, mevcut) }
  }

  it('hiçbir tabloda satır artmaz, programdaki bilgi değişmez', () => {
    const { mevcut, o } = ikinciKez()
    expect(Object.values(satirSayilari(mevcut)).flat().every((n) => n >= 0) && mevcut.siparisler.length > 0 && mevcut.referansUrunler.length > 0 && mevcut.patentler.length > 0 && mevcut.kaynaklar.length > 0).toBe(true)
    expect(satirSayilari(o.proje)).toEqual(satirSayilari(mevcut))
    expect(o.proje.siparisler).toEqual(mevcut.siparisler)
  })

  it('önizlemede herhangi bir malzemenin kategorisi "Referans ürün" seçilmişse de artmaz ve soru çıkmaz', () => {
    const sorusuz = ikinciKez().o.sorular.map((s) => s.kod)
    dosya.siparisler.forEach((_, i) => {
      const { mevcut, o } = ikinciKez((p) => { p.siparisler[i]!.kategori = 'Referans ürün' })
      expect(satirSayilari(o.proje), dosya.siparisler[i]!.ad).toEqual(satirSayilari(mevcut))
      expect(o.proje.referansUrunler).toEqual(mevcut.referansUrunler)
      expect(o.sorular.map((s) => s.kod)).toEqual(sorusuz)
    })
    const hepsi = ikinciKez((p) => { for (const s of p.siparisler) s.kategori = 'Referans ürün' })
    expect(satirSayilari(hepsi.o.proje)).toEqual(satirSayilari(hepsi.mevcut))
    expect(hepsi.o.proje.siparisler).toEqual([])
  })

  const siparis = (x: Partial<AktarimSiparis>): AktarimSiparis => ({ kategori: null, ad: 'X', miktar: null, siparisTarihi: null, gelisTarihi: null, skt: null, durum: null, aciklama: null, ...x })

  it('aynı adlı malzemeler ve referans ürün birlikteyken her satır kendi karşılığını bulur', () => {
    const d = { ...dosya, sorular: [], siparisler: [siparis({ siparisTarihi: '2026-01-01' }), siparis({ siparisTarihi: '2026-02-02' })], referansUrunler: [siparis({ kategori: 'Referans ürün', siparisTarihi: '2026-03-03' })] }
    const { mevcut, o } = ikinciKez((p) => { p.siparisler[1]!.kategori = 'Referans ürün' }, d)
    expect([o.proje.siparisler, o.proje.referansUrunler]).toEqual([mevcut.siparisler, mevcut.referansUrunler])
    expect(o.proje.referansUrunler.map((s) => s.siparisTarihi)).toEqual(['2026-02-02', '2026-03-03'])
  })

  it('dosyada yeni olan malzeme yine eklenir; referans ürünün boş alanı dolar, farklı dolu alanı sorulur', () => {
    const d = { ...dosya, sorular: [], siparisler: [siparis({ siparisTarihi: '2026-01-01' })], referansUrunler: [] }
    const { mevcut } = ikinciKez((p) => { p.siparisler[0]!.kategori = 'Referans ürün' }, d)
    const yeni = { ...d, siparisler: [siparis({ siparisTarihi: '2026-01-05', gelisTarihi: '2026-02-01' }), siparis({ ad: 'Y' })] }
    const o = onizlemeHazirla(yeni, {}, mevcut)
    expect(o.proje.referansUrunler).toMatchObject([{ kimlik: 'r0', siparisTarihi: '2026-01-01', gelisTarihi: '2026-02-01' }])
    expect(o.proje.siparisler.map((s) => s.ad)).toEqual(['Y'])
    expect(o.sorular.map((s) => s.baslik)).toContain('Referans ürün · X · Sipariş tarihi')
  })
})
