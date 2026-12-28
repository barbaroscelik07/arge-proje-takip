import { useId, type CSSProperties, type ReactNode } from 'react'
import { BasitTablo, type BasitSutun } from './BasitTablo'
import { tarihYaz } from './bicim'
import { ProjeDurumuEtiketi, type ProjeDurumu } from './DurumEtiketi'
import { IkiSatir, TarihHucresi } from './HucreParcalari'
import { IlerlemeCubugu } from './IlerlemeCubugu'
import { OncelikIsareti, type Oncelik } from './OncelikIsareti'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

// Genel Bakış'ın bölümleri (F6-01; TASARIM.md "Genel Bakış ekranı" 3, 6, 8; çizim "Genel Bakış (seçilen)"). Neyin
// listeye gireceğini, sırasını ve gün sayılarını program verir. Listeler kısaltılmadan verilir: başlıktaki sayılar
// listenin tamamınındır, ekranda yalnızca ilk satırlar görünür.

const EN_COK = 5
const EN_COK_PROJE = 8

// Yan yana bölümler; dar pencerede alt alta gelirler.
export function BolumSirasi({ children }: { children: ReactNode }) {
  return <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'stretch', gap: 16 }}>{children}</div>
}

interface BolumOzellikleri {
  ad: string
  ozet: string
  bos: string | null // liste boşsa yazısı; bölüm gizlenmez
  esneme: CSSProperties['flex']
  baglanti?: { ad: string; onTikla: () => void }
  children: ReactNode
}

function Bolum({ ad, ozet, bos, esneme, baglanti, children }: BolumOzellikleri) {
  const kimlik = useId()
  return (
    <section
      aria-labelledby={kimlik}
      style={{ flex: esneme, minWidth: 0, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', background: RENKLER.beyaz, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14, overflow: 'clip' }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '2px 10px', padding: '16px 20px 8px' }}>
        <h2 id={kimlik} style={{ margin: 0, fontSize: YAZI_BOYUTU.bolumBasligi, fontWeight: YAZI_KALINLIGI.kalin }}>
          {ad}
        </h2>
        {bos === null && <span style={{ fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>{ozet}</span>}
      </div>
      {bos === null ? children : <p style={{ margin: 0, padding: '8px 20px 20px', fontSize: YAZI_BOYUTU.tablo, color: RENKLER.yaziIkincil }}>{bos}</p>}
      {baglanti && (
        <div style={{ marginTop: 'auto', padding: '11px 20px', borderTop: `1px solid ${RENKLER.satirCizgisi}` }}>
          <button
            type="button"
            onClick={baglanti.onTikla}
            style={{ padding: 0, border: 'none', background: 'transparent', font: 'inherit', fontSize: YAZI_BOYUTU.yardimci, fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.baglanti, cursor: 'pointer' }}
          >
            {baglanti.ad}
          </button>
        </div>
      )}
    </section>
  )
}

const TEK_SATIR: CSSProperties = { whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }
const tekSatir = (metin: string | null) => (metin === null || metin === '' ? '' : <span style={TEK_SATIR}>{metin}</span>)

interface ProjeIsi {
  kimlik: string // listede tek olmalı, ör. proje ve görev kimliği birlikte
  ad: string
  proje: string
}

export interface GecikenGorev extends ProjeIsi {
  projeKimligi: string // başlıktaki proje sayısı için; aynı adlı iki proje ayrı sayılır
  sorumlu: string
  planlananBitis: string // "YYYY-AA-GG"
  gecikme: number // gün
}

export function GecikenGorevler({ gorevler, onAc, onTumu }: { gorevler: readonly GecikenGorev[]; onAc: (gorev: GecikenGorev) => void; onTumu: () => void }) {
  const sutunlar: BasitSutun<GecikenGorev>[] = [
    { kimlik: 'gorev', baslik: 'Görev', satirBasligi: true, hucre: (g) => <IkiSatir ust={g.ad} alt={g.proje} onTikla={() => onAc(g)} /> },
    { kimlik: 'sorumlu', baslik: 'Sorumlu', hucre: (g) => tekSatir(g.sorumlu) },
    { kimlik: 'bitis', baslik: 'Planlanan bitiş', hucre: (g) => <TarihHucresi tarih={g.planlananBitis} gecikti /> },
    { kimlik: 'gecikme', baslik: 'Gecikme', hucre: (g) => tekSatir(`${g.gecikme} gün`) }
  ]
  const bos = gorevler.length === 0
  return (
    <Bolum
      ad="Geciken görevler"
      ozet={`${gorevler.length} görev · ${new Set(gorevler.map((g) => g.projeKimligi)).size} proje`}
      bos={bos ? 'Geciken görev yok.' : null}
      esneme="3 1 520px"
      baglanti={bos ? undefined : { ad: `Tümünü göster (${gorevler.length})`, onTikla: onTumu }}
    >
      <BasitTablo sade ad="Geciken görevler" sutunlar={sutunlar} satirlar={gorevler.slice(0, EN_COK)} satirKimligi={(g) => g.kimlik} enAzGenislik={460} onSatir={onAc} />
    </Bolum>
  )
}

export interface YaklasanGorev extends ProjeIsi {
  sorumlu: string
  planlananBitis: string
  kalan: number // gün; 0: bugün
}

const kalanYaz = (kalan: number) => (kalan === 0 ? 'bugün' : kalan === 1 ? 'yarın' : `${kalan} gün`)

export function YaklasanGorevler({ gorevler, onAc, onEkran }: { gorevler: readonly YaklasanGorev[]; onAc: (gorev: YaklasanGorev) => void; onEkran: () => void }) {
  const sutunlar: BasitSutun<YaklasanGorev>[] = [
    { kimlik: 'gorev', baslik: 'Görev', satirBasligi: true, hucre: (g) => <IkiSatir ust={g.ad} alt={g.proje} onTikla={() => onAc(g)} /> },
    { kimlik: 'sorumlu', baslik: 'Sorumlu', hucre: (g) => tekSatir(g.sorumlu) },
    { kimlik: 'bitis', baslik: 'Bitiş', hucre: (g) => <TarihHucresi tarih={g.planlananBitis} alt={kalanYaz(g.kalan)} /> }
  ]
  return (
    <Bolum
      ad="Yaklaşan görevler"
      ozet={`14 gün içinde ${gorevler.length} görev`}
      bos={gorevler.length === 0 ? '14 gün içinde biten görev yok.' : null}
      esneme="2 1 400px"
      baglanti={{ ad: 'Görevler ekranını aç', onTikla: onEkran }}
    >
      <BasitTablo sade ad="Yaklaşan görevler" sutunlar={sutunlar} satirlar={gorevler.slice(0, EN_COK)} satirKimligi={(g) => g.kimlik} enAzGenislik={360} onSatir={onAc} />
    </Bolum>
  )
}

export interface OncelikliProje {
  kimlik: string
  ad: string
  tur: string
  oncelik: Oncelik
  durum: ProjeDurumu | null // null: girilmemiş
  genel: { yuzde: number | null; metin: string } // ör. "%72"
  milestone: { yuzde: number | null; metin: string } // ör. "10/16"
  siradaki: { ad: string; planlananBitis: string | null } | null
  hedefBitis: string | null
}

export function OncelikliProjeler({ projeler, toplam, onAc, onTumu }: {
  projeler: readonly OncelikliProje[]
  toplam: number // bütün projelerin sayısı ("Toplam proje" kartındaki)
  onAc: (proje: OncelikliProje) => void
  onTumu: () => void
}) {
  // Bu tabloda kırmızı yoktur: "Beklemede" etiketi sarıdır (G2).
  const sutunlar: BasitSutun<OncelikliProje>[] = [
    { kimlik: 'oncelik', baslik: 'Öncelik', hucre: (p) => <OncelikIsareti oncelik={p.oncelik} /> },
    { kimlik: 'proje', baslik: 'Proje', satirBasligi: true, hucre: (p) => <IkiSatir ust={p.ad} alt={p.tur} onTikla={() => onAc(p)} /> },
    { kimlik: 'durum', baslik: 'Durum', hucre: (p) => p.durum && <ProjeDurumuEtiketi durum={p.durum} /> },
    { kimlik: 'genel', baslik: 'Genel ilerleme', genislik: '14%', hucre: (p) => <IlerlemeCubugu ad="Genel ilerleme" tur="genel" {...p.genel} /> },
    { kimlik: 'milestone', baslik: 'Milestone', genislik: '14%', hucre: (p) => <IlerlemeCubugu ad="Milestone ilerleme" tur="pm" {...p.milestone} /> },
    { kimlik: 'siradaki', baslik: 'Sıradaki görev', hucre: (p) => p.siradaki && <IkiSatir ince ust={p.siradaki.ad} alt={tarihYaz(p.siradaki.planlananBitis)} /> },
    { kimlik: 'hedef', baslik: 'Hedef bitiş', hucre: (p) => <TarihHucresi tarih={p.hedefBitis} /> }
  ]
  return (
    <Bolum
      ad="Öncelikli projeler"
      ozet={`Öncelik 1 ve 2 · ${projeler.length} proje`}
      bos={projeler.length === 0 ? 'Önceliği 1 ya da 2 olan proje yok.' : null}
      esneme="1 1 100%"
      baglanti={{ ad: `Bütün projeleri göster (${toplam})`, onTikla: onTumu }}
    >
      <BasitTablo sade ad="Öncelikli projeler" sutunlar={sutunlar} satirlar={projeler.slice(0, EN_COK_PROJE)} satirKimligi={(p) => p.kimlik} enAzGenislik={860} onSatir={onAc} />
    </Bolum>
  )
}

export interface BekleyenSiparis extends ProjeIsi {
  siparisTarihi: string | null
  tahminiGelis: string | null
  gunuGecti: boolean
}

export function BekleyenSiparisler({ siparisler, onAc, onEkran }: { siparisler: readonly BekleyenSiparis[]; onAc: (siparis: BekleyenSiparis) => void; onEkran: () => void }) {
  const sutunlar: BasitSutun<BekleyenSiparis>[] = [
    { kimlik: 'malzeme', baslik: 'Malzeme', satirBasligi: true, hucre: (s) => <IkiSatir ust={s.ad} alt={s.proje} onTikla={() => onAc(s)} /> },
    { kimlik: 'siparis', baslik: 'Sipariş tarihi', hucre: (s) => <TarihHucresi tarih={s.siparisTarihi} /> },
    { kimlik: 'gelis', baslik: 'Tahmini geliş', hucre: (s) => <TarihHucresi tarih={s.tahminiGelis} gecikti={s.gunuGecti} /> }
  ]
  return (
    <Bolum
      ad="Bekleyen siparişler"
      ozet={siparisOzeti(siparisler.length, siparisler.filter((s) => s.gunuGecti).length)}
      bos={siparisler.length === 0 ? 'Bekleyen sipariş yok.' : null}
      esneme="1 1 420px"
      baglanti={{ ad: 'Tedarik ekranını aç', onTikla: onEkran }}
    >
      <BasitTablo sade ad="Bekleyen siparişler" sutunlar={sutunlar} satirlar={siparisler.slice(0, EN_COK)} satirKimligi={(s) => s.kimlik} enAzGenislik={380} onSatir={onAc} />
    </Bolum>
  )
}

// "9 sipariş · 1 tanesinin günü geçti"; Tedarik ekranının süzgeç satırında da kullanılır.
export function siparisOzeti(sayi: number, gunuGecen: number): string {
  return `${sayi} sipariş${gunuGecen > 0 ? ` · ${gunuGecen} tanesinin günü geçti` : ''}`
}

export interface SonAciklama {
  kimlik: string
  proje: string
  kutu: string // kutunun adı, ör. "Formülasyon"
  tarih: string // "YYYY-AA-GG"
  metin: string
}

export function SonAciklamalar({ aciklamalar, onAc }: { aciklamalar: readonly SonAciklama[]; onAc: (aciklama: SonAciklama) => void }) {
  return (
    <Bolum ad="Son açıklamalar" ozet="Projelere en son yazılanlar" bos={aciklamalar.length === 0 ? 'Henüz açıklama yok.' : null} esneme="1 1 420px">
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {aciklamalar.slice(0, EN_COK).map((a) => (
          <li key={a.kimlik} style={{ borderTop: `1px solid ${RENKLER.satirCizgisi}` }}>
            <button
              type="button"
              onClick={() => onAc(a)}
              style={{ width: '100%', padding: '11px 20px', display: 'flex', flexDirection: 'column', gap: 3, border: 'none', background: 'transparent', font: 'inherit', color: 'inherit', textAlign: 'left', cursor: 'pointer' }}
            >
              <span style={{ width: '100%', display: 'flex', alignItems: 'baseline', gap: 8, fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil }}>
                <span style={{ minWidth: 0, overflowWrap: 'anywhere', fontSize: YAZI_BOYUTU.tablo, fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.lacivert }}>{a.proje}</span>
                <span>{a.kutu}</span>
                <span style={{ ...TEK_SATIR, marginLeft: 'auto' }}>{tarihYaz(a.tarih)}</span>
              </span>
              <span
                style={{ display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2, overflow: 'hidden', overflowWrap: 'anywhere', fontSize: YAZI_BOYUTU.yardimci, lineHeight: 1.45, color: RENKLER.cubukGenel }}
              >
                {a.metin}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Bolum>
  )
}
