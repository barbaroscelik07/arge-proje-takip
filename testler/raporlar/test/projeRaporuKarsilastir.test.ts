import { describe, it, expect } from 'vitest'
import { raporuKarsilastir, type RaporKarsilastirmasi } from '../../../ortak/raporlar/src/index.js'
import { gorevEkle, siraliGorevler } from '../../../ortak/veri/src/index.js'
import { gun, KART, okunan, TEDARIK, type Veri } from './yardimci/excelde.js'
import { bosProje, ekliProje, ORNEKLER, uygulanamazliProje } from './yardimci/ornekProjeler.js'

// F5-44: Okunan raporun programdaki projeyle karşılaştırılması (E 11, 12, 15, 20, 23; yol haritası F5-P9 tablosu).

const DEGISMEDI: RaporKarsilastirmasi = { degisiklikler: [], cakismalar: [], yeniSatirlar: [], belkiAktarilmis: [], silinenler: [], uyarilar: [], bolumler: [] }


// Programın yapacağı yazma işinin sınamaya yeten hali: karşılaştırmanın sonucu projeye işlenir.
function yaz(asil: Veri, k: RaporKarsilastirmasi): Veri {
  const v = structuredClone(asil)
  const koy = (yol: string, deger: unknown): void => {
    const p = yol.split('/')
    let x = v
    for (const a of p.slice(0, -1)) x = x[a] ??= {}
    x[p.at(-1)!] = deger
  }
  const nolar = new Map(k.yeniSatirlar.map((y) => [y.kod, '']))
  const coz = (d: any): unknown => (d?.gorev ?? (d?.yeni !== undefined ? nolar.get(d.yeni) : d))
  for (const y of k.yeniSatirlar.filter((x) => x.tablo === 'gorevler')) {
    const s = gorevEkle(v['gorevler'], { ad: y.ad, grup: Number(y.grup!.kimlik) })
    v['gorevler'] = s.veri
    nolar.set(y.kod, s.kimlik)
  }
  for (const d of [...k.degisiklikler, ...k.cakismalar]) koy(d.yol, d.yol.endsWith('/oncul') ? coz(d.exceldeki) : d.exceldeki)
  k.yeniSatirlar.forEach((y, i) => {
    const kimlik = `yeni${i}`
    if (y.tablo === 'gorevler') { for (const d of y.degerler) koy(`gorevler/gorevler/${nolar.get(y.kod)}/${d.alan}`, coz(d.deger)); return }
    if (y.tablo === 'tedarik') {
      v['tedarik'].satirSirasi.push(kimlik)
      v['tedarik'].satirlar[kimlik] = { malzeme: null, kategori: null, siparis_miktari: null, gelen_miktar: null, siparis_tarihi: null, tahmini_gelis: null, gelis_tarihi: null, lot: null, skt: null, aciklama: null, durum: { metin: 'Sipariş edilecek', elle: false } }
      for (const d of y.degerler) koy(`tedarik/satirlar/${kimlik}/${d.alan}`, d.alan === 'kategori' ? 'kolon' : d.deger)
      return
    }
    if (y.tablo === 'lot') {
      const em = v['etkin_madde'].etkinMaddeler[y.etkinMadde!]
      em.menseiSirasi.push(kimlik)
      em.menseiler[kimlik] = { uretici: y.uretici, ulke: null, satirSirasi: ['l'], satirlar: { l: { lot: null, siparis_tarihi: null, tahmini_gelis: null, gelis_tarihi: null, skt: null, d10: null, d50: null, d90: null, kalite_degerlendirmesi: null, durum: { metin: 'Sipariş edilecek', elle: false }, miktar: { siparis: null, gelen: null } } } }
      for (const d of y.degerler) koy(`etkin_madde/etkinMaddeler/${y.etkinMadde}/menseiler/${kimlik}/satirlar/l/${d.alan}`, d.deger)
      return
    }
    const [b, t] = y.tablo.split('/') as [string, string]
    const bolumDosyasi = Object.keys(v).find((x) => v[x]?.bilgiBolumleri?.[b])!
    const tablo = v[bolumDosyasi].bilgiBolumleri[b].tablolar[t]
    tablo.satirSirasi.push(kimlik)
    tablo.satirlar[kimlik] = {}
    for (const d of y.degerler) koy(`${bolumDosyasi}/bilgiBolumleri/${b}/tablolar/${t}/satirlar/${kimlik}/${d.alan}`, d.deger)
  })
  return v
}

describe('F5-44 programdaki projeyle karşılaştırma (F5-P9 tablosu)', () => {
  it.each(ORNEKLER)('%s: değiştirilmemiş raporda değişiklik yok; proje programda yoksa da', async (_, veri) => {
    const v = veri()
    const r = await okunan(v)
    expect(raporuKarsilastir(r, v)).toEqual(DEGISMEDI)
    expect(raporuKarsilastir(r, null)).toEqual(DEGISMEDI)
  })

  it('önizlemede yeni satır tek satırdır; adı yoksa "Yeni satır"', async () => {
    const r = await okunan(bosProje(), (d) => { d.hucre(KART, 'bos:patent/patentler', 'Patent no', 'baslik:patent/patentler').value = 'UYD/1' })
    expect(raporuKarsilastir(r, bosProje()).bolumler).toEqual([{ ad: 'Patent', degisiklikler: [{ kimlik: r.yeniSatirlar[0]!.kod, satir: 'Yeni satır', yeni: [{ ad: 'Patent no', deger: 'UYD/1' }] }] }])
  })

  const SURE = 'gorevler/gorevler/4/sure'
  const excel = () => okunan(uygulanamazliProje(), (d) => { d.gorev('4', 'Süre (gün)').value = 12 })

  it('Excel\'de değişmemiş hücrede programdaki kalır; yalnızca Excel\'de değişmişse yazılır; ikisinde de değişmişse sorulur; ikisi aynıysa değişiklik yok', async () => {
    const rapor = await excel()
    const program = (sure: number, sorumlu = 'Ayşe Örnek') => { const v = uygulanamazliProje(); Object.assign(v['gorevler'].gorevler['4'], { sure, sorumlu }); return v }
    const a = raporuKarsilastir(rapor, program(25, 'Programda değişen'))
    expect([a.degisiklikler.map((d) => [d.yol, d.programdaki, d.exceldeki]), a.cakismalar]).toEqual([[[SURE, 25, 12]], []])
    expect(a.bolumler).toEqual([{ ad: 'Görevler', degisiklikler: [{ kimlik: SURE, satir: 'Görev 4 · Referans ürün siparişi', sutun: 'Süre', programdaki: '25', exceldeki: '12' }] }])
    const b = raporuKarsilastir(rapor, program(10))
    expect([b.degisiklikler, b.cakismalar.map((d) => [d.yol, d.programdakiYazi, d.exceldekiYazi]), b.bolumler]).toEqual([[], [[SURE, '10', '12']], []])
    expect(raporuKarsilastir(rapor, program(12))).toEqual(DEGISMEDI)
  })

  it('öncülden hesaplanan başlangıç: programda hâlâ hesaplanıyorsa soru yok; programda da elle yazılmışsa sorulur', async () => {
    const rapor = await okunan(uygulanamazliProje(), (d) => { d.gorev('5', 'Planlanan başlangıç').value = gun('2027-01-11') })
    const v = uygulanamazliProje()
    v['gorevler'].gorevler['4'].sure = 40 // hesaplanan başlangıç kaydı; elle yazılmış sayılmaz
    expect(raporuKarsilastir(rapor, v).degisiklikler.map((d) => [d.programdaki, d.programdakiYazi, d.exceldekiYazi])).toEqual([[null, '30.12.2026', '11.01.2027']])
    v['gorevler'].gorevler['5'].planlanan_baslangic = '2027-02-01'
    expect(raporuKarsilastir(rapor, v).cakismalar.map((d) => [d.programdaki, d.exceldeki])).toEqual([['2027-02-01', '2027-01-11']])
  })

  it('Excel\'de değişen satır, alan ya da öncül programda silinmişse yeniden açılmaz, uyarılır', async () => {
    const rapor = await okunan(ekliProje(), (d) => {
      d.gorev('6', 'Açıklama').value = 'Yeni yazı'
      d.gorev('4', 'Öncül görev no').value = 7
      d.siparis('ted:s0', 'Lot').value = 'L-7'
      d.alan('Adet').value = 3
      d.alan('Proje kodu').value = 'UYD-9'
    })
    const v = structuredClone(rapor.veriler) as Veri
    for (const k of ['6', '7']) { delete v['gorevler'].gorevler[k]; v['gorevler'].gorevSirasi = v['gorevler'].gorevSirasi.filter((x: string) => x !== k) }
    delete v['tedarik'].satirlar.s0
    v['tedarik'].satirSirasi = v['tedarik'].satirSirasi.filter((x: string) => x !== 's0')
    delete v['genel'].bilgiBolumleri.kb.alanlar.b2
    v['genel'].bilgiBolumleri.kb.alanSirasi = ['b1']
    const k = raporuKarsilastir(rapor, v)
    expect(k.degisiklikler.map((d) => d.exceldeki)).toEqual(['UYD-9'])
    expect(k.uyarilar.map((u) => u.metin).sort()).toEqual([
      'Adet: Programda silinmiş, Excel\'deki "3" alınmadı.', 'Görev 4 · Referans ürün siparişi · Öncül görev no: Öncül olarak yazılan görev programda silinmiş, alınmadı.',
      'Görev 6 · Deneme üretimleri ve analizleri · Açıklama: Programda silinmiş, Excel\'deki "Yeni yazı" alınmadı.', 'Kolon K · Lot: Programda silinmiş, Excel\'deki "L-7" alınmadı.'
    ].sort())
  })

  it('Excel\'den silinen satır programda da silinmişse sorulmaz', async () => {
    const rapor = await okunan(uygulanamazliProje(), (d) => { d.bosalt(TEDARIK, d.satir(TEDARIK, 'ted:s0')); d.bosalt(TEDARIK, d.satir(TEDARIK, 'ted:s1')) })
    const v = uygulanamazliProje()
    delete v['tedarik'].satirlar.s0
    v['tedarik'].satirSirasi = v['tedarik'].satirSirasi.filter((x: string) => x !== 's0')
    expect(raporuKarsilastir(rapor, v).silinenler.map((s) => s.satir)).toEqual(['ted:s1'])
  })

  it('raporda olmayan boş açıklama kutusu silinmiş sayılmaz; programda bu arada yazılan kutu ve metin değişmez', async () => {
    const v = uygulanamazliProje()
    const rapor = await okunan(v)
    v['genel'].bilgiBolumleri.durum.alanlar.etkin_madde_siparisi_aciklamasi = { ad: 'Etkin madde siparişi', tur: 'aciklama', sablondan: true, deger: { metin: 'Programda yazıldı', tarih: '2026-12-29T09:00:00.000Z' } }
    expect(raporuKarsilastir(rapor, v)).toEqual(DEGISMEDI)
  })

  it('aynı dosya ikinci kez aktarılınca değişiklik ve yeni satır çıkmaz', async () => {
    const program = ekliProje()
    const rapor = await okunan(program, (d) => {
      d.gorev('4', 'Süre (gün)').value = 30
      d.alan('Kaplama').value = null
      const [a, b] = [d.yeniGorevSatiri(0), d.yeniGorevSatiri(1)]
      a('Görev').value = 'Yeni bir'; a('Süre (gün)').value = 3; a('Durum').value = 'Beklemede'
      b('Görev').value = 'Yeni iki'; b('Öncül görev no').value = 34
      const [s, t, l] = [0, 1, 2].map((i) => d.yeniSiparisSatiri(i))
      for (const x of [s!, t!]) { x('Kategori').value = 'Kolon'; x('Malzeme / madde').value = 'Aynı kolon'; x('Sipariş miktarı').value = '2 adet' }
      l!('Kategori').value = 'Etkin madde'; l!('Açıklama').value = 'Üretici Y'; l!('Lot').value = 'L-9'; l!('Sipariş miktarı').value = '5 kg'
      const r = d.satir(KART, 'baslik:grls/alternatif_kaynaklar')
      d.sayfa(KART).getCell(r + 1, 1).value = 'API üretici Z'
    })
    const ilk = raporuKarsilastir(rapor, program)
    expect([ilk.yeniSatirlar.length, ilk.degisiklikler.length, ilk.uyarilar]).toEqual([6, 2, []])
    const sonra = yaz(program, ilk)
    expect(raporuKarsilastir(rapor, sonra)).toEqual(DEGISMEDI)
    // Biri programdan silinirse yalnızca o yeniden gelir.
    const k = sonra['tedarik'].satirSirasi.pop()
    delete sonra['tedarik'].satirlar[k]
    expect(raporuKarsilastir(rapor, sonra).yeniSatirlar.map((y) => y.ad)).toEqual(['Aynı kolon'])
  })

  it('aktarılmış yeni satır Excel\'de değiştirilip yeniden aktarılınca sorulur: var olanı güncelle ya da yeni satır', async () => {
    const program = uygulanamazliProje()
    const duzenle = (sure: number, lot: string | null) => okunan(program, (d) => {
      const g = d.yeniGorevSatiri(); g('Görev').value = 'Yeni görev'; g('Süre (gün)').value = sure
      const s = d.yeniSiparisSatiri(); s('Kategori').value = 'Kolon'; s('Malzeme / madde').value = 'Yeni kolon'; if (lot) s('Lot').value = lot
    })
    const sonra = yaz(program, raporuKarsilastir(await duzenle(3, null), program))
    const k = raporuKarsilastir(await duzenle(8, 'L-3'), sonra)
    expect([k.yeniSatirlar, k.degisiklikler, k.bolumler]).toEqual([[], [], []])
    const yeniGorev = siraliGorevler(sonra['gorevler']).find(([, g]) => g.ad === 'Yeni görev')![0]
    expect(k.belkiAktarilmis.map((b) => [b.satir.ad, b.varOlan.yol, b.degisiklikler.map((d) => [d.yol, d.programdakiYazi, d.exceldekiYazi])])).toEqual([
      ['Yeni görev', `gorevler/gorevler/${yeniGorev}`, [[`gorevler/gorevler/${yeniGorev}/sure`, '3', '8']]], ['Yeni kolon', 'tedarik/satirlar/yeni1', [['tedarik/satirlar/yeni1/lot', '', 'L-3']]]
    ])
    // Raporda da bulunan aynı adlı satır "daha önce aktarılmış" sayılmaz.
    const ayniAdli = await okunan(program, (d) => { const s = d.yeniSiparisSatiri(); s('Malzeme / madde').value = 'Kolon K' })
    expect(raporuKarsilastir(ayniAdli, program)).toMatchObject({ belkiAktarilmis: [], yeniSatirlar: [{ ad: 'Kolon K' }] })
  })

  it('proje programda yoksa rapordaki bilgiler ve Excel\'deki değişiklikler birlikte gelir', async () => {
    const rapor = await okunan(ekliProje(), (d) => { d.gorev('4', 'Süre (gün)').value = 30; d.yeniGorevSatiri()('Görev').value = 'Yeni görev'; d.bosalt(TEDARIK, d.satir(TEDARIK, 'ted:s0')) })
    const k = raporuKarsilastir(rapor, null)
    expect([k.degisiklikler.map((d) => d.yol), k.yeniSatirlar.map((y) => y.ad), k.silinenler.map((s) => s.satir), k.cakismalar]).toEqual([[SURE], ['Yeni görev'], ['ted:s0'], []])
    const yeni = yaz(rapor.veriler as Veri, k)
    expect([yeni['gorevler'].gorevler['4'].sure, yeni['formulasyon'].bilgiBolumleri.formulasyon.alanlar.x1.deger, yeni['etkin_madde'].etkinMaddeler.e1.aciklama]).toEqual([30, { sayi: 95.5, birim: 'N' }, expect.stringContaining('Hedef PSD')])
  })
})
