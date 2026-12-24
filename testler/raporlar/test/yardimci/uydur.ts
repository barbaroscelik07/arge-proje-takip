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

  // Patent tabloları (Hammadde ve Bitmiş ürün). Başlık satırında sütun başlıkları da var.
  const patent = (satir: number, bolum: string, ad: string, talep: Date, cevap: Date | null, durum: string) => {
    baslik(u, `A${satir}`, bolum)
    ;['Talep Edildiği Tarih', 'Cevaplanma Tarihi', 'İncelenme Durumu'].forEach((h, i) => baslik(u, `${'BCD'[i]}${satir}`, h))
    baslik(u, `A${satir + 1}`, ad)
    tarihHucresi(u, `B${satir + 1}`, talep)
    if (cevap) tarihHucresi(u, `C${satir + 1}`, cevap)
    baslik(u, `D${satir + 1}`, durum)
  }
  patent(11, 'HAMMADDE PATENT BİLGİLERİ', 'Patent A', new Date(2025, 8, 10), new Date(2025, 9, 1), 'İncelendi')
  patent(14, 'BİTMİŞ ÜRÜN PATENT BİLGİLERİ', 'Bitmiş patent B', new Date(2025, 8, 11), null, 'Cevap bekleniyor')

  // DMF tablosu: Kaynağı = üretici, Versiyon No, Geliş tarihi, Durum / Açıklama (başlıksız F sütunu da var)
  baslik(u, 'A17', 'DMF BİLGİLERİ')
  ;['Kaynağı', 'Versiyon No', 'Geliş Tarihi', 'Durum / Açıklama'].forEach((h, i) => baslik(u, `${'BCDE'[i]}18`, h))
  baslik(u, 'G18', 'Teklif No')
  baslik(u, 'A19', 'DMF'); baslik(u, 'B19', 'Üretici A'); baslik(u, 'C19', 'DMF-UYDURMA-001')
  tarihHucresi(u, 'D19', new Date(2026, 5, 26)); baslik(u, 'E19', 'CEP 2024-05, Teklif No: 123'); baslik(u, 'G19', 'T-1')
  baslik(u, 'A20', 'DMF'); baslik(u, 'B20', 'Üretici B'); baslik(u, 'C20', 'U.Y')
  tarihHucresi(u, 'D20', new Date(2026, 6, 17))
  baslik(u, 'A21', 'DMF'); baslik(u, 'C21', 'DMF-UYDURMA-002'); baslik(u, 'E21', 'Başka bir not')

  baslik(u, 'A23', 'REFERANS ÜRÜN BİLGİLERİ')
  ;['Referans Ürün Adı', 'Sipariş Tarihi', 'Geliş Tarihi'].forEach((h, i) => baslik(u, `${'BCD'[i]}24`, h))
  baslik(u, 'B25', 'Referans Ürün A')
  tarihHucresi(u, 'D25', new Date(2025, 9, 1))

  // Hammadde kaynak araştırması: Ürün Adı, Menşei, API Kaynak, Durum / Açıklama
  baslik(u, 'A27', 'HAMMADDE KAYNAK ARAŞTIRMASI')
  ;['Ürün Adı', 'Menşei', 'API Kaynak', 'Durum / Açıklama'].forEach((h, i) => baslik(u, `${'ABCD'[i]}28`, h))
  baslik(u, 'A29', 'Kaynak ürün'); baslik(u, 'B29', 'Ülke Z'); baslik(u, 'C29', 'Üretici A'); baslik(u, 'D29', 'Görüşülüyor')

  // Malzeme listesi iki kopya halinde (örnekte olduğu gibi); bir üreticinin Batch satırı da var.
  const malzeme = (satir: number, batch: boolean) => {
    baslik(u, `A${satir}`, 'API HAMMADDE / REFERANS STANDART / KOLON / REAKTİF / İMPÜRİTE SİPARİŞLERİ')
    ;['Malzeme / Madde Adı', 'Sipariş Tarihi', 'Geliş Tarihi'].forEach((h, i) => baslik(u, `${'BCD'[i]}${satir + 1}`, h))
    const kalemler: Array<[string, Date | null, Date | null]> = [
      ['Impürite A', new Date(2025, 9, 21), new Date(2025, 11, 10)],
      ['WS standart B', null, new Date(2025, 10, 3)],
      ['Kolon C18 150x4.6mm 3 µm', new Date(2025, 10, 4), null]
    ]
    kalemler.forEach(([ad, sip, gel], i) => {
      baslik(u, `B${satir + 2 + i}`, ad)
      if (sip) tarihHucresi(u, `C${satir + 2 + i}`, sip)
      if (gel) tarihHucresi(u, `D${satir + 2 + i}`, gel)
    })
    let sonraki = satir + 2 + kalemler.length
    if (batch) {
      baslik(u, `A${sonraki}`, 'ÜRETİCİ A')
      baslik(u, `E${sonraki}`, 'Batch:')
      baslik(u, `F${sonraki}`, 'LOT-UYDURMA-1')
      baslik(u, `G${sonraki}`, 'SKT.:')
      tarihHucresi(u, `H${sonraki}`, new Date(2028, 2, 1))
      sonraki++
    }
    return sonraki
  }
  let sonraki = malzeme(31, true)
  if (s.ikiKopya ?? true) malzeme(sonraki + 1, false)

  const surec = kitap.addWorksheet('Süreç Takibi')
  baslik(surec, 'A1', 'SÜREÇ TAKİBİ – ZAMAN ÇİZELGESİ (GANTT)')
  baslik(surec, 'A2', 'Proje Başlangıç Tarihi')
  surec.getCell('B2').value = { formula: "'Ürün Bilgisi'!$B$9", result: new Date(2026, 0, 5) }
  surec.getCell('B2').numFmt = 'dd.mm.yyyy'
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
    surec.getCell(`L${r}`).value = { formula: `IF(K${r}>=1,"Tamamlandı","Devam Ediyor")`, result: g?.yuzde === 1 ? 'Tamamlandı' : 'Devam Ediyor' }
  }
  // Süre hatalı olduğunda planlanan tarih zinciri boş kalır; 0 değerli tarih tek başına boş sayılır.
  surec.getCell('H9').value = new Date(2026, 3, 27)
  // Mesajı açıklamaya bırak (yüzde ile birlikte): bir satırda not
  surec.getCell('M9').value = 'Sadece bir analiz kaldı'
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
  }
  await kitap.xlsx.writeFile(yol)
}

// Her çağrı için ayrı geçici klasör; test sonunda temizlenmeli.
export async function geciciKlasor(): Promise<{ yol: string; temizle: () => Promise<void> }> {
  const yol = await mkdtemp(join(tmpdir(), 'arge-raporlar-'))
  return { yol, temizle: () => rm(yol, { recursive: true, force: true }) }
}
