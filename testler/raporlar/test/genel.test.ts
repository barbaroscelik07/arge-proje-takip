import { describe, it, expect } from 'vitest'
import { join } from 'node:path'
import {
  xlsxOku, okuTimeline, genelBilgiOku, dozVeForm, patentOku, kaynakOku, dmfCepOku, URETICI_BELIRTILMEMIS, type HamBolum
} from '../../../ortak/raporlar/src/index.js'
import { timelineYaz, geciciKlasor } from './yardimci/uydur.js'

async function timeline() {
  const k = await geciciKlasor()
  const yol = join(k.yol, 'timeline.xlsx')
  await timelineYaz(yol)
  return { t: okuTimeline(await xlsxOku(yol)), temizle: k.temizle }
}

describe('F3-06 genel bilgiler', () => {
  it('etiketler değere eşlenir; doz ve form ayrılır; tarih ISO olur', async () => {
    const { t, temizle } = await timeline()
    try {
      const g = genelBilgiOku(t.bolumler.find((b) => b.baslik === 'GENEL PROJE BİLGİLERİ'))
      expect(g.genel.urunAdi).toBeNull() // örnekte Ürün Adı boş
      expect(g.genel.projeKodu).toBe('P-UYDURMA-01')
      expect(g.genel.doz).toBe('10 mg')
      expect(g.genel.farmasotikForm).toBe('film kaplı tablet')
      expect(g.genel.baslangicTarihi).toBe('2026-01-05')
      expect(g.etkinMaddeApi).toBe('Örnek Etken A')
      expect(g.sorumluHam).toBe('Kişi A; Kişi B')
    } finally {
      await temizle()
    }
  })

  it('doz ayrımı: başta sayı+birim doza, kalanı forma; rakamsız metin forma', () => {
    expect(dozVeForm('10 mg film kaplı tablet')).toEqual({ doz: '10 mg', form: 'film kaplı tablet' })
    expect(dozVeForm('Film kaplı tablet 10 mg')).toEqual({ doz: '10 mg', form: 'Film kaplı tablet' })
    expect(dozVeForm('film tablet 25 mg')).toEqual({ doz: '25 mg', form: 'film tablet' })
    expect(dozVeForm('0,5 mg/ml çözelti')).toEqual({ doz: '0,5 mg/ml', form: 'çözelti' })
    expect(dozVeForm('Tablet')).toEqual({ doz: null, form: 'Tablet' })
  })
})

describe('F3-06 patent, kaynak, DMF / CEP', () => {
  it('patent tabloları tür ve tarihlerle okunur; listedeki inceleme durumu işaretlenir', async () => {
    const { t, temizle } = await timeline()
    try {
      const p = patentOku(t.bolumler)
      expect(p).toHaveLength(2)
      expect(p[0]).toEqual({
        tur: 'Hammadde', ad: 'Patent A', talepTarihi: '2025-09-10', cevapTarihi: '2025-10-01',
        incelemeDurumu: 'İncelendi', incelemeListede: true
      })
      expect(p[1]).toEqual({
        tur: 'Bitmiş ürün', ad: 'Bitmiş patent B', talepTarihi: '2025-09-11', cevapTarihi: null,
        incelemeDurumu: 'Cevap bekleniyor', incelemeListede: true
      })
    } finally {
      await temizle()
    }
  })

  it('kaynak araştırması: API Kaynak → API üreticisi, Ürün Adı → İlgili ürün; farklı hammadde adı açıklamaya', async () => {
    const { t, temizle } = await timeline()
    try {
      expect(kaynakOku(t.bolumler, 'Örnek Etken A')).toEqual([
        { apiUreticisi: 'Üretici A', mensei: null, ilgiliUrun: 'Kaynak ürün', kaynak: null, durum: 'Görüşülüyor' },
        { apiUreticisi: 'Üretici D', mensei: null, ilgiliUrun: 'Kaynak ürün 2', kaynak: null, durum: 'Hammadde: Başka hammadde' }
      ])
    } finally {
      await temizle()
    }
  })

  it('DMF: Kaynağı üretici; U.Y → DMF yok; CEP metni tamamı; başlıksız sütun ve kalan açıklama notlara', async () => {
    const { t, temizle } = await timeline()
    try {
      const { kartlar, notlar, uyarilar } = dmfCepOku(t.bolumler)
      expect(uyarilar).toEqual([])
      expect(kartlar).toEqual([
        { uretici: 'Üretici A', dmf: { var: true, belgeNo: 'DMF-UYDURMA-001' }, cep: { var: true, belgeNo: 'CEP 2024-05, Teklif No: 123' }, gelisTarihi: '2026-06-26', lotlar: [] },
        { uretici: 'Üretici B', dmf: { var: false, belgeNo: null }, cep: null, gelisTarihi: '2026-07-17', lotlar: [] },
        { uretici: URETICI_BELIRTILMEMIS, dmf: { var: true, belgeNo: 'DMF-UYDURMA-002' }, cep: null, gelisTarihi: null, lotlar: [] }
      ])
      expect(notlar.map((n) => [n.baslik, n.metin])).toEqual([
        ['DMF · Üretici A · 7. sütun', 'T-1'],
        [`DMF · ${URETICI_BELIRTILMEMIS} · Durum / Açıklama`, 'Başka bir not']
      ])
    } finally {
      await temizle()
    }
  })

  it('aynı üreticinin ikinci DMF satırı ilk karta katılır: boş bilgi dolar, farklı bilgi notlara gider, uyarılır', () => {
    const bolum: HamBolum = {
      baslik: 'DMF BİLGİLERİ',
      satirlar: [
        [null, 'Kaynağı', 'Versiyon No', 'Geliş Tarihi', 'Durum / Açıklama'],
        ['DMF', 'Üretici X', 'V-1', null, null],
        ['DMF', 'ÜRETICI X', 'V-2', null, 'CEP-9']
      ]
    }
    const s = dmfCepOku([bolum])
    expect(s.kartlar).toHaveLength(1)
    expect(s.kartlar[0]).toMatchObject({ dmf: { var: true, belgeNo: 'V-1' }, cep: { var: true, belgeNo: 'CEP-9' } })
    expect(s.notlar.map((n) => n.metin)).toEqual(['V-2'])
    expect(s.uyarilar.map((u) => u.kod)).toEqual(['dmf-ayni-uretici'])
  })
})
