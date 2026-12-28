import { useContext, useState } from 'react'
import { BosHal, DokumanAdi, Dugme, ListeGirisi, MetinGirisi, OnayPenceresi, RENKLER, SekmeSatiri, Tablo, TabloKarti, UyariSeridi, zamanYaz, YAZI_BOYUTU, type SatirIslemi, type TabloSutunu } from '@arge/arayuz'
import type { KartDokumani, KartGorevi } from '../../kopru'
import { DokumanEklePenceresi } from './DokumanEklePenceresi'
import { hazirlamaUyarisi, PROJE_GENELI, TUR_EKLENEMEZ, useBulunamayanlar, useDokumanAc } from './dokumanIslemleri'
import { GosterilecekSatir } from './gosterilecekYer'
import type { KartIslemiYap } from './KartTablosu'

// F2-42a: Dokümanlar sekmesi (A4; TASARIM.md "Dokümanlar ve Geçmiş sekmeleri"). En yeni eklenen üstte (veri katmanı
// sıralar); görev ve açıklama tabloda düzenlenir. "Listeden kaldır" yalnızca kaydı çıkarır, dosyaya dokunmaz.
const GRI = { color: RENKLER.yaziIkincil } as const
const SAKLAMA_YAZILARI: Readonly<Record<KartDokumani['saklama'], string>> = { kopya: 'Projeye kopyalandı', bağlantı: 'Ağdaki dosyaya bağlantı' }

export interface DokumanlarSekmesiOzellikleri {
  proje: string
  dokumanlar: readonly KartDokumani[]
  gorevler: readonly KartGorevi[] // numara sırasıyla
  degistir?: KartIslemiYap
}

export function DokumanlarSekmesi({ proje, dokumanlar, gorevler, degistir }: DokumanlarSekmesiOzellikleri) {
  const [ekleme, setEkleme] = useState(false)
  const [kaldirilacak, setKaldirilacak] = useState<string | null>(null)
  const [baglantiUyarisi, setBaglantiUyarisi] = useState<string | null>(null)
  const { ac, uyari } = useDokumanAc(proje)
  const bulunamadi = useBulunamayanlar(proje, dokumanlar)
  const gosterilecek = useContext(GosterilecekSatir)
  const gorevAdlari = new Map(gorevler.map((g) => [g.kimlik, `${g.no} · ${g.ad}`]))
  const sutunlar: TabloSutunu<KartDokumani>[] = [
    { kimlik: 'ad', baslik: 'Doküman', genislik: '30%', satirBasligi: true, hucre: (d) => (
        <>
          <DokumanAdi ad={d.ad} onAc={() => ac(d)} bulunamadi={bulunamadi(d)} />
          {d.yerler.length > 0 && <div style={{ ...GRI, marginTop: 2, fontSize: YAZI_BOYUTU.etiket, overflowWrap: 'anywhere' }}>Bilgiler › {[...new Set(d.yerler)].join(', ')}</div>}
        </>
      ) },
    {
      kimlik: 'gorev',
      baslik: 'Görev',
      genislik: '22%',
      hucre: (d) => (d.gorev === null ? <span style={GRI}>{PROJE_GENELI}</span> : gorevAdlari.get(d.gorev)),
      duzenle: (d, g) => <ListeGirisi {...g} zorunlu deger={gorevAdlari.get(d.gorev ?? '') ?? PROJE_GENELI} secenekler={[PROJE_GENELI, ...gorevAdlari.values()]} />
    },
    { kimlik: 'saklama', baslik: 'Saklama', genislik: '16%', hucre: (d) => SAKLAMA_YAZILARI[d.saklama] },
    { kimlik: 'eklenme', baslik: 'Eklenme tarihi', genislik: '11%', hucre: (d) => zamanYaz(d.eklenmeTarihi).split(' ')[0] },
    { kimlik: 'aciklama', baslik: 'Açıklama', hucre: (d) => d.aciklama ?? <span style={GRI}>—</span>, duzenle: (d, g) => <MetinGirisi {...g} deger={d.aciklama ?? ''} /> }
  ]
  const duzenlendi = (dokuman: string, sutun: string, deger: unknown): void => {
    if (sutun === 'aciklama') return void degistir?.({ tur: 'dokumanAlani', dokuman, alan: 'aciklama', deger: String(deger) || null })
    const gorev = [...gorevAdlari].find(([, ad]) => ad === deger)?.[0] ?? null
    void degistir?.({ tur: 'dokumanAlani', dokuman, alan: 'gorev', deger: gorev })
  }
  const baglantiyiDegistir = async (dokuman: string): Promise<void> => {
    setBaglantiUyarisi(null)
    const secilen = await window.arge.dosyaSec()
    if (secilen === null) return
    if (secilen.eklenemez) return setBaglantiUyarisi(TUR_EKLENEMEZ)
    const s = await window.arge.dokumanHazirla({ kimlik: proje, kaynak: secilen.yol, saklama: 'bağlantı' })
    if (s.durum === 'hazır') void degistir?.({ tur: 'dokumanBaglantisi', dokuman, ad: s.dosya.ad, yol: s.dosya.yol })
    else if (s.durum !== 'vazgeçildi') setBaglantiUyarisi(s.durum === 'eklenemez' ? hazirlamaUyarisi(s) : 'Bağlantı değiştirilemedi; ağ klasörüne yazılamıyor.')
  }
  const menude = (dokuman: string, islem: SatirIslemi): void => {
    if (islem === 'ac') ac(dokumanlar.find((d) => d.kimlik === dokuman)!)
    else if (islem === 'baglantiyiDegistir') void baglantiyiDegistir(dokuman)
    else setKaldirilacak(dokuman)
  }
  const kaldirilan = dokumanlar.find((d) => d.kimlik === kaldirilacak)
  const ekleDugmesi = (ana: boolean) =>
    degistir && (
      <Dugme tur={ana ? 'ana' : undefined} onTikla={() => setEkleme(true)}>
        + Doküman ekle
      </Dugme>
    )
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {[uyari, baglantiUyarisi].map((u, i) => u !== null && <UyariSeridi key={i} tur="uyari">{u}</UyariSeridi>)}
      {dokumanlar.length === 0 ? (
        <BosHal baslik="Henüz doküman yok" aciklama="Doküman eklemek zorunlu değildir.">
          {ekleDugmesi(false)}
        </BosHal>
      ) : (
        <>
          <SekmeSatiri aciklama={`${dokumanlar.length} doküman · adına tıklayınca açılır · görev ve açıklama tabloda değiştirilir`}>{ekleDugmesi(true)}</SekmeSatiri>
          <TabloKarti>
            <Tablo<KartDokumani>
              sik
              ad="Dokümanlar"
              enAzGenislik={980}
              sutunlar={sutunlar}
              satirlar={dokumanlar}
              satirKimligi={(d) => d.kimlik}
              onDuzenle={degistir && duzenlendi}
              gosterilecekSatir={gosterilecek}
              satirMenusu={{
                islemler: (k) => (degistir === undefined ? ['ac'] : dokumanlar.find((d) => d.kimlik === k)?.saklama === 'bağlantı' ? ['ac', 'baglantiyiDegistir', 'listedenKaldir'] : ['ac', 'listedenKaldir']),
                onSec: menude
              }}
            />
          </TabloKarti>
        </>
      )}
      {ekleme && <DokumanEklePenceresi proje={proje} gorevler={gorevler} gorev={null} yap={degistir} onKapat={() => setEkleme(false)} />}
      {kaldirilan !== undefined && (
        <OnayPenceresi
          baslik="Doküman listeden kaldırılsın mı?"
          onayAdi="Listeden kaldır"
          onayKapali={degistir === undefined}
          onOnay={() => {
            setKaldirilacak(null)
            void degistir?.({ tur: 'dokumanKaldir', dokuman: kaldirilan.kimlik })
          }}
          onVazgec={() => setKaldirilacak(null)}
        >
          {kaldirilan.yerler.length > 0 && `Bu doküman ${kaldirilan.yerler.length} alanda kullanılıyor. `}"{kaldirilan.ad}" yalnızca listeden çıkar. {kaldirilan.saklama === 'kopya' ? 'Dosyanın kopyası proje klasöründe kalır.' : 'Ağdaki asıl dosyaya dokunulmaz.'}
        </OnayPenceresi>
      )}
    </div>
  )
}
