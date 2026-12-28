import { useState } from 'react'
import { BasitTablo } from './BasitTablo'
import { zamanYaz } from './bicim'
import { DurumEtiketi, type DurumGorunusu } from './DurumEtiketi'
import { TabloKarti } from './KartParcalari'
import { AcilirBolum, OnizlemeKarti } from './Onizleme'
import { SecimDugmesi } from './SecimDugmesi'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

// Proje Raporu'nun Excel'den geri aktarılması (F5-42; TASARIM.md "Proje Raporu'nun Excel'de çalışması ve geri
// aktarılması" 10, 14, 20). Dosyayı okumak, projeyi tanımak ve değişiklikleri bulmak programın işidir. Bırakma kutusu
// DosyaBirakmaKutusu, sorular SoruListesi, uyarılar UyariListesi'dir.

const GRI = { fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil } as const

export type RaporAktarimSonucu = 'programdaVar' | 'programdaYok' | 'baskaKlasor' | 'copte' | 'ayniProje'

const SONUCLAR: Readonly<Record<RaporAktarimSonucu, { gorunus: DurumGorunusu; metin: string }>> = {
  programdaVar: { gorunus: 'suruyor', metin: 'Programda var' },
  programdaYok: { gorunus: 'bekliyor', metin: 'Programda yok' },
  baskaKlasor: { gorunus: 'bekliyor', metin: 'Başka klasörden' },
  copte: { gorunus: 'bekliyor', metin: 'Çöp kutusunda' },
  ayniProje: { gorunus: 'beklemede', metin: 'Aynı proje' }
}

export type RaporAktarimIslemi = 'aktar' | 'yeni' | 'atla'

const ISLEM_ADLARI: Readonly<Record<RaporAktarimIslemi, string>> = { aktar: 'Değişenleri aktar', yeni: 'Yeni proje oluştur', atla: 'Atla' }

export interface RaporSatiri {
  kimlik: string
  ad: string
  no: string // ör. "P-0012"
  dosya: string
  // Dosyanın Excel'de son kaydedildiği an (ISO 8601); bilinmiyorsa null.
  sonKayit: string | null
  sonuc: RaporAktarimSonucu
  // Yalnızca 'baskaKlasor': bu adda bir proje programda var.
  ayniAdVar?: boolean
  // islemler boşsa rapor aktarılmaz (çöp kutusundaki proje); islem o zaman 'atla' verilir.
  islem: RaporAktarimIslemi
  islemler: readonly RaporAktarimIslemi[]
}

export interface RaporTablosuOzellikleri {
  satirlar: readonly RaporSatiri[]
  // Aynı projenin raporlarından biri seçilince ötekileri "Atla" yapmak programın işidir.
  onIslem: (satir: string, islem: RaporAktarimIslemi) => void
}

// Dosyalar ekranındaki "Proje Raporları" tablosu; rapor yoksa görünmez.
export function RaporTablosu({ satirlar, onIslem }: RaporTablosuOzellikleri) {
  if (satirlar.length === 0) return null
  return (
    <section aria-label="Proje Raporları" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <h2 style={{ margin: 0, fontSize: YAZI_BOYUTU.bolumBasligi, fontWeight: YAZI_KALINLIGI.yariKalin }}>Proje Raporları</h2>
      <TabloKarti>
        <BasitTablo
          ad="Proje Raporları"
          enAzGenislik={860}
          satirlar={satirlar}
          satirKimligi={(s) => s.kimlik}
          sutunlar={[
            {
              kimlik: 'proje',
              baslik: 'Proje',
              genislik: '28%',
              satirBasligi: true,
              hucre: (s) => (
                <>
                  <div>{s.ad}</div>
                  <div style={{ ...GRI, marginTop: 2, fontWeight: YAZI_KALINLIGI.normal }}>{s.no}</div>
                </>
              )
            },
            {
              kimlik: 'dosya',
              baslik: 'Dosya',
              genislik: '30%',
              hucre: (s) => (
                <>
                  <div>{s.dosya}</div>
                  {s.sonKayit !== null && <div style={{ ...GRI, marginTop: 2 }}>son kayıt {zamanYaz(s.sonKayit)}</div>}
                </>
              )
            },
            {
              kimlik: 'sonuc',
              baslik: 'Sonuç',
              genislik: '22%',
              hucre: (s) => {
                const aciklama = s.sonuc === 'ayniProje' ? 'Bu projenin başka raporu da eklendi.' : s.sonuc === 'baskaKlasor' && s.ayniAdVar ? 'Bu adda bir proje programda var.' : null
                return (
                  <>
                    <DurumEtiketi alcak {...SONUCLAR[s.sonuc]} />
                    {aciklama && <div style={{ ...GRI, marginTop: 4 }}>{aciklama}</div>}
                  </>
                )
              }
            },
            {
              kimlik: 'islem',
              baslik: 'Yapılacak işlem',
              genislik: '20%',
              hucre: (s) =>
                s.islemler.length === 0 ? (
                  <span style={{ color: RENKLER.yaziIkincil }}>Aktarılmaz</span>
                ) : (
                  <SecimDugmesi hucrede ad={`${s.ad}, ${s.dosya}: Yapılacak işlem`} secenekler={s.islemler.map((k) => ({ kimlik: k, ad: ISLEM_ADLARI[k] }))} secili={s.islem} onSec={(k) => onIslem(s.kimlik, k)} />
                )
            }
          ]}
        />
      </TabloKarti>
    </section>
  )
}

// satir: satırın adı, ör. "Görev 5 · Hammadde analizleri"; satırı olmayan alanda alanın adı. Değerler ekranda göründüğü
// gibi yazılır; boş değer '' verilir, "—" görünür.
export type RaporDegisikligi =
  | { kimlik: string; satir: string; sutun?: string; programdaki: string; exceldeki: string }
  // Excel'de eklenen satır: yalnızca dolu bilgileri.
  | { kimlik: string; satir: string; yeni: readonly { ad: string; deger: string }[] }

export interface DegisecekBilgilerOzellikleri {
  // Yalnızca değişikliği olan bölümler, ör. "Görevler". Sorulan hücreler burada verilmez.
  bolumler: readonly { ad: string; degisiklikler: readonly RaporDegisikligi[] }[]
}

const DEGER = { whiteSpace: 'pre-wrap' } as const

// Önizleme › "Değişecek bilgiler (12)": bölümler açık gelir, bütün satırlar görünür. Değişiklik yoksa görünmez.
export function DegisecekBilgiler({ bolumler }: DegisecekBilgilerOzellikleri) {
  const [kapananlar, setKapananlar] = useState<readonly string[]>([])
  const sayi = bolumler.reduce((t, b) => t + b.degisiklikler.length, 0)
  if (sayi === 0) return null
  return (
    <OnizlemeKarti ad="Değişecek bilgiler" sayi={sayi}>
      {bolumler.map((b) => (
        <AcilirBolum
          key={b.ad}
          ad={b.ad}
          ozet={`${b.degisiklikler.length} değişiklik`}
          acik={!kapananlar.includes(b.ad)}
          onAcKapat={() => setKapananlar((k) => (k.includes(b.ad) ? k.filter((x) => x !== b.ad) : [...k, b.ad]))}
        >
          <div style={{ border: `1px solid ${RENKLER.cizgi}`, borderRadius: 10, overflow: 'clip' }}>
            <BasitTablo
              ad={`${b.ad}: değişecek bilgiler`}
              enAzGenislik={560}
              satirlar={b.degisiklikler}
              satirKimligi={(d) => d.kimlik}
              sutunlar={[
                {
                  kimlik: 'yer',
                  baslik: 'Yer',
                  genislik: '36%',
                  satirBasligi: true,
                  hucre: (d) => (
                    <>
                      <div>{d.satir}</div>
                      {'yeni' in d ? (
                        <div style={{ marginTop: 4 }}>
                          <DurumEtiketi alcak gorunus="bekliyor" metin="Yeni satır" />
                        </div>
                      ) : (
                        d.sutun !== undefined && <div style={{ ...GRI, marginTop: 2, fontWeight: YAZI_KALINLIGI.normal }}>{d.sutun}</div>
                      )}
                    </>
                  )
                },
                {
                  kimlik: 'programdaki',
                  baslik: 'Programdaki',
                  genislik: '32%',
                  hucre: (d) => ('yeni' in d || d.programdaki === '' ? '' : <span style={{ ...DEGER, color: RENKLER.yaziIkincil }}>{d.programdaki}</span>)
                },
                {
                  kimlik: 'exceldeki',
                  baslik: "Excel'deki",
                  genislik: '32%',
                  hucre: (d) =>
                    'yeni' in d ? (
                      d.yeni.map((y) => (
                        <div key={y.ad} style={DEGER}>
                          <span style={{ color: RENKLER.yaziIkincil }}>{y.ad}:</span> {y.deger}
                        </div>
                      ))
                    ) : (
                      d.exceldeki === '' ? '' : <span style={DEGER}>{d.exceldeki}</span>
                    )
                }
              ]}
            />
          </div>
        </AcilirBolum>
      ))}
    </OnizlemeKarti>
  )
}
