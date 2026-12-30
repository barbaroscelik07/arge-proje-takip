import { readFile } from 'node:fs/promises'
import ExcelJS from 'exceljs'
import { describe, it, expect } from 'vitest'
import { projeRaporuOku } from '../../../ortak/raporlar/src/index.js'
import { BOS, degerleri, dosya, DOSYALAR, type Duzenleme, GOREVLER, gun, KART, kisa, metinler, oku, okunan, TEDARIK } from './yardimci/excelde.js'
import { KIMLIKLER } from './yardimci/kaynaklar.js'
import { bosProje, ekliProje, ORNEKLER, uygulanamazliProje } from './yardimci/ornekProjeler.js'

// F5-43: Excel'de değiştirilen Proje Raporu'nun tanınması ve okunması (E 9, 12, 13, 16, 21–23).

const sirali = (l: ReadonlyArray<readonly unknown[]>) => [...l].sort((a, b) => (String(a[0]) < String(b[0]) ? -1 : 1))

describe('F5-43 raporun tanınması', () => {
  it.each(ORNEKLER)('%s: hiç değiştirilmemiş rapor okunur, değişiklik ve uyarı çıkmaz', async (_, veri) => {
    const v = veri()
    const r = await okunan(v)
    expect(r).toMatchObject({ ...BOS, proje: 'P-0042', klasorler: KIMLIKLER.klasorler, ad: v['genel'].bilgiBolumleri.genel.alanlar.urun_adi.deger })
    expect(r.veriler['genel']).toBeDefined()
  })

  it('0.3.0\'dan alınmış rapor da okunur; formülü silinmiş hücre orada da uyarılır', async () => {
    const eski = (d: Duzenleme) => {
      const ws = d.kitap.getWorksheet('Program')!
      for (let r = ws.rowCount; r >= 8; r--) if (ws.getCell(r, 5).value === 'gri') ws.spliceRows(r, 1)
    }
    expect(await okunan(uygulanamazliProje(), eski)).toMatchObject(BOS)
    const r = await okunan(uygulanamazliProje(), (d) => {
      eski(d)
      d.gorev('4', 'Planlanan bitiş').value = gun('2027-01-01')
      d.siparis('lot:e1/m1/l1', 'Malzeme / madde').value = 'Başka ad'
      d.hucre(KART, 'lot:e1/m1/l1', 'Lot', 'baslik:lotlar/e1').value = 'L-elle'
    })
    expect(r.uyarilar.map((u) => u.tur)).toEqual(['hesaplanan', 'hesaplanan', 'hesaplanan'])
    expect(metinler(r).join('\n')).toMatch(/Lot: .*"L-elle"[\s\S]*Planlanan bitiş: .*"01\.01\.2027"[\s\S]*"Başka ad"/)
  })

  it('gizli bilgisi silinmiş ya da bozulmuş rapor "bilgiYok"; başka Excel dosyası "degil"', async () => {
    const sil = await dosya(bosProje(), (d) => d.kitap.removeWorksheet(d.sayfa('Program').id))
    expect(await projeRaporuOku(sil)).toEqual({ tur: 'bilgiYok' })
    for (const [hucre, deger] of [['B5', '{"yarım'], ['B1', 99], ['H8', 'bozuk'], ['B2', '7']] as const) {
      expect([hucre, await projeRaporuOku(await dosya(bosProje(), (d) => { d.sayfa('Program').getCell(hucre).value = deger }))]).toEqual([hucre, { tur: 'bilgiYok' }])
    }
    const baska = new ExcelJS.Workbook()
    baska.addWorksheet('Süreç Takibi').getCell('A1').value = 'Uydurma'
    expect(await projeRaporuOku(new Uint8Array(await baska.xlsx.writeBuffer()))).toEqual({ tur: 'degil' })
  })

  it('sayfa adı değiştirilse de okunur; silinen sayfa için soru değil uyarı çıkar', async () => {
    const r = await okunan(uygulanamazliProje(), (d) => { d.gorev('4', 'Süre (gün)').value = 30; d.sayfa(GOREVLER).name = 'İşlerim'; d.kitap.removeWorksheet(d.sayfa(TEDARIK).id) })
    expect([kisa(r), r.silinenler, metinler(r)]).toEqual([[['Görev 4 · Referans ürün siparişi · Süre', 30]], [], ['Tedarik sayfası dosyada yok, okunmadı.']])
    const kimliksiz = await okunan(uygulanamazliProje(), (d) => { const ws = d.sayfa(TEDARIK); for (let i = 1; i <= ws.rowCount; i++) if (!ws.getCell(i, 12).isMerged) ws.getCell(i, 12).value = null })
    expect([kimliksiz.yeniSatirlar, kimliksiz.silinenler, metinler(kimliksiz)]).toEqual([[], [], ['Tedarik sayfasının gizli bilgileri silinmiş, okunmadı.']])
  })
})

describe('F5-43 LibreOffice\'te düzenlenip kaydedilmiş rapor', () => {
  it('sıralanmış, satır ve sütun eklenmiş, satırı silinmiş, sayfa adı değişmiş dosya okunur', async () => {
    const r = await oku(await readFile(`${DOSYALAR}libreoffice-duzenlenmis.xlsx`))
    expect(sirali(kisa(r))).toEqual(sirali([
      ['Proje kodu', 'UYD-002'], ['Formülasyon', 'Excel\'de yazılan yeni durum'], ['Görev 4 · Referans ürün siparişi · Süre', 30], ['Görev 4 · Referans ürün siparişi · Gerçekleşen bitiş', '2026-12-20'],
      ['Görev 6 · Deneme üretimleri ve analizleri · Öncül görev no', { gorev: '5' }], ['Görev 5 · Hammadde analizleri · Sorumlu', null]
    ]))
    const yeni = Object.fromEntries(r.yeniSatirlar.map((y) => [y.ad, { tablo: y.tablo, ...degerleri(y) }]))
    expect(yeni).toEqual({
      Formülasyon: { tablo: 'patent/patentler', patent_turu: 'Formülasyon', patent_no: 'UYD/2099/0002', talep_tarihi: '2027-03-15' },
      '6. ay': { tablo: 'formulasyon/t1', k0: '6. ay', k2: 'Beyaz', k9: 'İkinci parça' }, // iki parçaya bölünmüş tablo
      'Araya eklenen görev': { tablo: 'gorevler', ad: 'Araya eklenen görev', oncul: { gorev: '2' }, sure: 3 },
      'Deneme görevi': { tablo: 'gorevler', ad: 'Deneme görevi', durum: 'Devam ediyor', oncul: { gorev: expect.any(String) }, sure: 7 },
      'Bilinmeyen etken': { tablo: 'tedarik', malzeme: 'Bilinmeyen etken' }, // kategorisi boş
      'Deneme kolonu': { tablo: 'tedarik', kategori: 'Kolon', malzeme: 'Deneme kolonu', siparis_miktari: { sayi: 5, birim: 'adet' }, aciklama: 'Uydurma açıklama' },
      'Kolon K2': { tablo: 'tedarik', kategori: 'Kolon', malzeme: 'Kolon K2', siparis_tarihi: '2026-12-01', 'durum/metin': 'Sipariş edilecek' }, // kopyalanıp değiştirilmiş; asıl satır değişmedi
      'Uydurma alfa fumarat': { tablo: 'lot', 'miktar/siparis': { sayi: 3, birim: '' }, lot: 'L-900' }
    })
    expect(r.yeniSatirlar.filter((y) => y.grup).map((y) => [y.ad, y.grup!.kimlik])).toEqual([['Araya eklenen görev', '2'], ['Deneme görevi', '9']])
    expect(r.yeniSatirlar.find((y) => y.tablo === 'lot')).toMatchObject({ etkinMadde: 'e1', uretici: 'Üretici Yeni' })
    expect(r.silinenler.map((s) => s.yer.satir)).toEqual(['Reaktif R'])
    expect(metinler(r)).toEqual([
      'Görevler · "Not" sütunu programda yok, alınmadı: "Hatırlatma"',
      'Görev 1 · Etkin madde patent incelemesi · Planlanan bitiş: hesaplanan hücreye yazılan "01.01.2027" alınmadı.',
      'Görev 6 · Deneme üretimleri ve analizleri · Gerçekleşen başlangıç: "Mart sonu" okunamadı, programdaki değer kaldı.',
      'Görevler · 53. satır: Görev adı yazılmadığı için alınmadı: "4"',
      'Bilinmeyen etken (yeni): Projede bu adda etkin madde yok; sipariş Tedarik\'e kategorisi boş olarak yazılır.'
    ])
  })
})

describe('F5-43 son satırı boş olarak yazılmış dosya (DEN-222)', () => {
  // Bir milyon boş satır dolaşılırsa okuma 10 saniyeyi ve birkaç GB belleği geçer; doğrusu saniyenin altındadır.
  const hizli = async <T>(is: () => Promise<T>): Promise<T> => {
    const bas = performance.now()
    const sonuc = await is()
    expect(performance.now() - bas).toBeLessThan(5_000)
    return sonuc
  }

  it('üç sayfasından da satır silinip LibreOffice\'te kaydedilmiş dosya hızlı okunur; yalnızca silinen satırlar bulunur', async () => {
    const icerik = await readFile(`${DOSYALAR}libreoffice-satir-silinmis.xlsx`)
    const kitap = new ExcelJS.Workbook()
    await kitap.xlsx.load(icerik as unknown as ArrayBuffer)
    for (const ad of [KART, GOREVLER, TEDARIK]) expect([ad, kitap.getWorksheet(ad)!.rowCount]).toEqual([ad, 1_048_576])
    const r = await hizli(() => oku(new Uint8Array(icerik)))
    expect([r.degisenler, r.yeniSatirlar, r.uyarilar]).toEqual([[], [], []])
    expect(r.silinenler.map((s) => s.satir)).toEqual(['bilgi:referans/referans_urunler/r2', 'gorev:6', 'ted:s1'])
  })

  it.each([KART, GOREVLER, TEDARIK])('%s: son satırında yalnızca boş, biçimli hücre olan dosya hızlı okunur, değişiklik çıkmaz', async (ad) => {
    const d = await dosya(uygulanamazliProje(), (x) => { x.sayfa(ad).getCell(1_048_576, 1).numFmt = '@' })
    expect(await hizli(() => oku(d))).toMatchObject(BOS)
  })

  it('tanınmayan sütunla birlikte de hızlıdır; son satıra gerçekten yazılan not kaybolmaz', async () => {
    const d = await dosya(uygulanamazliProje(), (x) => {
      const ws = x.sayfa(GOREVLER)
      for (let r = 1; r <= 60; r++) { const h = ws.getCell(r, 13); if (!h.isMerged && h.value !== null) { ws.getCell(r, 14).value = h.value; h.value = null } }
      ws.getCell(x.satirSutunda(GOREVLER, 'baslik:gorevler', 14), 13).value = 'Ek sütun'
      x.sayfa(KART).getCell(1_048_576, 3).value = 'En alttaki not'
    })
    const r = await hizli(() => oku(d))
    expect(metinler(r)).toEqual(['Proje Kartı · 1048576. satır: "En alttaki not" yazısının programda yeri yok, alınmadı.'])
  })
})

describe('F5-43 hücreler', () => {
  it('her türden değer Excel\'de yazıldığı gibi okunur', async () => {
    const r = await okunan(ekliProje(), (d) => {
      d.alan('Proje kodu').value = 125.5 // sayı yazılmış metin
      d.alan('Hedef bitiş').value = '15.03.2028' // metin olarak yazılmış tarih
      d.alan('Tablet sertliği').value = '80,5 kP'
      d.alan('Kaplama').value = null
      d.alan('Kullanılan ekipman').value = 'Fırın; Pres'
      d.alan('Kaynak sayfa').value = { text: 'https://example.org/yeni', hyperlink: 'https://example.org/yeni' }
      d.alan('Üretim notu').value = { richText: [{ text: 'Kalın ' }, { text: 'yazı\r\nikinci satır' }] }
      d.alan('Adet').value = '7,25'
      d.siparis('ted:s8', 'SKT').value = '05.2029'
      d.siparis('ted:s8', 'Sipariş miktarı').value = 4 // birim hücrenin biçiminde
      d.siparis('ted:s8', 'Gelen miktar').value = '3 adet'
      d.siparis('ted:s9', 'Tahmini geliş').value = 46_400 // tarih biçimi silinmiş hücre
      d.siparis('ted:s9', 'Tahmini geliş').numFmt = 'General'
      d.gorev('4', 'Durum').value = 'Tamamlandı'
    })
    expect(metinler(r)).toEqual([])
    expect(sirali(kisa(r))).toEqual(sirali([
      ['Proje kodu', '125,5'], ['Hedef bitiş', '2028-03-15'], ['Tablet sertliği', { sayi: 80.5, birim: 'kP' }], ['Kaplama', false], ['Kullanılan ekipman', ['Fırın', 'Pres']], ['Üretim notu', 'Kalın yazı\nikinci satır'],
      ['Kaynak sayfa', { adres: 'https://example.org/yeni', ad: '' }], ['Adet', 7.25], ['Görev 4 · Referans ürün siparişi · Durum', 'Tamamlandı'],
      ['Referans Alfa 10 mg · Sipariş miktarı', { sayi: 4, birim: 'kutu' }], ['Referans Alfa 10 mg · Gelen miktar', { sayi: 3, birim: 'adet' }], ['Referans Alfa 10 mg · SKT', '2029-05'], ['Referans Alfa 10 mg · Tahmini geliş', '2027-01-13']
    ]))
  })

  it('okunamayan ya da programın kabul etmediği değer alınmaz; yeri ve yazılan değerle uyarılır', async () => {
    const r = await okunan(ekliProje(), (d) => {
      d.alan('Başlangıç').value = 'Mart sonu'
      d.alan('Adet').value = 'yaklaşık 5'
      d.alan('Bütçe kalemi').value = 'Z' // listede yok
      d.alan('Öncelik').value = 9
      d.alan('Durum').value = 'Bitti gibi'
      d.alan('Tablet sertliği').value = '1.000 N' // bin mi bir mi
      d.gorev('4', 'Süre (gün)').value = 2.5
      d.gorev('5', 'Görev').value = null
      d.gorev('6', 'Öncül görev no').value = 99
      d.gorev('6', 'Planlanan başlangıç').value = { error: '#REF!' } as ExcelJS.CellErrorValue
      d.siparis('ted:s9', 'Geliş tarihi').value = gun('1901-01-01')
    })
    expect(r.degisenler).toEqual([])
    expect(metinler(r).sort()).toEqual([
      'Başlangıç: "Mart sonu" okunamadı, programdaki değer kaldı.', 'Adet: "yaklaşık 5" okunamadı, programdaki değer kaldı.', 'Bütçe kalemi: "Z" okunamadı, programdaki değer kaldı.', 'Öncelik: "9" okunamadı, programdaki değer kaldı.',
      'Durum: "Bitti gibi" okunamadı, programdaki değer kaldı.', 'Tablet sertliği: "1.000 N" okunamadı, programdaki değer kaldı.', 'Görev 4 · Referans ürün siparişi · Süre: "2,5" okunamadı, programdaki değer kaldı.',
      'Görev 5 · Hammadde analizleri · Görev boş bırakılamaz, programdaki değer kaldı.', 'Görev 6 · Deneme üretimleri ve analizleri · Öncül görev no: "99" numaralı görev yok, alınmadı.',
      'Görev 6 · Deneme üretimleri ve analizleri · Planlanan başlangıç: "#REF!" okunamadı, programdaki değer kaldı.', 'Referans Alfa 10 mg · Geliş tarihi: "01.01.1901" okunamadı, programdaki değer kaldı.'
    ].sort())
  })

  it('gri başlangıca elle yazılan tarih alınır; öteki gri hücreler alınmaz, uyarılır; değere çevrilmiş formül değişiklik değildir', async () => {
    const r = await okunan(uygulanamazliProje(), (d) => {
      d.gorev('5', 'Planlanan başlangıç').value = gun('2027-01-11')
      d.gorev('5', 'Sapma (gün)').value = 5
      d.gorev('4', 'Planlanan bitiş').value = gun('2026-12-14') // hesaplanan değerin aynısı
      d.siparis('lot:e1/m2/l1', 'Açıklama').value = 'Başka üretici'
      d.alan('Genel ilerleme').value = '%100'
    })
    expect(r.degisenler).toMatchObject([{ yol: 'gorevler/gorevler/5/planlanan_baslangic', ilk: null, deger: '2027-01-11' }])
    expect(r.uyarilar.map((u) => u.tur)).toEqual(['hesaplanan', 'hesaplanan', 'hesaplanan'])
    expect(metinler(r).join('\n')).toMatch(/Genel ilerleme: .*"%100"[\s\S]*Görev 5 · Hammadde analizleri · Sapma: .*"5"[\s\S]*Bağsız Üretici · Açıklama: .*"Başka üretici"/)
  })

  it('elle yazılmış başlangıç silinip öncül formülü kopyalanınca elle tarih kalkar; yalnızca değere çevrilen formül alınmaz', async () => {
    const formul = (d: Duzenleme) => { const h = d.gorev('5', 'Planlanan başlangıç'); return { formula: h.formula, result: h.result as Date } }
    const a = await okunan(uygulanamazliProje(), (d) => { d.gorev('6', 'Öncül görev no').value = 5; d.gorev('6', 'Planlanan başlangıç').value = formul(d) })
    expect(kisa(a)).toEqual([['Görev 6 · Deneme üretimleri ve analizleri · Öncül görev no', { gorev: '5' }], ['Görev 6 · Deneme üretimleri ve analizleri · Planlanan başlangıç', null]])
    const b = await okunan(uygulanamazliProje(), (d) => { const h = d.gorev('5', 'Planlanan başlangıç'); h.value = h.result as Date })
    expect(b).toMatchObject(BOS)
  })

  it('yalnızca bitişi olan görevde bitiş düzenlenir; başlangıç ve süre girilince bitiş alınmaz', async () => {
    const bitis = (d: Duzenleme) => { d.gorev('7', 'Planlanan bitiş').value = gun('2027-05-15') }
    expect(kisa(await okunan(uygulanamazliProje(), bitis)).map((x) => x[1])).toEqual(['2027-05-15'])
    const r = await okunan(uygulanamazliProje(), (d) => { bitis(d); d.gorev('7', 'Planlanan başlangıç').value = gun('2027-04-01'); d.gorev('7', 'Süre (gün)').value = 10 })
    expect(r.degisenler.map((d) => d.yol.split('/')[3])).toEqual(['planlanan_baslangic', 'sure'])
  })

  it('görevler kimlik sütunu seçilmeden sıralansa da doğru görevle eşleşir', async () => {
    const r = await okunan(uygulanamazliProje(), (d) => {
      const ws = d.sayfa(GOREVLER)
      const [a, b] = [d.satir(GOREVLER, 'gorev:5'), d.satir(GOREVLER, 'gorev:6')]
      d.gorev('5', 'Açıklama').value = 'Yeni açıklama'
      d.degistir(GOREVLER, a, b)
      ws.getCell(a, 13).value = 'gorev:5'
      ws.getCell(b, 13).value = 'gorev:6'
    })
    expect([kisa(r), metinler(r)]).toEqual([[['Görev 5 · Hammadde analizleri · Açıklama', 'Yeni açıklama']], []])
  })
})

describe('F5-43 satırlar ve sütunlar', () => {
  it('kopyalanmış satırda asıl, ilk değerlerine yakın olandır; kopya üste konup değiştirilse de asıl satır değişmez', async () => {
    for (const ustte of [false, true]) {
      const r = await okunan(uygulanamazliProje(), (d) => {
        const yeni = d.yeniSiparisSatiri()('Kategori').row as unknown as number
        const asil = d.satir(TEDARIK, 'ted:s0')
        d.kopyala(TEDARIK, asil, Number(yeni))
        const degisen = ustte ? asil : Number(yeni)
        d.sayfa(TEDARIK).getCell(degisen, 2).value = 'Kolon K2'
        d.sayfa(TEDARIK).getCell(degisen, 8).value = 'L-5'
      })
      expect([ustte, r.degisenler, r.yeniSatirlar.map((y) => [y.ad, degerleri(y)['lot']])]).toEqual([ustte, [], [['Kolon K2', 'L-5']]])
    }
  })

  it('silinen satırlar: görev, sipariş, lot, tablo satırı ve siparişsiz menşei sayılır; alan satırı silinince alan değişmez', async () => {
    const r = await okunan(uygulanamazliProje(), (d) => {
      for (const [s, k] of [[GOREVLER, 'gorev:6'], [TEDARIK, 'ted:s0'], [TEDARIK, 'lot:e1/m1/l2'], [KART, 'mensei:e1/m3'], [KART, 'bilgi:referans/referans_urunler/r2'], [KART, 'alan:genel:1']] as const) d.bosalt(s, d.satir(s, k))
    })
    expect(r.silinenler.map((s) => [s.yol, s.yer.satir])).toEqual([
      ['etkin_madde/etkinMaddeler/e1/menseiler/m3', 'Siparişsiz Üretici'], ['referans/bilgiBolumleri/referans/tablolar/referans_urunler/satirlar/r2', 'Referans Alfa 2. seri'],
      ['gorevler/gorevler/6', 'Görev 6 · Deneme üretimleri ve analizleri'], ['etkin_madde/etkinMaddeler/e1/menseiler/m1/satirlar/l2', 'Uydurma alfa fumarat · Üretici A Farma · Lot L002'], ['tedarik/satirlar/s0', 'Kolon K']
    ])
    expect([r.degisenler, r.yeniSatirlar, r.uyarilar]).toEqual([[], [], []])
  })

  it('lot yalnızca Tedarik\'ten silinir; Kart\'tan silinmişse nasıl silineceği yazar', async () => {
    const r = await okunan(uygulanamazliProje(), (d) => d.bosalt(KART, d.satir(KART, 'lot:e1/m1/l2')))
    expect([r.silinenler, metinler(r)]).toEqual([[], ['Uydurma alfa fumarat · Üretici A Farma · Lot L002: Lot silmek için Tedarik sayfasından silin.']])
  })

  it('boş tabloda "Kayıt yok" satırının üzerine yazılan bilgi yeni satırdır; boş satırın kendisi veri değildir', async () => {
    const r = await okunan(bosProje(), (d) => { d.hucre(KART, 'bos:patent/patentler', 'Patent no', 'baslik:patent/patentler').value = 'UYD/1' })
    expect(r.yeniSatirlar.map((y) => [y.tablo, y.bolum, y.ad, degerleri(y)])).toEqual([['patent/patentler', 'Patent', '', { patent_no: 'UYD/1' }]])
  })

  it('numarası iki görevde olan öncül programdan gelen göreve bağlanır ve uyarılır; yeni görevler birbirini gösterebilir', async () => {
    const r = await okunan(uygulanamazliProje(), (d) => {
      const [a, b] = [d.yeniGorevSatiri(0), d.yeniGorevSatiri(1)]
      a('Görev').value = 'Yeni bir'
      b('Görev').value = 'Yeni iki'
      b('Öncül görev no').value = 33
      b('No').value = 5
      d.gorev('6', 'Öncül görev no').value = 5
    })
    expect(kisa(r)).toEqual([['Görev 6 · Deneme üretimleri ve analizleri · Öncül görev no', { gorev: '5' }]])
    expect(degerleri(r.yeniSatirlar[1]!)['oncul']).toEqual({ yeni: r.yeniSatirlar[0]!.kod })
    expect(metinler(r)).toEqual(['Excel\'de 5 numarası birden çok görevde var; öncül programdan gelen göreve bağlandı.'])
  })

  it('F4-50: listeden seçilen bilgide harf ve boşluk farkı listedeki yazılışa çevrilir; liste dışı yazı yazıldığı gibi alınır', async () => {
    const r = await okunan(uygulanamazliProje(), (d) => {
      d.siparis('ted:s0', 'Durum').value = 'temin edildi '
      d.siparis('ted:s1', 'Durum').value = 'tamamlandı'
      d.siparis('ted:s1', 'Kategori').value = 'REAKTİF' // yalnızca yazılışı değişmiş
      d.siparis('ted:s2', 'Kategori').value = 'Referan'
      d.siparis('lot:e1/m1/l1', 'Durum').value = 'TEMİN EDİLDİ'
      d.gorev('4', 'Durum').value = 'tamamlandı'
      d.alan('Durum').value = 'beklemede'
      const [a, b] = [d.yeniSiparisSatiri(0), d.yeniSiparisSatiri(1)]
      a('Kategori').value = 'Referan'
      a('Malzeme / madde').value = 'Durumu boş malzeme'
      b('Kategori').value = ' yardımcı  madde'
      b('Durum').value = 'iptal'
    })
    expect(metinler(r)).toEqual([])
    const degerler = Object.fromEntries(r.degisenler.map((x) => [x.yol, x.deger]))
    expect(degerler).toEqual({
      'tedarik/satirlar/s0/durum/metin': 'Temin edildi', 'tedarik/satirlar/s1/durum/metin': 'tamamlandı', 'tedarik/satirlar/s2/kategori': 'Referan',
      'gorevler/gorevler/4/durum': 'Tamamlandı', 'genel/bilgiBolumleri/genel/alanlar/durum/deger': 'Beklemede'
    })
    expect(r.yeniSatirlar.map(degerleri)).toEqual([{ kategori: 'Referan', malzeme: 'Durumu boş malzeme' }, { kategori: 'Yardımcı madde', 'durum/metin': 'İptal' }])
  })

  it('F4-50: programda listedekinden farklı yazılmış durum, dokunulmadıysa değişiklik değildir', async () => {
    const v = uygulanamazliProje()
    v['tedarik'].satirlar.s1.durum.metin = 'temin edildi'
    expect(await okunan(v)).toMatchObject(BOS)
  })

  it('var olan siparişin kategorisi "Etkin madde" yapılırsa alınmaz, uyarılır; satırın öteki değişiklikleri alınır (E 23)', async () => {
    const r = await okunan(uygulanamazliProje(), (d) => {
      d.siparis('ted:s1', 'Kategori').value = 'etkin madde'
      d.siparis('ted:s1', 'Lot').value = 'L-9'
    })
    expect(r.degisenler.map((x) => [x.yol, x.deger])).toEqual([['tedarik/satirlar/s1/lot', 'L-9']])
    expect(metinler(r)).toEqual(['Reaktif R · Kategori: Etkin madde siparişi programda Etkin Madde sekmesinden eklenir.'])
  })

  it('proje türü listeden seçilebilir ya da başka bir tür yazılabilir', async () => {
    for (const tur of ['Lansman', 'Kullanıcının türü']) expect(kisa(await okunan(ekliProje(), (d) => { d.alan('Tür').value = tur }))).toEqual([['Tür', tur]])
  })

  it('yeni etkin madde siparişi: malzeme boşsa ve tek etkin madde varsa ona; adı Excel\'de değiştirilen etkin maddeye yeni adıyla da', async () => {
    const r = await okunan(uygulanamazliProje(), (d) => {
      d.alan('API adı').value = 'Uydurma alfa'
      const [a, b] = [d.yeniSiparisSatiri(0), d.yeniSiparisSatiri(1)]
      for (const s of [a, b]) s('Kategori').value = 'ETKİN MADDE'
      a('Lot').value = 'L-1'
      b('Malzeme / madde').value = 'uydurma ALFA'
      b('Açıklama').value = 'Üretici A Farma'
    })
    expect(r.yeniSatirlar.map((y) => [y.tablo, y.etkinMadde, y.uretici, degerleri(y)])).toEqual([['lot', 'e1', null, { lot: 'L-1' }], ['lot', 'e1', 'Üretici A Farma', {}]])
  })

  it('Proje Kartı\'na sütun eklenmişse yalnızca o sayfa okunmaz; programda yeri olmayan yazılar uyarılır', async () => {
    const r = await okunan(uygulanamazliProje(), (d) => {
      const ws = d.sayfa(KART)
      for (let i = 1; i <= ws.rowCount; i++) { const h = ws.getCell(i, 51); if (h.value !== null && !h.isMerged) { ws.getCell(i, 52).value = h.value; h.value = null } }
      d.gorev('4', 'Açıklama').value = 'Uydurma'
      d.sayfa(TEDARIK).getCell(d.satir(TEDARIK, 'ted:s0'), 14).value = 'kenar notu'
    })
    expect(kisa(r)).toEqual([['Görev 4 · Referans ürün siparişi · Açıklama', 'Uydurma']])
    expect(metinler(r)).toEqual(['Proje Kartı sayfasına sütun eklenmiş ya da silinmiş, sayfa okunmadı.', expect.stringMatching(/^Tedarik · \d+\. satır: "kenar notu" yazısının programda yeri yok, alınmadı\.$/)])
    const kart = await okunan(uygulanamazliProje(), (d) => {
      const ws = d.sayfa(KART)
      ws.getCell(d.satir(KART, 'lot:e1/m1/l1'), 51).value = 'lot:e1/m1/l1'
      ws.getCell(ws.rowCount + 3, 5).value = 'Sayfanın altına yazılan not'
    })
    expect(metinler(kart)).toEqual([expect.stringMatching(/^Proje Kartı · \d+\. satır: "Sayfanın altına yazılan not" yazısının programda yeri yok, alınmadı\.$/)])
  })

  it('başlığı değiştirilmiş sütun yerinden tanınır; silinen sütunun bilgileri değişmemiş sayılır', async () => {
    const r = await okunan(uygulanamazliProje(), (d) => { d.gorev('4', 'Süre (gün)').value = 40; const h = d.hucre(GOREVLER, 'baslik:gorevler', 'Süre (gün)'); h.value = 'Kaç gün' })
    expect([kisa(r).map((x) => x[1]), metinler(r)]).toEqual([[40], []])
    const s = await okunan(uygulanamazliProje(), (d) => {
      const ws = d.sayfa(TEDARIK)
      const c = d.sutun(TEDARIK, 'Lot')
      for (let i = d.satir(TEDARIK, 'baslik:tedarik'); i <= ws.rowCount; i++) for (let x = c; x <= 12; x++) { const [a, b] = [ws.getCell(i, x), ws.getCell(i, x + 1)]; a.value = b.formula ? { formula: b.formula, result: b.result as string } : b.value; a.numFmt = b.numFmt }
    })
    expect([s.degisenler, s.silinenler, metinler(s)]).toEqual([[], [], ['Tedarik · "Lot" sütunu bulunamadı, okunmadı.']])
  })
})
