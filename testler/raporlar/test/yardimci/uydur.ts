// Testler için uydurma Timeline ve durum dosyaları üretir. Örnek dosyalardan kopya alınmaz: bütün ad, tarih ve
// sayılar burada uydurulur. Dosyalar her testte geçici bir klasöre yazılır.
import ExcelJS from 'exceljs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export interface UydurSecenek {
  // Timeline'da Ürün Adı boş mu (örnekte boştur). Varsayılan: boş.
  urunAdiVar?: boolean
  // Malzeme listesinin iki kopyası (örnekte vardır). Varsayılan: true.
  ikiKopya?: boolean
  // Planlanan süre formülü kırık mı (#REF!). Varsayılan: true.
  kirikSure?: boolean
  // Durum dosyasında kaç proje sayfası olsun. Varsayılan: 1.
  durumSayfaSayisi?: number
  // Formda yeri olmayan bilgiler: ek etiket, ek sütun, ek bölüm, elle yazılmış hesap hücreleri, ek sayfa. Varsayılan: false.
  fazlalik?: boolean
  // Dosya yazılmadan önce kitapta son değişiklik (gerçek dosyalarda görülen düzenler için).
  duzenle?: (kitap: ExcelJS.Workbook) => void
}

// 1–30 süreç adları TASARIM.md "32 varsayılan görev" tablosundaki adlardır (süreç adları, ürün verisi değil).
export const SUREC_ADLARI: string[] = [
  'Etkin madde patent incelemesi', 'DMF incelemesi ve Etkin madde siparişi', 'Kolon-reaktif-standart-impürite siparişi',
  'Referans ürün siparişi', 'Hammadde analizleri', 'Deneme üretimleri ve analizleri', 'Analitik metot geliştirme çalışmaları',
  'Scale-up üretimi', 'Scale-up üretimi analizleri', 'Analitik metot validasyon çalışmaları', 'Stabilite takibi (3-12 ay)',
  'Patent değerlendirmesi', 'Pilot BE numunesi üretimi', 'Pilot BE numunesi analizleri & MB analizi', 'Pilot BE çalışması',
  'Stabilite takibi başlatılması', 'Pivotal BE çalışması', 'Optimizasyon deneme üretimleri', 'Optimizasyon deneme analizleri',
  'Stabilite 6. ay analizleri', 'İlgili dokümanlarının hazırlanması ve Ruhsat departmanına iletilmesi',
  'Analitik metot transfer çalışmaları (KKL\'ye)', 'İlgili dosyaların üretim, KG ve KKL\'ye iletilmesi', 'Bakanlık başvurusu',
  'Zımba/Blister/Dolum kalıp mevcut durumu ve sipariş durumunun takibi',
  'Hammadde mevcut stok durumu ve sipariş durumunun takibi', 'Ambalaj malzemesi mevcut durumu ve sipariş durumunun takibi',
  'Lansman üretimlerine eşlik edilmesi', 'Yönetim onayı / Go-No Go değerlendirmesi', 'Proje kapanışı ve son değerlendirme raporu'
]

const baslik = (ws: ExcelJS.Worksheet, adres: string, metin: string) => {
  ws.getCell(adres).value = metin
}

const tarihHucresi = (ws: ExcelJS.Worksheet, adres: string, tarih: Date | number | null) => {
  const c = ws.getCell(adres)
  c.value = tarih
  c.numFmt = 'dd.mm.yyyy'
}

// Timeline dosyası: "Ürün Bilgisi" ve "Süreç Takibi" sayfaları.
export async function timelineYaz(yol: string, s: UydurSecenek = {}): Promise<void> {
  const ikiKopya = s.ikiKopya ?? true
  const kirik = s.kirikSure ?? true
  const kitap = new ExcelJS.Workbook()

  const u = kitap.addWorksheet('Ürün Bilgisi')
  baslik(u, 'A1', '[ÜRÜN ADI] – ÜRÜN / PROJE BİLGİ FORMU')
  baslik(u, 'A3', 'GENEL PROJE BİLGİLERİ')
  const genel: Array<[string, string | Date | null]> = [
    ['Ürün Adı', s.urunAdiVar ? 'Örnek Ürün A' : null],
    ['Proje Kodu', 'P-UYDURMA-01'],
    ['Etkin Madde', 'Örnek Etken A'],
    ['Doz / Farmasötik Form', '10 mg film kaplı tablet'],
    ['Proje Sorumlusu', 'Kişi A; Kişi B'],
    ['Proje Başlangıç Tarihi', new Date(2026, 0, 5)]
  ]
  genel.forEach(([etiket, deger], i) => {
    baslik(u, `A${4 + i}`, etiket)
    if (deger instanceof Date) tarihHucresi(u, `B${4 + i}`, deger)
    else if (deger !== null) u.getCell(`B${4 + i}`).value = deger
  })

  // Patent tabloları (Hammadde ve Bitmiş ürün). Başlık satırında sütun başlıkları da var; başlık iki satıra birleşiktir.
  const patent = (satir: number, bolum: string, ad: string, talep: Date, cevap: Date | null, durum: string) => {
    baslik(u, `A${satir}`, bolum)
    u.mergeCells(`A${satir}:A${satir + 1}`)
    ;['Talep Edildiği Tarih', 'Cevaplanma Tarihi', 'İncelenme Durumu'].forEach((h, i) => baslik(u, `${'BCD'[i]}${satir}`, h))
    baslik(u, `A${satir + 2}`, ad)
    tarihHucresi(u, `B${satir + 2}`, talep)
    if (cevap) tarihHucresi(u, `C${satir + 2}`, cevap)
    baslik(u, `D${satir + 2}`, durum)
  }
  patent(11, 'HAMMADDE PATENT BİLGİLERİ', 'Patent A', new Date(2025, 8, 10), new Date(2025, 9, 1), 'İncelendi')
  patent(14, 'BİTMİŞ ÜRÜN PATENT BİLGİLERİ', 'Bitmiş patent B', new Date(2025, 8, 11), null, 'Cevap bekleniyor')

  // Hammadde kaynak araştırması: Ürün Adı, Hammadde Adı, API Kaynak, Durum / Açıklama
  baslik(u, 'A17', 'HAMMADDE KAYNAK ARAŞTIRMASI')
  ;['Ürün Adı', 'Hammadde Adı', 'API Kaynak', 'Durum / Açıklama'].forEach((h, i) => baslik(u, `${'ABCD'[i]}18`, h))
  ;['Kaynak ürün', 'Örnek Etken A', 'Üretici A', 'Görüşülüyor'].forEach((h, i) => baslik(u, `${'ABCD'[i]}19`, h))
  ;['Kaynak ürün 2', 'Başka hammadde', 'Üretici D'].forEach((h, i) => baslik(u, `${'ABC'[i]}20`, h))

  // DMF tablosu: Kaynağı = üretici, Versiyon No, Geliş tarihi, Durum / Açıklama ve başlıksız G sütunu
  baslik(u, 'A23', 'DMF BİLGİLERİ')
  ;['Kaynağı', 'Versiyon No', 'Geliş Tarihi', 'Durum / Açıklama'].forEach((h, i) => baslik(u, `${'BCDE'[i]}24`, h))
  baslik(u, 'A25', 'DMF'); baslik(u, 'B25', 'Üretici A'); baslik(u, 'C25', 'DMF-UYDURMA-001')
  tarihHucresi(u, 'D25', new Date(2026, 5, 26)); baslik(u, 'E25', 'CEP 2024-05, Teklif No: 123'); baslik(u, 'G25', 'T-1')
  baslik(u, 'A26', 'DMF'); baslik(u, 'B26', 'Üretici B'); baslik(u, 'C26', 'U.Y')
  tarihHucresi(u, 'D26', new Date(2026, 6, 17))
  baslik(u, 'A27', 'DMF'); baslik(u, 'C27', 'DMF-UYDURMA-002'); baslik(u, 'E27', 'Başka bir not')

  baslik(u, 'A33', 'REFERANS ÜRÜN BİLGİLERİ')
  ;['Referans Ürün Adı', 'Son Kullanım Tarihi', 'Sipariş Tarihi', 'Geliş Tarihi', 'Açıklama'].forEach((h, i) => baslik(u, `${'ABCDE'[i]}34`, h))
  baslik(u, 'A35', 'Referans Ürün A'); baslik(u, 'B35', '07.2028')
  tarihHucresi(u, 'D35', new Date(2025, 9, 1)); baslik(u, 'E35', 'Yurt dışından')

  // Malzeme listesi iki kopya halinde: ilkinde yalnızca ad ve açıklama, ikincisinde miktar ve tarihler de var.
  const kalemler: Array<{ ad: string; miktar?: string; sip?: Date; gel?: Date; not1?: string; not2?: string }> = [
    { ad: 'Uydurma Impurity A', miktar: '25 mg', sip: new Date(2025, 8, 21), gel: new Date(2025, 11, 10) },
    { ad: 'WS standart B', gel: new Date(2025, 10, 3), not1: 'Eski not', not2: 'Yeni not' },
    { ad: 'KOLON MARKASI', miktar: '1' },
    { ad: 'Marka 150 mm 4,6 mm 3 µm', sip: new Date(2025, 10, 4) }
  ]
  baslik(u, 'A37', 'API HAMMADDE / REFERANS STANDART / KOLON / REAKTİF / İMPÜRİTE SİPARİŞLERİ')
  baslik(u, 'A38', 'Malzeme / Madde Adı'); baslik(u, 'E38', 'Durum / Açıklama')
  let r = 39
  for (const k of kalemler) {
    baslik(u, `A${r}`, k.ad)
    if (k.not1) baslik(u, `E${r}`, k.not1)
    u.mergeCells(`E${r}:H${r}`)
    r++
  }
  // Lot satırları: kendi üreticisi olan, üreticisi üstteki satırda yazan ve Batch / SKT'si boş olan
  const lot = (uretici: string | null, batch: string | null, skt: Date | string | null) => {
    if (uretici) baslik(u, `A${r}`, uretici)
    baslik(u, `E${r}`, 'Batch:'); if (batch) baslik(u, `F${r}`, batch)
    baslik(u, `G${r}`, 'SKT.:')
    if (skt instanceof Date) tarihHucresi(u, `H${r}`, skt)
    else if (skt) baslik(u, `H${r}`, skt)
    r++
  }
  lot('ÜRETİCİ A', 'LOT-UYDURMA-1', new Date(2028, 2, 1))
  baslik(u, `A${r++}`, 'Üretici C')
  lot(null, 'LOT-UYDURMA-9', '05.2029')
  lot('ÜRETİCİ E', null, null)
  if (ikiKopya) {
    baslik(u, `A${r++}`, 'ÜRÜN / REFERANS STANDART / KOLON / REAKTİF / İMPÜRİTE SİPARİŞLERİ')
    ;['Malzeme / Madde Adı', 'Miktar', 'Sipariş Tarihi', 'Geliş Tarihi', 'Durum / Açıklama'].forEach((h, i) => baslik(u, `${'ABCDE'[i]}${r}`, h))
    r++
    for (const k of kalemler) {
      baslik(u, `A${r}`, k.ad)
      if (k.miktar) baslik(u, `B${r}`, k.miktar)
      if (k.sip) tarihHucresi(u, `C${r}`, k.sip)
      if (k.gel) tarihHucresi(u, `D${r}`, k.gel)
      if (k.not2) baslik(u, `E${r}`, k.not2)
      r++
    }
  }
  if (s.fazlalik) {
    baslik(u, 'A2', 'Formun üstüne yazılmış not')
    baslik(u, 'A10', 'Raf Ömrü'); baslik(u, 'B10', '24 ay'); baslik(u, 'D10', 'Sağdaki not')
    baslik(u, 'F19', 'Kaynak ek sütunu'); baslik(u, 'I35', 'Uzak hücre')
    baslik(u, 'B28', 'Üretici A'); baslik(u, 'C28', 'DMF-UYDURMA-003'); tarihHucresi(u, 'D28', new Date(2026, 7, 9)); baslik(u, 'E28', 'CEP uydurma 2')
    baslik(u, `A${r}`, 'Tarihi yazıyla kalem'); baslik(u, `B${r}`, 'birkaç'); baslik(u, `C${r}`, 'Mart sonu'); r++
    baslik(u, `B${r++}`, '3 kutu')
    baslik(u, 'A30', 'EK BÖLÜM'); baslik(u, 'A31', 'Ek etiket'); u.getCell('B31').value = 42
  }

  const surec = kitap.addWorksheet('Süreç Takibi')
  baslik(surec, 'A1', 'SÜREÇ TAKİBİ – ZAMAN ÇİZELGESİ (GANTT)')
  baslik(surec, 'A2', 'Proje Başlangıç Tarihi')
  surec.getCell('B2').value = { formula: "'Ürün Bilgisi'!$B$9", result: new Date(2026, 0, 5) }
  surec.getCell('B2').numFmt = 'dd.mm.yyyy'
  baslik(surec, 'D2', 'Hedef Bitiş Tarihi')
  surec.getCell('E2').value = { formula: 'MAX(F5:F34)', result: new Date(2027, 5, 30) }
  surec.getCell('E2').numFmt = 'dd.mm.yyyy'
  baslik(surec, 'G2', 'Genel Tamamlanma %'); surec.getCell('H2').value = { formula: 'IFERROR(AVERAGE(K5:K32),0)', result: 0.1 }
  baslik(surec, 'J2', 'Bugün'); surec.getCell('K2').value = { formula: 'TODAY()', result: new Date(2026, 11, 11) }
  baslik(surec, 'S2', 'Planlanan'); baslik(surec, 'V2', 'Gerçekleşen')
  baslik(surec, 'A3', 'Not: Planlanan tarihler varsayılan olarak adımların sıralı ilerlediği kabulüyle hesaplanır.')
  surec.getCell('N4').value = { formula: 'EDATE($B$2,0)', result: new Date(2026, 0, 5) }
  baslik(surec, 'A4', 'No')
  ;['Süreç Adı', 'Sorumlu', 'Planlanan\nBaşlangıç', 'Planlanan\nSüre (gün)', 'Planlanan\nBitiş', 'Gerçekleşen\nBaşlangıç',
    'Gerçekleşen\nBitiş', 'Gerçekleşen\nSüre (gün)', 'Sapma\n(gün)', 'Tamamlanma\n%', 'Durum', 'Açıklama / Not'].forEach((h, i) => {
    baslik(surec, `${String.fromCharCode(66 + i)}4`, h)
  })

  // Gerçekleşen tarihler ve yüzde: 1–30 satırlar için uydurma örnek değerler
  const gercek: Record<number, { bas?: Date; bit?: Date; yuzde: number }> = {
    3: { bas: new Date(2025, 11, 10), bit: new Date(2026, 3, 27), yuzde: 1 },
    4: { bit: new Date(2026, 3, 16), yuzde: 0 },
    5: { bas: new Date(2026, 3, 21), bit: new Date(2026, 3, 27), yuzde: 0.9 },
    6: { bas: new Date(2026, 3, 21), yuzde: 0 },
    7: { bas: new Date(2026, 9, 1), yuzde: 0.75 },
    10: { bas: new Date(2026, 3, 21), bit: new Date(2026, 4, 2), yuzde: 0 }
  }

  for (let n = 1; n <= 30; n++) {
    const r = 4 + n
    surec.getCell(`A${r}`).value = n
    surec.getCell(`B${r}`).value = SUREC_ADLARI[n - 1]
    // D: planlanan başlangıç (önceki bitiş + 1); 0 gösteren ilk değer boş sayılır
    if (n === 1) {
      surec.getCell(`D${r}`).value = { formula: '$B$2', result: new Date(2026, 0, 5) }
    } else {
      surec.getCell(`D${r}`).value = { formula: `IF(F${r - 1}<>"",F${r - 1}+1,"")`, result: '' }
    }
    surec.getCell(`D${r}`).numFmt = 'dd.mm.yyyy'
    surec.getCell(`E${r}`).value = kirik
      ? { formula: `IFERROR(INDEX(#REF!,MATCH($B${r},#REF!,0)),"")`, result: '#REF!' }
      : { formula: `IFERROR(INDEX(#REF!,MATCH($B${r},#REF!,0)),"")`, result: '' }
    surec.getCell(`F${r}`).value = { formula: `IF(AND(D${r}<>"",E${r}<>""),D${r}+E${r}-1,"")`, result: '' }
    surec.getCell(`F${r}`).numFmt = 'dd.mm.yyyy'
    const g = gercek[n]
    if (g?.bas) { surec.getCell(`G${r}`).value = g.bas; surec.getCell(`G${r}`).numFmt = 'dd.mm.yyyy' }
    if (g?.bit) { surec.getCell(`H${r}`).value = g.bit; surec.getCell(`H${r}`).numFmt = 'dd.mm.yyyy' }
    surec.getCell(`K${r}`).value = g?.yuzde ?? 0
    surec.getCell(`K${r}`).numFmt = '0%'
    surec.getCell(`L${r}`).value = { formula: `IF(K${r}>=1,"Tamamlandı","Devam Ediyor")`, result: g?.yuzde === 1 ? 'Tamamlandı' : 'Devam Ediyor' }
  }
  // Süre hatalı olduğunda planlanan tarih zinciri boş kalır; 0 değerli tarih tek başına boş sayılır.
  surec.getCell('H9').value = new Date(2026, 3, 27)
  // Mesajı açıklamaya bırak (yüzde ile birlikte): bir satırda not
  surec.getCell('M9').value = 'Sadece bir analiz kaldı'
  if (s.fazlalik) {
    surec.getCell('J6').value = 12 // elle yazılmış sapma
    surec.getCell('L7').value = 'Beklemede'
    surec.getCell('G8').value = 'Nisan ortası'
    surec.getCell('C9').value = 'Kişi A, Kişi B'
    surec.getCell('O9').value = 'Gantt notu'
    surec.getCell('K11').value = 'yarısı'
    surec.getCell('B35').value = 'Şablonda olmayan iş'
    surec.getCell('A37').value = 'Tablonun altındaki not'
    kitap.addWorksheet('Ek sayfa').getCell('B2').value = 'Ek sayfadaki bilgi'
  }
  s.duzenle?.(kitap)
  await kitap.xlsx.writeFile(yol)
}

// durum dosyası: her sayfa bir proje (aynı düzen). Varsayılan tek sayfa.
export async function durumYaz(yol: string, s: UydurSecenek = {}): Promise<void> {
  const kitap = new ExcelJS.Workbook()
  const adet = s.durumSayfaSayisi ?? 1
  for (let k = 0; k < adet; k++) {
    const ws = kitap.addWorksheet(`Ürün ${String.fromCharCode(65 + k)}`)
    baslik(ws, 'A1', `Etken ${String.fromCharCode(65 + k)}`)
    ws.mergeCells('A1:J1')
    const satirlar: Array<[string, string | null, string | null]> = [
      ['Etken Adı', `Örnek Etken ${String.fromCharCode(65 + k)}`, 'Etken Formu (Tuz / Hidrat / Polimorf)'],
      ['Referans Ürünler', 'Referans Ürün A', 'Referans Ürünlerin Durumu'],
      ['Üretim Yöntemi', 'Yöntem metni', 'GRLS Menşeileri'],
      ['BCS', 'Sınıf II', 'Format Bilgileri'],
    ]
    satirlar.forEach(([etiket, deger, sag], i) => {
      const r = 2 + i
      baslik(ws, `A${r}`, etiket)
      ws.mergeCells(`A${r}:B${r}`)
      if (deger) { baslik(ws, `C${r}`, deger); ws.mergeCells(`C${r}:E${r}`) }
      if (sag) { baslik(ws, `F${r}`, sag); ws.mergeCells(`F${r}:G${r}`) }
    })
    baslik(ws, 'A6', 'Etken Sipariş Durumu'); ws.mergeCells('A6:B6')
    baslik(ws, 'C6', 'Sipariş edildi'); ws.mergeCells('C6:J6')
    baslik(ws, 'A7', 'PSD Hedefi'); ws.mergeCells('A7:B7')
    baslik(ws, 'C7', '[PSD hedef değeri]'); ws.mergeCells('C7:J7')
    baslik(ws, 'A8', 'Patent Bilgileri'); ws.mergeCells('A8:B8')
    baslik(ws, 'C8', 'Patent notu'); ws.mergeCells('C8:J8')
    ;['#', 'Etken', 'Etken Menşei / Üretici', 'Lot No / Geliş Bilgisi', 'Gelen Miktar', 'PSD D10 (µm)', 'PSD D50 (µm)', 'PSD D90 (µm)', 'SKT', 'PSD / Kalite Değerlendirme Notu']
      .forEach((h, i) => baslik(ws, `${String.fromCharCode(65 + i)}9`, h))
    for (let i = 1; i <= 8; i++) {
      ws.getCell(`A${9 + i}`).value = i
      if (i <= 2) {
        ws.getCell(`B${9 + i}`).value = `Örnek Etken ${String.fromCharCode(65 + k)}`
        ws.getCell(`C${9 + i}`).value = 'Üretici A'
        ws.getCell(`D${9 + i}`).value = `LOT-UYDURMA-${i}`
        ws.getCell(`E${9 + i}`).value = '2 kg'
        ws.getCell(`F${9 + i}`).value = 5
        ws.getCell(`G${9 + i}`).value = 20
        ws.getCell(`H${9 + i}`).value = 60
        const skt = ws.getCell(`I${9 + i}`)
        skt.value = new Date(2028, 0, 31)
        skt.numFmt = 'dd.mm.yyyy'
      }
    }
    baslik(ws, 'A18', 'Proje Durumu')
    ws.mergeCells('A18:J18')
    ws.mergeCells('A19:J26')
    if (s.fazlalik) {
      ;['Tuz formu', 'Stokta 3 kutu', 'Ülke Z, Ülke T', 'Blister'].forEach((v, i) => { baslik(ws, `H${2 + i}`, v); ws.mergeCells(`H${2 + i}:J${2 + i}`) })
      baslik(ws, 'C7', 'D10 ≤ 5 / D50 20 / D90 60 (lazer)')
      baslik(ws, 'B11', 'Başka etken'); baslik(ws, 'D11', 'LOT-UYDURMA-2 geliş 12.03.2026'); baslik(ws, 'E11', 'yarım varil')
      baslik(ws, 'C12', 'ÜRETİCİ A'); baslik(ws, 'D12', 'LOT-UYDURMA-1'); baslik(ws, 'E12', '7')
      baslik(ws, 'J10', 'Uygun'); baslik(ws, 'K9', 'Saflık'); baslik(ws, 'K10', '%99,8')
      baslik(ws, 'A19', 'Deneme üretimi yapıldı'); baslik(ws, 'A28', 'Sayfanın altındaki not')
    }
  }
  s.duzenle?.(kitap)
  await kitap.xlsx.writeFile(yol)
}

// Her çağrı için ayrı geçici klasör; test sonunda temizlenmeli.
export async function geciciKlasor(): Promise<{ yol: string; temizle: () => Promise<void> }> {
  const yol = await mkdtemp(join(tmpdir(), 'arge-raporlar-'))
  return { yol, temizle: () => rm(yol, { recursive: true, force: true }) }
}
