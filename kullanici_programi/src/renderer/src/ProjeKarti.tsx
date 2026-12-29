import { useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { IlerlemeCubugu, IslemMenusu, KapaliNedeni, OncelikIsareti, ProjeDurumuEtiketi, RaporAlMenusu, RENKLER, Sekmeler, tarihYaz, UyariSeridi, YAZI_BOYUTU, YAZI_KALINLIGI, YerindeBaslik, zamanYaz } from '@arge/arayuz'
import type { ProjeKartiVerisi, RaporTuru } from '../../kopru'
import { BilgilerSekmesi } from './BilgilerSekmesi'
import { CakismaSorulari } from './CakismaSorulari'
import { DokumanlarSekmesi } from './DokumanlarSekmesi'
import { EtkinMaddeSekmesi } from './EtkinMaddeSekmesi'
import { GecmisSekmesi } from './GecmisSekmesi'
import { gorevleriSirala, GorevlerSekmesi } from './GorevlerSekmesi'
import { AlinmayanGorev, GosterilecekSatir, gosterilecekYer, yeriOrtala, type GosterilecekYer } from './gosterilecekYer'
import { AKTARILIYOR, COPTE } from './kapaliNedeni'
import { MilestoneSekmesi } from './MilestoneSekmesi'
import { durumOku, metin, oncelikOku } from './projelerListesi'
import { TedarikSekmesi } from './TedarikSekmesi'
import { useCtrlZ } from './useCtrlZ'
import { useProjeKarti } from './useProjeKarti'
import type { Raporlar } from './useRaporlar'
import { useSaltOkunurGecisi } from './yarimYazi'

// F2-33: Proje kartı (A4): üst bölüm ve sekmeler. Değerler ana süreçte hazırlanır (projeKarti); ekran hesap yapmaz.
// Kart açılınca projenin özeti denetlenir (F2-22) ve çakışma soruları sorulur (F2-25). Kart, düzenli yenilemede ve
// özetler değişince (surum) yeniden okunur (TASARIM.md "Yenileme ve bağlantı kopması").
const SEKMELER = [
  { kimlik: 'bilgiler', ad: 'Bilgiler' },
  { kimlik: 'etkin_madde', ad: 'Etkin Madde' },
  { kimlik: 'gorevler', ad: 'Görevler' },
  { kimlik: 'milestone', ad: 'Milestone' },
  { kimlik: 'tedarik', ad: 'Tedarik' },
  { kimlik: 'dokumanlar', ad: 'Dokümanlar' },
  { kimlik: 'gecmis', ad: 'Geçmiş' }
] as const

const KUTU = { background: RENKLER.beyaz, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14, padding: '18px 20px' } as const
const yuzdeYaz = (y: number | null | undefined): string => (typeof y === 'number' ? `%${y}` : '—')
const tarih = (v: unknown): string => tarihYaz(metin(v) || null)

// Başlığın altındaki özet satırı; girilmemiş bilgi yazılmaz.
function ozetSatiri({ etkinMaddeler, doz, farmasotikForm, baslangicTarihi, hedefBitisTarihi }: ProjeKartiVerisi['ust']): string {
  const [baslangic, bitis] = [tarih(baslangicTarihi), tarih(hedefBitisTarihi)]
  return [etkinMaddeler.join(', '), [metin(doz), metin(farmasotikForm)].filter((m) => m !== '').join(' '), baslangic && `Başlangıç ${baslangic}`, bitis && `Hedef bitiş ${bitis}`].filter((m) => m !== '').join(' · ')
}

function IlerlemeKarti({ ad, tur, yuzde, children }: { ad: string; tur: 'genel' | 'pm'; yuzde: number | null; children: ReactNode }) {
  return (
    <section aria-label={ad} style={{ ...KUTU, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
        <span style={{ fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>{ad}</span>
        <span style={{ fontSize: YAZI_BOYUTU.sayfaBasligi, fontWeight: YAZI_KALINLIGI.kalin }}>{yuzdeYaz(yuzde)}</span>
      </div>
      {yuzde !== null && <IlerlemeCubugu ad={ad} tur={tur} yuzde={yuzde} kalin />}
      <span style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: YAZI_BOYUTU.etiket, color: RENKLER.yaziIkincil }}>{children}</span>
    </section>
  )
}

function UstBolum({ ust }: { ust: ProjeKartiVerisi['ust'] }) {
  const { genelIlerleme: g, pmIlerlemesi: pm, siradakiAdim } = ust
  const bitis = tarih(siradakiAdim?.planlananBitis)
  return (
    <section aria-label="İlerleme özeti" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
      <IlerlemeKarti ad="Genel ilerleme" tur="genel" yuzde={g.yuzde}>
        <span>
          {g.uygulanabilir === 0 ? 'Uygulanabilir görev yok' : `${g.tamamlanan} / ${g.uygulanabilir} uygulanabilir görev tamamlandı`}
          {g.uygulanamaz > 0 && ` · ${g.uygulanamaz} görev uygulanamaz`}
        </span>
      </IlerlemeKarti>
      <IlerlemeKarti ad="Milestone ilerleme" tur="pm" yuzde={pm?.yuzde ?? null}>
        <span>{pm === null ? 'Milestone tanımı okunamadı' : pm.uygulanabilir === 0 ? 'Uygulanabilir Milestone adımı yok' : `${pm.tamamlanan} / ${pm.uygulanabilir} Milestone adımı tamamlandı`}</span>
        {pm !== null && pm.eslestirilmemis > 0 && <span>{pm.eslestirilmemis} adım eşleştirilmemiş · bağlantıyı yönetici Kontrol Paneli'nden kurar</span>}
      </IlerlemeKarti>
      <section aria-label="Sıradaki adım" style={{ ...KUTU, background: RENKLER.grafit, border: `1px solid ${RENKLER.grafit}`, color: RENKLER.beyaz, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span style={{ fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.menuIkincil }}>Sıradaki adım</span>
        <span style={{ fontSize: YAZI_BOYUTU.bolumBasligi, fontWeight: YAZI_KALINLIGI.yariKalin }}>{siradakiAdim?.ad ?? '—'}</span>
        {siradakiAdim !== null && <span style={{ fontSize: YAZI_BOYUTU.etiket, color: RENKLER.camgobegi }}>Planlanan bitiş {bitis || '—'}</span>}
      </section>
    </section>
  )
}

export interface ProjeKartiOzellikleri {
  kimlik: string
  ad: string // kart okununcaya kadar tablodaki adı
  surum: unknown // değişince kart yeniden okunur
  yazilan?: number // F3-54: bu programın projeye yazdığı kayıt sayısı
  duzenlemeAcik: boolean
  aktariliyor?: boolean // F3-18: Excel'den aktarımı yazılıyor; kart o sırada salt okunurdur
  onProjeler: () => void
  satirCopte?: string | null // F3-24: listedeki çöp kutusu bilgisi
  onCopeTasi: () => void // F3-24
  onGeriYukle: () => void // F3-24
  raporlar: Raporlar // F4-11
}

export function ProjeKarti({ kimlik, ad, surum, yazilan = 0, duzenlemeAcik: programDuzenlemesi, aktariliyor = false, onProjeler, satirCopte, onCopeTasi, onGeriYukle, raporlar }: ProjeKartiOzellikleri) {
  const kutu = useRef<HTMLDivElement>(null)
  const [soruNo, setSoruNo] = useState(0) // artınca çakışmalar yeniden sorulur
  // aliniyor: sorular isteniyor; soruldu: süren çakışma soruldu; yazilan: yeniden istenirken
  const soru = useRef<{ aliniyor: boolean; soruldu?: boolean; yazilan?: number }>({ aliniyor: true })
  const yenidenSor = (): void => {
    soru.current = { aliniyor: true, yazilan }
    setSoruNo((n) => n + 1)
  }
  const { kart, yenidenOku, degistir, geriAl, yazilmadi } = useProjeKarti(kimlik, surum, kutu, yenidenSor)
  const [sekme, setSekme] = useState<string>(SEKMELER[0].kimlik)
  useEffect(() => void window.arge.projeAcildi(kimlik), [kimlik])

  const okunan = kart === null || 'hata' in kart ? null : kart
  // F3-24: Çöp kutusundaki projenin kartı salt okunurdur. İlk gösterim yerel kopyadandır, eski olabilir; ağ okunana kadar
  // listedeki bilgi geçerlidir.
  const copte = (okunan?.ilk === true && satirCopte !== undefined ? satirCopte : okunan?.copte) ?? null
  const duzenlemeAcik = useSaltOkunurGecisi(programDuzenlemesi && !aktariliyor && copte === null, kutu) // F3-42
  // F2-34: Kart açıkken başka bilgisayardan gelen kayıt kullanıcınınkiyle birleşmemişse (farklı alanlar sorusuz birleşir)
  // çakışmalar yeniden ele alınır; yoksa kullanıcının değeri proje yeniden açılana kadar ekranda görünmezdi. "Sonra karar
  // ver" denmiş soru çakışma sürdüğü için yeniden sorulmaz.
  // F3-54: Kart açılırken soru gelmediyse (çakışan kayıt hemen sonra yazılmış olabilir) bir kez daha, sonra da yalnızca bu programın
  // her yeni kaydında (yazilan) yeniden sorulur.
  useEffect(() => {
    if (okunan === null || okunan.ilk) return // ilk gösterim yerel kopyadandır (F2-52)
    if (!okunan.cakismaVar) soru.current = { aliniyor: soru.current.aliniyor }
    else if (!soru.current.aliniyor && !soru.current.soruldu && soru.current.yazilan !== yazilan) yenidenSor()
  }, [okunan])
  const sorularAlindi = (sayi: number): void => {
    soru.current = { ...soru.current, aliniyor: false, soruldu: sayi > 0 }
  }
  // F2-41c: Ctrl+Z bu projenin kartında yapılan son işlemi geri alır; değişen yerin sekmesi açılır ve yer gösterilir.
  const [gosterilecek, setGosterilecek] = useState<GosterilecekYer | null>(null)
  useCtrlZ(duzenlemeAcik, () => {
    setGosterilecek(null) // aynı yer yeniden gösterilebilsin
    void geriAl().then((s) => {
      if (s === null) return
      const yer = gosterilecekYer(s.islem, s.gorunum)
      setSekme(yer.sekme)
      setGosterilecek(yer)
      if (s.cakisma) yenidenSor()
    })
  })
  useEffect(() => {
    if (gosterilecek !== null) yeriOrtala(gosterilecek)
  }, [gosterilecek])
  const sekmeSec = (k: string): void => {
    setGosterilecek(null)
    setSekme(k)
  }
  const alinmayan = yazilmadi?.hata === 'BITIS_BASLANGICTAN_ONCE' && yazilmadi.islem?.tur === 'gorevAlani' ? yazilmadi.islem : undefined
  const ust = okunan?.ust ?? null
  const baslik = metin(ust?.urunAdi) || ad
  const durum = ust === null ? null : durumOku(ust.durum)
  const programinNedeni = useContext(KapaliNedeni)
  const raporAl = (rapor: RaporTuru): void => raporlar.al(rapor, [kimlik])
  return (
    <KapaliNedeni.Provider value={programinNedeni ?? (aktariliyor ? AKTARILIYOR : copte !== null ? COPTE : null)}>
      <div ref={kutu} data-proje={baslik} style={{ display: 'contents' }}>
        <header style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <nav aria-label="Konum" style={{ fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>
            <button type="button" onClick={onProjeler} style={{ padding: 0, border: 'none', background: 'transparent', font: 'inherit', color: RENKLER.baglanti, cursor: 'pointer' }}>
              Projeler
            </button>
            {` / ${baslik}`}
          </nav>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
            <h1 style={{ margin: 0, fontSize: YAZI_BOYUTU.sayfaBasligi, fontWeight: YAZI_KALINLIGI.kalin, overflowWrap: 'anywhere' }}>
              {/* F2-58: Bilgiler › Genel Proje Bilgileri › Ürün adı ile aynı alandır. */}
              <YerindeBaslik kalem zorunlu ad="Ürün adı" deger={baslik} onDegis={ust !== null && duzenlemeAcik ? (deger) => void degistir({ tur: 'deger', bolum: 'genel', alan: 'urun_adi', deger }) : undefined} />
            </h1>
            {durum !== null && <ProjeDurumuEtiketi durum={durum} />}
            {ust !== null && <OncelikIsareti uzun oncelik={oncelikOku(ust.oncelik)} soluk={durum === 'İptal edildi'} />}
            {okunan !== null && !aktariliyor && (
              <span style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                {copte === null ? (
                  <>
                    <RaporAlMenusu onRapor={raporAl} hazirlaniyor={raporlar.hazirlaniyor} />
                    <IslemMenusu ad="Proje işlemleri" islemler={['raporAl', ...(programDuzenlemesi ? ['copeTasi' as const] : [])]} kapali={raporlar.hazirlaniyor ? ['raporAl'] : []} onSec={onCopeTasi} onRapor={raporAl} />
                  </>
                ) : (
                  programDuzenlemesi && <IslemMenusu ad="Proje işlemleri" islemler={['geriYukle']} onSec={onGeriYukle} />
                )}
              </span>
            )}
          </div>
          {ust !== null && <p style={{ margin: 0, fontSize: YAZI_BOYUTU.tablo, color: RENKLER.yaziIkincil }}>{ozetSatiri(ust)}</p>}
        </header>
        {copte !== null && (
          <UyariSeridi tur="bilgi" eylem={[...(programDuzenlemesi ? [{ ad: 'Geri yükle', onSec: onGeriYukle }] : []), { ad: 'Projelere dön', onSec: onProjeler }]}>
            Bu proje çöp kutusuna taşındı ({zamanYaz(copte)})
          </UyariSeridi>
        )}
        {kart === null && <p style={{ margin: 0, color: RENKLER.yaziIkincil }}>Proje okunuyor…</p>}
        {kart !== null && 'hata' in kart && <UyariSeridi tur="uyari">Proje okunamadı.</UyariSeridi>}
        {okunan?.okunamayanVar && <UyariSeridi tur="uyari">Projenin bazı bilgileri okunamadı.</UyariSeridi>}
        {aktariliyor && <UyariSeridi tur="bilgi">Excel'den aktarılıyor…</UyariSeridi>}
        {yazilmadi !== null && alinmayan === undefined && <UyariSeridi tur="uyari">Son değişiklik yazılamadı; değer eski halinde duruyor.</UyariSeridi>}
        {okunan !== null && (
          <>
            <UstBolum ust={okunan.ust} />
            <Sekmeler ad="Proje bölümleri" sekmeler={SEKMELER} secili={sekme} onSec={sekmeSec} />
            <div role="tabpanel" aria-label={SEKMELER.find((s) => s.kimlik === sekme)!.ad}>
              <GosterilecekSatir.Provider value={gosterilecek?.satir}>
                {sekme === 'bilgiler' ? (
                  <BilgilerSekmesi proje={kimlik} dokumanlar={okunan.dokumanlar} onSekme={sekmeSec} bolumler={okunan.bolumler} gosterilecekBolum={gosterilecek?.bolum} degistir={duzenlemeAcik ? degistir : undefined} />
                ) : sekme === 'etkin_madde' ? (
                  <EtkinMaddeSekmesi veri={okunan.etkinMadde} degistir={duzenlemeAcik ? degistir : undefined} />
                ) : sekme === 'gorevler' ? (
                  <AlinmayanGorev.Provider value={alinmayan}>
                    <GorevlerSekmesi proje={kimlik} veri={okunan.gorevler} dokumanlar={okunan.dokumanlar} degistir={duzenlemeAcik ? degistir : undefined} />
                  </AlinmayanGorev.Provider>
                ) : sekme === 'milestone' ? (
                  <MilestoneSekmesi veri={okunan.milestone} />
                ) : sekme === 'tedarik' ? (
                  <TedarikSekmesi veri={okunan.tedarik} degistir={duzenlemeAcik ? degistir : undefined} />
                ) : sekme === 'dokumanlar' ? (
                  <DokumanlarSekmesi proje={kimlik} dokumanlar={okunan.dokumanlar} gorevler={gorevleriSirala(okunan.gorevler)} degistir={duzenlemeAcik ? degistir : undefined} />
                ) : (
                  <GecmisSekmesi proje={kimlik} surum={surum} />
                )}
              </GosterilecekSatir.Provider>
            </div>
          </>
        )}
        {/* Çöpteki projede soru sorulmaz (kart salt okunur); sorusuz birleşenler birleşir. */}
        {okunan !== null && <CakismaSorulari key={`${soruNo}|${copte !== null}`} kimlik={kimlik} sorma={copte !== null} okunan={okunan} onAlindi={sorularAlindi} onBitti={yenidenOku} />}
      </div>
    </KapaliNedeni.Provider>
  )
}
