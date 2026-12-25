import { useEffect, useState } from 'react'
import { AcilirBolum, AktarilacakProjeler, Alan, Dugme, OnayPenceresi, OnizlemeKarti, OnizlemeTablosu, RENKLER, SecimDugmesi, SoruListesi, UyariListesi, UyariSeridi, YAZI_BOYUTU, YAZI_KALINLIGI, YeriOlmayanBilgiler } from '@arge/arayuz'
import type { AktarimCevabi, AktarimOnizlemeProjesi, AktarimSoruYaniti } from '../../kopru'

// F3-20: "Excel'den aktar" › Önizleme (E2). Solda projeler, sağda seçilenin soruları, uyarıları, aktarılacak bilgileri ve
// programda yeri olmayan bilgileri. Açılan projenin soruları bakılmış sayılır; bakılmamış soru varsa "Aktar" sorar.
const TEDARIK = 'Tedarik'

export interface AktarimOnizlemesiOzellikleri {
  projeler: readonly AktarimOnizlemeProjesi[]
  secili: string
  onSec: (kimlik: string) => void
  onCevap: (satir: string, c: AktarimCevabi) => Promise<void>
  duzenlemeAcik: boolean
  onGeri: () => void
  onAktar?: (satirlar: string[]) => void
}

export function AktarimOnizlemesi({ projeler, secili, onSec, onCevap, duzenlemeAcik, onGeri, onAktar }: AktarimOnizlemesiOzellikleri) {
  const [onay, setOnay] = useState(false)
  const proje = projeler.find((p) => p.kimlik === secili)
  useEffect(() => {
    if (proje !== undefined && !proje.bakildi && !proje.okunamadi) void onCevap(proje.kimlik, { tur: 'bakildi' })
  }, [proje, onCevap])

  const aktarilacak = projeler.filter((p) => !p.okunamadi)
  const onerilen = aktarilacak.reduce((t, p) => t + p.sorular.filter((s) => s.yanit.secenek === s.onerilen || oneriGecerli(s)).length, 0)
  const bakilmamis = aktarilacak.reduce((t, p) => t + (p.bakildi || p.kimlik === secili ? 0 : p.sorular.length), 0)
  const aktar = (): void => {
    setOnay(false)
    onAktar?.(aktarilacak.map((p) => p.kimlik))
  }
  return (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 20 }}>
        <AktarilacakProjeler projeler={projeler.map((p) => ({ kimlik: p.kimlik, ad: p.ad, soruSayisi: p.sorular.length, bakildi: p.bakildi, okunamadi: p.okunamadi }))} secili={secili} onSec={onSec} />
        <div style={{ flex: '999 1 560px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>{proje !== undefined && <ProjeOnizlemesi key={proje.kimlik} proje={proje} onCevap={(c) => void onCevap(proje.kimlik, c)} />}</div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
        <span style={{ flex: '1 1 260px', fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>
          {aktarilacak.length} proje{onerilen > 0 && ` · ${onerilen} soruda önerilen seçenek işaretli`}
        </span>
        <Dugme buyuk onTikla={onGeri}>
          Geri
        </Dugme>
        <Dugme tur="ana" buyuk kapali={aktarilacak.length === 0 || !duzenlemeAcik || onAktar === undefined} onTikla={() => (bakilmamis > 0 ? setOnay(true) : aktar())}>
          {aktarilacak.length} projeyi aktar
        </Dugme>
      </div>
      {onay && (
        <OnayPenceresi baslik={`${aktarilacak.length} proje aktarılsın mı?`} onayAdi="Aktar" onayKapali={!duzenlemeAcik} onOnay={aktar} onVazgec={() => setOnay(false)}>
          {bakilmamis} soruda önerilen seçenek kullanılacak.
        </OnayPenceresi>
      )}
    </>
  )
}

// Yazı isteyen seçenek işaretli ama yazı boşsa önerilen seçenek geçerlidir.
type Soru = AktarimOnizlemeProjesi['sorular'][number]
const oneriGecerli = (s: Soru): boolean => s.secenekler.find((x) => x.kimlik === s.yanit.secenek)?.yazi !== undefined && s.yanit.yazi.trim() === ''

function ProjeOnizlemesi({ proje, onCevap }: { proje: AktarimOnizlemeProjesi; onCevap: (c: AktarimCevabi) => void }) {
  // Kullanıcının son yanıtları: yazı kutusu, ana sürecin yanıtını beklemeden yazılanı gösterir.
  const [yanitlar, setYanitlar] = useState<Record<string, AktarimSoruYaniti>>({})
  const [acik, setAcik] = useState<readonly string[]>([TEDARIK])
  const baslik = <h2 style={{ margin: 0, fontSize: 20, fontWeight: YAZI_KALINLIGI.kalin, overflowWrap: 'anywhere' }}>{proje.ad}</h2>
  if (proje.okunamadi)
    return (
      <>
        {baslik}
        <UyariSeridi tur="uyari" eylem={{ ad: 'Yeniden dene', onSec: () => onCevap({ tur: 'yenidenOku' }) }}>
          Programdaki proje okunamadı; aktarılmayacak.
        </UyariSeridi>
      </>
    )
  return (
    <>
      {baslik}
      <SoruListesi
        sorular={proje.sorular.map((s) => ({ ...s, yanit: yanitlar[s.kimlik] ?? s.yanit }))}
        onYanit={(soru, yanit) => {
          setYanitlar((y) => ({ ...y, [soru]: yanit }))
          onCevap({ tur: 'yanit', soru, yanit })
        }}
      />
      <UyariListesi uyarilar={proje.uyarilar} />
      {proje.bolumler.length > 0 && (
        <OnizlemeKarti ad="Aktarılacak bilgiler">
          {proje.bolumler.map((b) => (
            <AcilirBolum key={b.ad} ad={b.ad} ozet={b.ozet} acik={acik.includes(b.ad)} onAcKapat={() => setAcik((l) => (l.includes(b.ad) ? l.filter((x) => x !== b.ad) : [...l, b.ad]))}>
              <BolumIcerigi proje={proje} bolum={b} onCevap={onCevap} />
            </AcilirBolum>
          ))}
        </OnizlemeKarti>
      )}
      <YeriOlmayanBilgiler bilgiler={proje.yeriOlmayan} />
    </>
  )
}

function BolumIcerigi({ proje, bolum: b, onCevap }: { proje: AktarimOnizlemeProjesi; bolum: AktarimOnizlemeProjesi['bolumler'][number]; onCevap: (c: AktarimCevabi) => void }) {
  const kategori = (sira: number) => {
    const s = proje.tedarik[sira]
    const adlar = s.kategori === null || proje.kategoriler.includes(s.kategori) ? proje.kategoriler : [...proje.kategoriler, s.kategori]
    return <SecimDugmesi hucrede ad={`${b.satirlar[sira][1]}: Kategori`} yerTutucu="— Seçin" secenekler={adlar.map((ad) => ({ kimlik: ad, ad }))} secili={s.kategori} onSec={(ad) => onCevap({ tur: 'kategori', anahtar: s.anahtar, kategori: ad })} />
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {b.alanlar.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          {b.alanlar.map((a) => (
            <Alan key={a.ad} tur="uzunMetin" ad={a.ad} deger={a.deger} />
          ))}
        </div>
      )}
      {b.satirlar.length > 0 && (
        <OnizlemeTablosu<{ hucreler: string[]; sira: number }>
          ad={b.ad}
          enAzGenislik={Math.max(700, b.sutunlar.length * 120)}
          satirlar={b.satirlar.map((hucreler, sira) => ({ hucreler, sira }))}
          satirKimligi={(s) => String(s.sira)}
          sutunlar={b.sutunlar.map((ad, i) => ({
            kimlik: ad,
            baslik: ad,
            ...(b.ad === TEDARIK && i === 0 ? { genislik: '156px' } : {}),
            hucre: (s) => (b.ad === TEDARIK && i === 0 ? kategori(s.sira) : s.hucreler[i])
          }))}
        />
      )}
    </div>
  )
}
