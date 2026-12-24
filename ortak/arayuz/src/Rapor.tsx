import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { SecenekKartlari } from './Dokuman'
import { Dugme } from './Dugme'
import { DurumEtiketi } from './DurumEtiketi'
import { kucuk } from './girisler'
import { CarpiIkonu } from './ikonlar'
import { IKON_DUGMESI } from './IslemMenusu'
import { OnayPenceresi } from './Pencere'
import { DIKEY, ETIKET, KUTU } from './pencereParcalari'
import { AdListesi } from './SecimSatiri'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'
import { UyariSeridi } from './UyariSeridi'

// Rapor ekranlarının ortak parçaları (F4-10; TASARIM.md "Raporlar › Ortak kurallar" 2, 3, 5, 7 ve 11). Dosyayı, adını,
// klasörü ve projeleri program verir.

export type RaporTuru = 'proje' | 'milestone' | 'durum'

export const RAPORLAR: Readonly<Record<RaporTuru, { ad: string; bicim: 'Excel' | 'PDF'; aciklama: string }>> = {
  proje: { ad: 'Proje Raporu', bicim: 'Excel', aciklama: 'Projenin bütün bilgileri, görevleri ve siparişleri; üç sayfa.' },
  milestone: { ad: 'Milestone Raporu', bicim: 'Excel', aciklama: '5 faz ve 16 adım, şirketin MILESTONE şablonunda.' },
  durum: { ad: 'Durum Raporu', bicim: 'PDF', aciklama: 'Projelerin genel özeti ve her proje için bir sayfa.' }
}

const KART = { background: RENKLER.beyaz, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14, color: RENKLER.lacivert } as const

export interface RaporKartlariOzellikleri {
  onRaporAl: (rapor: RaporTuru) => void
  // Rapor hazırlanırken "Rapor al" düğmeleri soluktur.
  hazirlaniyor?: boolean
}

// Raporlar ekranındaki üç kart.
export function RaporKartlari({ onRaporAl, hazirlaniyor = false }: RaporKartlariOzellikleri) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
      {(Object.keys(RAPORLAR) as RaporTuru[]).map((tur) => {
        const { ad, bicim, aciklama } = RAPORLAR[tur]
        return (
          <section key={tur} aria-label={ad} style={{ ...KART, padding: '18px 20px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: YAZI_BOYUTU.bolumBasligi, fontWeight: YAZI_KALINLIGI.yariKalin }}>{ad}</h2>
              <DurumEtiketi alcak gorunus="bekliyor" metin={bicim} />
            </div>
            <p style={{ margin: '0 0 6px', fontSize: YAZI_BOYUTU.tablo, lineHeight: 1.5, color: RENKLER.yaziIkincil }}>{aciklama}</p>
            <div style={{ marginTop: 'auto' }}>
              <Dugme kapali={hazirlaniyor} onTikla={() => onRaporAl(tur)}>
                Rapor al
              </Dugme>
            </div>
          </section>
        )
      })}
    </div>
  )
}

export interface RaporProjesi {
  kimlik: string
  ad: string
  arsivde?: boolean
}

// Aranan, birden çok proje seçilen liste. Klavye: oklar, Home ve End gezer; Boşluk seçer ya da bırakır.
function ProjeSecimi({ projeler, secili, onDegis }: { projeler: readonly RaporProjesi[]; secili: ReadonlySet<string>; onDegis: (kimlik: string) => void }) {
  const [arama, setArama] = useState('')
  const [vurgu, setVurgu] = useState(0)
  const [odakta, setOdakta] = useState(false)
  const kimlik = useId()
  const liste = useRef<HTMLUListElement>(null)
  const uyanlar = projeler.filter((p) => kucuk(p.ad).includes(kucuk(arama)))
  const sira = Math.min(vurgu, uyanlar.length - 1)
  useEffect(() => {
    if (odakta) liste.current?.children[sira]?.scrollIntoView?.({ block: 'nearest' })
  }, [sira, odakta])
  const tus = (o: KeyboardEvent) => {
    const son = uyanlar.length - 1
    if (o.key === 'ArrowDown') setVurgu(Math.min(son, sira + 1))
    else if (o.key === 'ArrowUp') setVurgu(Math.max(0, sira - 1))
    else if (o.key === 'Home') setVurgu(0)
    else if (o.key === 'End') setVurgu(son)
    else if (o.key === ' ') onDegis(uyanlar[sira].kimlik)
    else return
    o.preventDefault()
  }
  const bos = (metin: string) => <span style={{ fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>{metin}</span>
  if (projeler.length === 0) return bos('Programda proje yok.')
  return (
    <div style={{ ...DIKEY, gap: 8 }}>
      <input
        type="search"
        data-odaklan
        aria-label="Proje ara"
        placeholder="Proje ara"
        value={arama}
        onChange={(o) => {
          setArama(o.target.value)
          setVurgu(0)
        }}
        style={KUTU}
      />
      {uyanlar.length === 0 ? (
        bos('Aramaya uyan proje yok.')
      ) : (
        <ul
          ref={liste}
          role="listbox"
          aria-label="Projeler"
          aria-multiselectable
          tabIndex={0}
          aria-activedescendant={`${kimlik}-${sira}`}
          onKeyDown={tus}
          onFocus={() => setOdakta(true)}
          onBlur={() => setOdakta(false)}
          style={{ margin: 0, padding: 4, listStyle: 'none', maxHeight: 180, overflowY: 'auto', border: `1px solid ${RENKLER.dugmeCizgisi}`, borderRadius: 9, background: RENKLER.beyaz }}
        >
          {uyanlar.map((p, i) => (
            <li
              key={p.kimlik}
              id={`${kimlik}-${i}`}
              role="option"
              aria-selected={secili.has(p.kimlik)}
              onClick={() => {
                setVurgu(i)
                onDegis(p.kimlik)
              }}
              style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 8px', borderRadius: 7, background: odakta && i === sira ? RENKLER.vurguZemini : 'transparent', fontSize: YAZI_BOYUTU.tablo, cursor: 'pointer' }}
            >
              {/* Yalnızca görüntü: seçimi satır yapar. */}
              <input type="checkbox" aria-hidden="true" tabIndex={-1} readOnly checked={secili.has(p.kimlik)} style={{ flex: 'none', margin: 0, accentColor: RENKLER.grafit, pointerEvents: 'none' }} />
              <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{p.ad}</span>
              {p.arsivde && <DurumEtiketi alcak gorunus="bekliyor" metin="Arşiv" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export type RaporIcerigi = 'sayfalar' | 'ozet'

export interface RaporSecimi {
  kapsam: 'secili' | 'butun'
  // Kapsam "secili" ise seçilen projeler; "butun" ise boştur, projeleri program bulur.
  projeler: string[]
  // Yalnızca Durum Raporu'nda; ötekilerde null. Tek projede hep 'sayfalar': genel özet çıkmaz, yalnızca o projenin
  // sayfası çıkar (TASARIM.md "Durum Raporu (PDF)").
  icerik: RaporIcerigi | null
}

const EN_COK_AD = 3
const adlariYaz = (adlar: readonly string[]) => adlar.slice(0, EN_COK_AD).join(', ') + (adlar.length > EN_COK_AD ? ` ve ${adlar.length - EN_COK_AD} proje daha` : '')

export interface RaporAlPenceresiOzellikleri {
  rapor: RaporTuru
  // Raporun alınabileceği projeler. secilir: Raporlar ekranından açıldı, projeler listeden seçilir ve hiçbiri seçili
  // gelmez. Verilmezse (proje kartı, seçim satırı) bu projelerin hepsi seçilmiş sayılır.
  projeler: readonly RaporProjesi[]
  secilir?: boolean
  // "Bütün projeler"in sayısı; arşivdekiler girmez.
  butunSayisi: number
  klasor: string // ör. "Belgeler › Raporlar"
  // "Değiştir": klasör penceresini program açar.
  onKlasorSec: () => void
  // Seçime göre çıkacak dosya sayısı ve dosya adı; çok dosyada ad "Proje Raporu - <proje adı> - 2026-12-24.xlsx" gibidir.
  dosya: (secim: RaporSecimi) => { sayi: number; ad: string }
  agaUlasilamiyor?: boolean
  onOnay: (secim: RaporSecimi) => void
  onVazgec: () => void
}

export function RaporAlPenceresi(o: RaporAlPenceresiOzellikleri) {
  const { rapor, secilir = false, butunSayisi } = o
  const [kapsam, setKapsam] = useState<RaporSecimi['kapsam']>('secili')
  const [icerik, setIcerik] = useState<RaporIcerigi>('sayfalar')
  const [isaretli, setIsaretli] = useState<ReadonlySet<string>>(new Set())

  const projeler = secilir ? [...o.projeler.filter((p) => !p.arsivde), ...o.projeler.filter((p) => p.arsivde)] : o.projeler // arşivdekiler sonda
  const secilenler = secilir ? projeler.filter((p) => isaretli.has(p.kimlik)) : projeler
  const isaretle = (kimlik: string) => {
    const yeni = new Set(isaretli)
    if (!yeni.delete(kimlik)) yeni.add(kimlik)
    setIsaretli(yeni)
  }
  const projeSayisi = kapsam === 'secili' ? secilenler.length : butunSayisi
  const bos = projeSayisi === 0
  const icerikSorulur = rapor === 'durum' && projeSayisi > 1
  const secim: RaporSecimi = { kapsam, projeler: kapsam === 'secili' ? secilenler.map((p) => p.kimlik) : [], icerik: rapor !== 'durum' ? null : icerikSorulur ? icerik : 'sayfalar' }
  const dosya = bos ? null : o.dosya(secim)
  const listeAcik = secilir && kapsam === 'secili'

  return (
    <OnayPenceresi baslik={`${RAPORLAR[rapor].ad} · ${RAPORLAR[rapor].bicim}`} onayAdi="Raporu al" onayKapali={bos} onOnay={() => o.onOnay(secim)} onVazgec={o.onVazgec}>
      <div style={{ ...DIKEY, gap: 16, paddingTop: 8 }}>
        {o.agaUlasilamiyor && <UyariSeridi tur="uyari">Ağa ulaşılamıyor, rapor bu bilgisayardaki son bilgilerle hazırlanacak.</UyariSeridi>}
        <SecenekKartlari<RaporSecimi['kapsam']>
          ad="Kapsam"
          secili={kapsam}
          onSec={setKapsam}
          secenekler={[
            {
              kimlik: 'secili',
              ad: `Seçili projeler (${secilenler.length})`,
              aciklama: listeAcik || secilenler.length === 0 ? 'Listeden seçin.' : adlariYaz(secilenler.map((p) => p.ad)),
              ek: secilir && <ProjeSecimi projeler={projeler} secili={isaretli} onDegis={isaretle} />
            },
            { kimlik: 'butun', ad: `Bütün projeler (${butunSayisi})`, aciklama: 'Arşivdeki projeler girmez.' }
          ]}
        />
        {icerikSorulur && (
          <SecenekKartlari<RaporIcerigi>
            ad="İçerik"
            secili={icerik}
            onSec={setIcerik}
            secenekler={[
              { kimlik: 'sayfalar', ad: 'Genel özet ve proje sayfaları', aciklama: 'İlk sayfa genel özet, sonra her proje için bir sayfa.' },
              { kimlik: 'ozet', ad: 'Yalnızca genel özet', aciklama: 'Proje sayfaları çıkmaz.' }
            ]}
          />
        )}
        <div role="group" aria-label="Kayıt yeri" style={DIKEY}>
          <span aria-hidden="true" style={ETIKET}>
            Kayıt yeri
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <div style={{ ...KUTU, flex: 1, minWidth: 0, display: 'flex', alignItems: 'center' }}>
              <span title={o.klasor} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {o.klasor}
              </span>
            </div>
            <button type="button" onClick={o.onKlasorSec} style={{ ...KUTU, width: 'auto', fontSize: YAZI_BOYUTU.yardimci, cursor: 'pointer' }}>
              Değiştir
            </button>
          </div>
          {dosya && (
            <span style={{ fontSize: YAZI_BOYUTU.etiket, color: RENKLER.yaziIkincil, overflowWrap: 'anywhere' }}>
              {dosya.sayi > 1 && `${dosya.sayi} dosya, her proje için ayrı: `}
              {dosya.ad}
            </span>
          )}
        </div>
      </div>
    </OnayPenceresi>
  )
}

export type RaporDurumu =
  // toplam: çıkacak dosya sayısı; sira: hazırlanmakta olan dosyanın sırası.
  | { durum: 'hazirlaniyor'; sira: number; toplam: number }
  // hazir: hazır dosya sayısı. dosyaAdi: yalnızca tek dosya hazırsa. neden: programın yazdığı kısa cümle.
  | { durum: 'bitti'; hazir: number; dosyaAdi?: string; alinamayanlar: readonly { ad: string; neden: string }[] }

export interface RaporSonucuOzellikleri {
  sonuc: RaporDurumu
  onDosyaAc: () => void
  onKlasorAc: () => void
  onKapat: () => void
}

function sonucBasligi(hazir: number, alinamayan: number): string {
  if (hazir === 0) return alinamayan > 1 ? 'Raporlar alınamadı.' : 'Rapor alınamadı.'
  if (alinamayan > 0) return `${hazir} rapor hazır, ${alinamayan} rapor alınamadı.`
  return hazir === 1 ? 'Rapor hazır.' : `${hazir} rapor hazır.`
}

// Raporun durumu ve sonucu. Satırın yerini program belirler (açık olan ekranın en üstü). Sarı ve kırmızı kullanılmaz.
export function RaporSonucu({ sonuc, onDosyaAc, onKlasorAc, onKapat }: RaporSonucuOzellikleri) {
  const satir = { ...KART, padding: '14px 18px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, fontSize: YAZI_BOYUTU.tablo } as const
  if (sonuc.durum === 'hazirlaniyor') {
    return (
      <div role="status" style={satir}>
        {sonuc.toplam > 1 ? `Raporlar hazırlanıyor… ${sonuc.sira} / ${sonuc.toplam}` : 'Rapor hazırlanıyor…'}
      </div>
    )
  }
  const { hazir, dosyaAdi, alinamayanlar } = sonuc
  const nedenler = alinamayanlar.map((a) => `${a.ad}: ${a.neden}`)
  const tekSatir = hazir === 0 && nedenler.length === 1 // "Rapor alınamadı. Ürün A: …"
  const yazi = tekSatir ? nedenler[0] : nedenler.length === 0 && hazir === 1 ? dosyaAdi : undefined
  return (
    <div role="status" style={satir}>
      <div style={{ flex: '1 1 260px', minWidth: 0, overflowWrap: 'anywhere' }}>
        <b style={{ fontWeight: YAZI_KALINLIGI.yariKalin }}>{sonucBasligi(hazir, nedenler.length)}</b>
        {yazi !== undefined && ` ${yazi}`}
        {nedenler.length > 0 && !tekSatir && <AdListesi adlar={nedenler} nesne="proje" enCok={5} />}
      </div>
      {hazir === 1 && <Dugme onTikla={onDosyaAc}>Dosyayı aç</Dugme>}
      {hazir > 0 && <Dugme onTikla={onKlasorAc}>Klasörü aç</Dugme>}
      <button type="button" aria-label="Rapor sonucunu kapat" title="Kapat" onClick={onKapat} style={{ ...IKON_DUGMESI, border: 'none' }}>
        <CarpiIkonu />
      </button>
    </div>
  )
}
