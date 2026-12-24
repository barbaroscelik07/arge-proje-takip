import { useEffect, useState, type ReactNode } from 'react'
import { Dugme, IlerlemeCubugu, ProjeDurumuEtiketi, RENKLER, tarihYaz, UyariSeridi, YAZI_BOYUTU, YAZI_KALINLIGI } from '@arge/arayuz'
import type { ArayuzProjeAyrintisi } from '../../kopru'
import { metin, oncelikOku, type ProjeSatiri } from './projelerListesi'

// F2-27: Seçilen projenin özeti, tablonun altında (A4): Genel bilgiler, Milestone fazları, Sıradaki adımlar. Bloklar
// ana süreçte hazırlanır (projeAyrintisi); liste yenilenince (surum değişince) yeniden alınır.

const tarih = (v: unknown): string => tarihYaz(metin(v) || null) || '—'
const YARDIMCI = { fontSize: YAZI_BOYUTU.etiket, color: RENKLER.yaziIkincil } as const

function Blok({ baslik, children }: { baslik: string; children: ReactNode }) {
  return (
    <section aria-label={baslik} style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
      <h3 style={{ margin: 0, fontSize: YAZI_BOYUTU.yardimci, fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.yaziIkincil, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{baslik}</h3>
      {children}
    </section>
  )
}

function Bloklar({ a }: { a: Exclude<ArayuzProjeAyrintisi, { hata: string }> }) {
  const bilgiler: [string, string][] = [
    ['Etkin madde', a.etkinMaddeler.join(', ') || '—'],
    ['Doz / form', [metin(a.doz), metin(a.farmasotikForm)].filter((m) => m !== '').join(' ') || '—'],
    ['Başlangıç', tarih(a.baslangicTarihi)],
    ['Hedef bitiş', tarih(a.hedefBitisTarihi)],
    ['Öncelik grubu', String(oncelikOku(a.oncelik) ?? 'Belirlenmedi')]
  ]
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 28 }}>
      <Blok baslik="Genel bilgiler">
        <dl style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {bilgiler.map(([ad, deger], i) => (
            <div
              key={ad}
              style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: YAZI_BOYUTU.tablo, ...(i < bilgiler.length - 1 ? { paddingBottom: 8, borderBottom: `1px solid ${RENKLER.satirCizgisi}` } : {}) }}
            >
              <dt style={{ color: RENKLER.yaziIkincil, whiteSpace: 'nowrap' }}>{ad}</dt>
              <dd style={{ margin: 0, textAlign: 'right', overflowWrap: 'anywhere' }}>{deger}</dd>
            </div>
          ))}
        </dl>
      </Blok>
      <Blok baslik="Milestone fazları">
        {a.fazlar === null
          ? '—'
          : a.fazlar.map((f) => {
              const oran = `${f.tamamlanan}/${f.uygulanabilir}`
              return (
                <div key={f.no} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: YAZI_BOYUTU.tablo }}>
                  <span style={{ flex: 1 }}>
                    {f.no} · {f.ad}
                  </span>
                  {f.yuzde !== null && f.tamamlanan === f.uygulanabilir ? (
                    <span style={{ fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.tamamYazi }}>✔ {oran}</span>
                  ) : (
                    <div style={{ width: 110 }}>
                      <IlerlemeCubugu ad={f.ad} tur="pm" yuzde={f.yuzde} metin={oran} />
                    </div>
                  )}
                </div>
              )
            })}
      </Blok>
      <Blok baslik="Sıradaki adımlar">
        {a.siradakiAdimlar === null || a.siradakiAdimlar.length === 0
          ? '—'
          : a.siradakiAdimlar.map((s) => (
              <div key={s.no} style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: '10px 12px', background: RENKLER.acikZemin, borderRadius: 10 }}>
                <span style={{ fontSize: YAZI_BOYUTU.tablo, fontWeight: YAZI_KALINLIGI.yariKalin }}>{s.ad}</span>
                <span style={s.gecikmeli ? { ...YARDIMCI, color: RENKLER.gecikmeKirmizi } : YARDIMCI}>Planlanan bitiş {tarih(s.planlananBitis)}</span>
              </div>
            ))}
      </Blok>
    </div>
  )
}

export function ProjeOzetPaneli({ satir, surum, onAc }: { satir: ProjeSatiri; surum: unknown; onAc: () => void }) {
  const [alinan, setAlinan] = useState<{ kimlik: string; ayrinti: ArayuzProjeAyrintisi } | null>(null)
  const { kimlik } = satir
  useEffect(() => {
    let guncel = true // başka proje seçildiyse ya da daha yeni bir istek varsa geç gelen yanıt kullanılmaz
    const goster = (ayrinti: ArayuzProjeAyrintisi | null): void => void (guncel && ayrinti !== null && setAlinan({ kimlik, ayrinti }))
    void (async () => {
      goster(await window.arge.projeAyrintisi(kimlik, true).catch(() => null)) // F2-61: ağ beklenmeden
      goster(await window.arge.projeAyrintisi(kimlik).catch(() => ({ hata: 'OKUNAMADI' })))
    })()
    return () => {
      guncel = false
    }
  }, [kimlik, surum])
  const ayrinti = alinan?.kimlik === kimlik ? alinan.ayrinti : null
  const yuzde = (i: ProjeSatiri['genel']): string => (typeof i?.yuzde === 'number' ? `%${i.yuzde}` : '—')

  return (
    <section
      aria-label="Seçilen proje"
      style={{ background: RENKLER.beyaz, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14, padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: YAZI_BOYUTU.altBaslik, fontWeight: YAZI_KALINLIGI.kalin }}>{satir.ad}</h2>
        {satir.durum !== null && <ProjeDurumuEtiketi durum={satir.durum} />}
        <span style={{ fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>
          Genel {yuzde(satir.genel)} · Milestone {yuzde(satir.pm)}
        </span>
        <div style={{ marginLeft: 'auto' }}>
          <Dugme onTikla={onAc}>Proje kartını aç →</Dugme>
        </div>
      </div>
      {ayrinti !== null && ('hata' in ayrinti ? <UyariSeridi tur="uyari">Projenin bilgileri okunamadı.</UyariSeridi> : <Bloklar a={ayrinti} />)}
    </section>
  )
}
