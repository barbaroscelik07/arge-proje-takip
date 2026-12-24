import { describe, it, expect } from 'vitest'
import { join } from 'node:path'
import {
  xlsxOku, okuTimeline, okuDurum, aktarimProjesiKur, onizlemeHazirla, aktarimOnayi, URETICI_BELIRTILMEMIS, URETICI_YAZIN, YUZDE_YAZIN,
  type AktarimProjesi, type Cevaplar
} from '../../../ortak/raporlar/src/index.js'
import { VARSAYILAN_SABLON_V1 } from '../../../ortak/veri/src/index.js'
import { timelineYaz, durumYaz, geciciKlasor } from './yardimci/uydur.js'

const kisiListesi = { kisiler: [{ ad: 'Kişi A', yazilislar: [], rol: 'Formülasyon sorumlusu' as const }] }

async function kur(secenek: { fazlalik?: boolean; timeline?: boolean; durum?: boolean } = {}): Promise<AktarimProjesi> {
  const k = await geciciKlasor()
  try {
    const t = join(k.yol, 't.xlsx'), d = join(k.yol, 'd.xlsx')
    const f = secenek.fazlalik ? { fazlalik: true } : {}
    await timelineYaz(t, f)
    await durumYaz(d, f)
    return aktarimProjesiKur({
      ad: 'Uydurma Alfa',
      timeline: secenek.timeline === false ? null : okuTimeline(await xlsxOku(t)),
      durum: secenek.durum === false ? null : okuDurum(await xlsxOku(d))[0]!,
      sablonGorevleri: VARSAYILAN_SABLON_V1.gorevler,
      kisiListesi
    })
  } finally {
    await k.temizle()
  }
}

describe('F3-11 dosya çiftinden tek proje', () => {
  it('iki dosyanın bilgileri programdaki yerlerine toplanır', async () => {
    const p = await kur()
    expect(p.genel).toEqual({
      urunAdi: 'Uydurma Alfa', projeKodu: 'P-UYDURMA-01', doz: '10 mg', farmasotikForm: 'film kaplı tablet', baslangicTarihi: '2026-01-05', hedefBitisTarihi: '2027-06-30',
      projeSorumlulari: [{ ad: 'Kişi A', rol: 'Formülasyon sorumlusu' }, { ad: 'Kişi B', rol: 'Analist' }]
    })
    expect(p.etkinMadde).toMatchObject({ api: 'Örnek Etken A', bcs: 'Sınıf II' })
    expect(p.formulasyon.uretimYontemi).toBe('Yöntem metni')
    expect(p.gorevler).toHaveLength(30)
    // Lotlar üreticisinin kartında; aynı lot iki dosyada tek satır; lotu olmayan üreticinin kartı açılır.
    expect(p.menseiKartlari.map((k) => [k.uretici, k.lotlar.map((l) => l.lot)])).toEqual([
      ['Üretici A', ['LOT-UYDURMA-1', 'LOT-UYDURMA-2']], ['Üretici B', []], [URETICI_BELIRTILMEMIS, []], ['Üretici C', ['LOT-UYDURMA-9']], ['ÜRETİCİ E', []]
    ])
  })

  it('tek dosyayla da kurulur; Timeline yoksa görev uyarısı çıkmaz', async () => {
    const yalnizDurum = await kur({ timeline: false })
    expect(yalnizDurum.gorevler).toEqual([])
    expect(yalnizDurum.uyarilar).toEqual([])
    expect(yalnizDurum.etkinMadde.api).toBe('Örnek Etken A')
    expect((await kur({ durum: false })).gorevler).toHaveLength(30)
  })

  it('GRLS Menşeileri, Kaynak\'ı GRLS olan satır olur', async () => {
    expect((await kur({ fazlalik: true })).kaynaklar.at(-1)).toEqual({ apiUreticisi: null, mensei: 'Ülke Z, Ülke T', ilgiliUrun: null, kaynak: 'GRLS', durum: null })
  })
})

describe('F3-11 sorular ve cevaplar', () => {
  const turu = (kod: string) => kod.split(':')[0]
  const soru = (p: AktarimProjesi, tur: string) => p.sorular.find((s) => turu(s.kod) === tur)!

  it('her soru türü var; kodlar tekildir ve önerilen seçenek listededir', async () => {
    const p = await kur({ fazlalik: true })
    p.etkinMadde.api = 'Örnek Etken A'
    expect([...new Set(p.sorular.map((s) => turu(s.kod)))].sort()).toEqual(['gorev-bitis-yuzde', 'gorev-yuzde', 'lot-farki', 'malzeme-kopya-farki', 'uretici-bos'])
    expect(new Set(p.sorular.map((s) => s.kod)).size).toBe(p.sorular.length)
    for (const s of p.sorular) expect(s.secenekler).toContain(s.onerilen)
  })

  it('etkin madde adı iki dosyada farklıysa sorulur', () => {
    const p = aktarimProjesiKur({
      ad: 'X', sablonGorevleri: [], kisiListesi,
      timeline: { bolumler: [{ baslik: 'GENEL PROJE BİLGİLERİ', satirlar: [['Etkin Madde', 'Etken 1']] }], gorevler: [], formBasligi: null, basSatirlari: [], hedefBitis: null, yeriOlmayan: [] },
      durum: { sayfaAdi: 'S', ustAlanlar: [['Etken Adı', 'Etken 2']], lotlar: [], projeDurumu: null }
    })
    expect(onizlemeHazirla(p).proje.etkinMadde.api).toBe('Etken 1')
    const secilen = onizlemeHazirla(p, { 'api-adi-farkli': { secenek: 'Etken 2' } }).proje
    expect(secilen.etkinMadde.api).toBe('Etken 2')
    expect(secilen.notlar.map((n) => n.metin)).toEqual(['Etken 1']) // seçilmeyen değer notlarda
  })

  it('cevap modele işlenir, seçilmeyen değer notlara yazılır, girdi değişmez', async () => {
    const p = await kur()
    const once = JSON.stringify(p)
    const malzeme = soru(p, 'malzeme-kopya-farki'), lot = soru(p, 'lot-farki')
    const gorev = p.sorular.find((s) => s.kod === 'gorev-bitis-yuzde:5')!
    expect(lot.secenekler).toEqual(['01.2028', '03.2028'])
    const cevaplar: Cevaplar = { [malzeme.kod]: { secenek: 'Eski not' }, [lot.kod]: { secenek: '03.2028' }, [gorev.kod]: { secenek: 'Tamamlandı' } }
    const o = onizlemeHazirla(p, cevaplar)
    expect(o.proje.siparisler.find((s) => s.ad === 'WS standart B')!.aciklama).toBe('Eski not')
    expect(o.proje.menseiKartlari[0]!.lotlar[0]!.skt).toBe('2028-03')
    expect(o.proje.gorevler.find((g) => g.no === 5)).toMatchObject({ durum: 'Tamamlandı', gerceklesenBitis: '2026-04-27' })
    expect(o.proje.notlar.map((n) => n.metin)).toEqual(expect.arrayContaining(['Yeni not', '01.2028']))
    expect(o.sorular.find((s) => s.kod === lot.kod)!.cevap).toEqual({ secenek: '03.2028' })
    expect(JSON.stringify(p)).toBe(once)
  })

  it('üretici adı yazılır; boş yazıda önerilen geçerlidir; var olan üretici yazılırsa kartlar birleşir', async () => {
    const p = await kur()
    const s = soru(p, 'uretici-bos')
    expect(s.yazi!.oneriler).toContain('Üretici A')
    const uretici = (yazi: string) => onizlemeHazirla(p, { [s.kod]: { secenek: URETICI_YAZIN, yazi } })
    expect(uretici('Üretici Z').proje.menseiKartlari.map((k) => k.uretici)).toContain('Üretici Z')
    expect(uretici('  ').proje.menseiKartlari.map((k) => k.uretici)).toContain(URETICI_BELIRTILMEMIS)
    expect(uretici('  ').sorular.find((x) => x.kod === s.kod)!.cevap).toEqual({ secenek: URETICI_BELIRTILMEMIS })
    const birlesik = uretici('üretici a').proje
    expect(birlesik.menseiKartlari).toHaveLength(p.menseiKartlari.length - 1)
    expect(birlesik.notlar.map((n) => n.metin)).toContain('DMF-UYDURMA-002') // farklı belge no kaybolmaz
  })

  it('okunamayan yüzde yazılabilir; görev durumu ona göre değişir; geçersiz yüzde sayılmaz', async () => {
    const p = await kur({ fazlalik: true })
    const s = soru(p, 'gorev-yuzde')
    const gorev = (yazi: string) => onizlemeHazirla(p, { [s.kod]: { secenek: YUZDE_YAZIN, yazi } }).proje.gorevler.find((g) => g.no === 7)!
    expect(gorev('%100').durum).toBe('Tamamlandı')
    expect(gorev('40')).toMatchObject({ durum: 'Devam ediyor', yuzde: 40, aciklama: 'Yüzde: %40' })
    expect(gorev('140').yuzde).toBeNull()
  })

  it('aktarılacak bilgiler bölüm bölümdür; boş bölüm görünmez; seçilen cevap yansır', async () => {
    const p = await kur()
    const { bolumler } = onizlemeHazirla(p)
    expect(bolumler.map((b) => b.ad)).toEqual([
      'Genel proje bilgileri', 'Proje sorumluları', 'Referans ürün bilgileri', 'Patent bilgileri', 'DMF / CEP bilgileri', 'GRLS ve alternatif kaynaklar',
      'Formülasyon ve üretim', 'Etkin madde', 'Etkin madde lotları', 'Görevler', 'Tedarik'
    ])
    expect(bolumler[0]!.alanlar).toContainEqual({ ad: 'Proje başlangıç tarihi', deger: '05.01.2026' })
    expect(bolumler.at(-1)!.satirlar[0]).toEqual(['İmpürite', 'Uydurma Impurity A', '25 mg', '21.09.2025', '10.12.2025', '', 'Temin edildi', ''])
  })

  it('onay yalnızca açılıp bakılmamış projelerin sorularını sayar', () => {
    expect(aktarimOnayi([{ soruSayisi: 3, bakildi: true }, { soruSayisi: 9, bakildi: false }])).toBe('9 soruda önerilen seçenek kullanılacak.')
    expect(aktarimOnayi([{ soruSayisi: 3, bakildi: true }, { soruSayisi: 0, bakildi: false }])).toBeNull()
  })
})
