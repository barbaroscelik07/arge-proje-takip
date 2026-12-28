import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react'
import { DokumanAdi, DosyaSecimi, DosyaTuruRozeti, radyoStili, SecenekKartlari } from './Dokuman'
import { kucuk } from './girisler'
import { IslemMenusu, type DosyaIslemi } from './IslemMenusu'
import { EkleDugmesi } from './KartParcalari'
import { OnayPenceresi } from './Pencere'
import { DIKEY, ETIKET, KUTU, Yildiz } from './pencereParcalari'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'
import { UyariSeridi } from './UyariSeridi'
import { GirisHatasi } from './YaziliGiris'

// Dosya / bağlantı alanı (F3-27; TASARIM.md "Kullanıcının kendi tablosu, sütunu ve dosya / bağlantı alanı" 11–15).
// Dosyayı ve adresi program açar; burada hiçbir yere bağlanılmaz.

export type BagliDosya =
  | { tur: 'dosya'; ad: string; bulunamadi?: boolean }
  // ad boşsa adresin kendisi görünür.
  | { tur: 'internet'; adres: string; ad: string }
  // Bağlı doküman Dokümanlar listesinden kaldırılmış (F3-31b): alan boş görünmez, açılacak dosya yoktur.
  | { tur: 'kaldirilmis' }

export interface DosyaAlaniOzellikleri {
  // Ekran okuyucu için, ör. "Üretim talimatı" ya da "Belge · 6. ay".
  ad: string
  deger: BagliDosya | null
  onAc: () => void
  // Boş alandaki "+ Dosya ya da bağlantı" ve menüdeki "Değiştir": ikisi de pencereyi açar. Verilmezse alan salt
  // okunurdur; ada basınca yine açılır.
  onSec?: () => void
  // Yalnızca alanı boşaltır.
  onKaldir?: () => void
}

const DOSYA_ISLEMLERI: readonly DosyaIslemi[] = ['ac', 'degistir', 'kaldir']
const KALDIRILMIS_ISLEMLERI: readonly DosyaIslemi[] = ['degistir', 'kaldir']

// Alanda ve tablo hücresinde aynıdır. Menü, fare üstündeyken ya da klavyeyle gelince görünür.
export function DosyaAlani({ ad, deger, onAc, onSec, onKaldir }: DosyaAlaniOzellikleri) {
  const [fareUstunde, setFareUstunde] = useState(false)
  const [odakIcinde, setOdakIcinde] = useState(false)
  if (deger === null) return onSec ? <EkleDugmesi kucuk ad="Dosya ya da bağlantı" onTikla={onSec} /> : <span style={{ color: RENKLER.yaziIkincil }}>—</span>
  const kaldirilmis = deger.tur === 'kaldirilmis'
  return (
    <div
      onMouseEnter={() => setFareUstunde(true)}
      onMouseLeave={() => setFareUstunde(false)}
      onFocus={() => setOdakIcinde(true)}
      onBlur={(o: FocusEvent) => setOdakIcinde(o.currentTarget.contains(o.relatedTarget))}
      style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}
    >
      {deger.tur === 'kaldirilmis' ? (
        <span style={{ fontSize: YAZI_BOYUTU.tablo, color: RENKLER.yaziIkincil }}>Doküman listeden kaldırılmış</span>
      ) : deger.tur === 'internet' ? (
        <DokumanAdi ad={deger.ad || deger.adres} adres={deger.adres} onAc={onAc} />
      ) : (
        <DokumanAdi ad={deger.ad} bulunamadi={deger.bulunamadi} onAc={onAc} />
      )}
      {onSec && (
        // Görünmezken de Tab sırasındadır: odak gelince görünür (alan menüsü gibi).
        <span data-menu style={{ display: 'inline-flex', opacity: fareUstunde || odakIcinde ? 1 : 0 }}>
          <IslemMenusu kucuk ad={`${ad}: dosya işlemleri`} islemler={kaldirilmis ? KALDIRILMIS_ISLEMLERI : DOSYA_ISLEMLERI} onSec={(i) => (i === 'ac' ? onAc() : i === 'degistir' ? onSec() : onKaldir?.())} />
        </span>
      )}
    </div>
  )
}

const HTTP = /^https?:\/\//i

// Yalnızca http:// ve https:// adresleri kabul edilir. Adrese bağlanılmaz; yalnızca yazılışına bakılır.
export function internetAdresiMi(adres: string): boolean {
  const a = adres.trim()
  if (!HTTP.test(a) || /\s/.test(a)) return false
  try {
    return new URL(a).hostname !== ''
  } catch {
    return false
  }
}

export interface SecilebilenDokuman {
  kimlik: string
  ad: string
}

// Aranan ve biri seçilen doküman listesi. Klavye: listede oklar, Home ve End seçer.
function DokumanSecimi({ dokumanlar, arama, onArama, secili, onSec, odaklan }: { dokumanlar: readonly SecilebilenDokuman[]; arama: string; onArama: (m: string) => void; secili: string | null; onSec: (kimlik: string) => void; odaklan: boolean }) {
  const kimlik = useId()
  const liste = useRef<HTMLUListElement>(null)
  const uyanlar = arananDokumanlar(dokumanlar, arama)
  const sira = uyanlar.findIndex((d) => d.kimlik === secili)
  useEffect(() => {
    if (sira >= 0) liste.current?.children[sira]?.scrollIntoView?.({ block: 'nearest' })
  }, [sira])
  const tus = (o: KeyboardEvent) => {
    const son = uyanlar.length - 1
    const yeni = o.key === 'ArrowDown' ? Math.min(son, sira + 1) : o.key === 'ArrowUp' ? Math.max(0, sira - 1) : o.key === 'Home' ? 0 : o.key === 'End' ? son : null
    if (yeni === null) return
    o.preventDefault()
    onSec(uyanlar[yeni].kimlik)
  }
  if (dokumanlar.length === 0) return <span style={{ fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>Bu projede doküman yok.</span>
  return (
    <div style={{ ...DIKEY, gap: 8 }}>
      <input type="search" data-odaklan={odaklan || undefined} aria-label="Doküman ara" placeholder="Doküman ara" value={arama} onChange={(o) => onArama(o.target.value)} style={KUTU} />
      {uyanlar.length === 0 ? (
        <span style={{ fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>Aramaya uyan doküman yok.</span>
      ) : (
        <ul
          ref={liste}
          role="listbox"
          aria-label="Projedeki dokümanlar"
          tabIndex={0}
          aria-activedescendant={sira >= 0 ? `${kimlik}-${sira}` : undefined}
          onKeyDown={tus}
          style={{ margin: 0, padding: 4, listStyle: 'none', maxHeight: 180, overflowY: 'auto', border: `1px solid ${RENKLER.dugmeCizgisi}`, borderRadius: 9, background: RENKLER.beyaz }}
        >
          {uyanlar.map((d, i) => (
            <li
              key={d.kimlik}
              id={`${kimlik}-${i}`}
              role="option"
              aria-selected={i === sira}
              onClick={() => onSec(d.kimlik)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '6px 8px',
                borderRadius: 7,
                background: i === sira ? RENKLER.vurguZemini : 'transparent',
                fontSize: YAZI_BOYUTU.tablo,
                fontWeight: i === sira ? YAZI_KALINLIGI.yariKalin : YAZI_KALINLIGI.normal,
                cursor: 'pointer'
              }}
            >
              <DosyaTuruRozeti dosyaAdi={d.ad} />
              <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{d.ad}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const arananDokumanlar = (dokumanlar: readonly SecilebilenDokuman[], arama: string) => dokumanlar.filter((d) => kucuk(d.ad).includes(kucuk(arama)))

export type DosyaSaklama = 'kopya' | 'bağlantı'

const SAKLAMA: readonly { kimlik: DosyaSaklama; ad: string }[] = [
  { kimlik: 'kopya', ad: 'Projeye kopyala' },
  { kimlik: 'bağlantı', ad: 'Ağdaki dosyaya bağlantı' }
]

function SaklamaSecimi({ secili, baglantiKapali, onSec }: { secili: DosyaSaklama; baglantiKapali: boolean; onSec: (s: DosyaSaklama) => void }) {
  const grup = useId()
  return (
    <div role="radiogroup" aria-label="Saklama" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 20px', fontSize: YAZI_BOYUTU.tablo }}>
      {SAKLAMA.map((s) => {
        const kapali = s.kimlik === 'bağlantı' && baglantiKapali
        return (
          <label key={s.kimlik} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: kapali ? RENKLER.soluk : RENKLER.lacivert, cursor: kapali ? 'default' : 'pointer' }}>
            <input type="radio" name={grup} checked={secili === s.kimlik} disabled={kapali} onChange={() => onSec(s.kimlik)} style={radyoStili(secili === s.kimlik, 16)} />
            {s.ad}
          </label>
        )
      })}
    </div>
  )
}

export type DosyaSecimSonucu =
  // Dosyanın kendisini program bilir (dosya özelliği).
  | { tur: 'yeni'; saklama: DosyaSaklama }
  | { tur: 'dokuman'; kimlik: string }
  // ad: Görünen ad; yazılmadıysa ''.
  | { tur: 'internet'; adres: string; ad: string }

export interface DosyaBaglantiPenceresiOzellikleri {
  // Alanda alanın adı; tabloda "sütun adı · satırın ilk hücresi", ilk hücre boşsa yalnızca sütun adı.
  baslik: string
  // Alandaki kayıt. Verilirse seçili gelir ve düğmede "Değiştir" yazar.
  mevcut?: { tur: 'dokuman'; kimlik: string } | { tur: 'internet'; adres: string; ad: string }
  // mevcut verilemezken de düğmede "Değiştir" yazsın (F3-31c): bağlı doküman listeden kaldırılmış.
  degistir?: boolean
  // "Dosya seç" ile seçilen dosya; dosya penceresini program açar. agda değilse bağlantı kurulamaz.
  dosya: { ad: string; agda: boolean; eklenemez: boolean } | null
  onDosyaSec: () => void
  dokumanlar: readonly SecilebilenDokuman[]
  // Dosya kopyalanırken pencere açık kalır, yalnızca "Vazgeç" basılabilir.
  hazirlaniyor?: boolean
  // Ör. dosya kopyalanamadı ya da türü eklenemiyor. Yalnızca "Yeni dosya" seçiliyken görünür.
  uyari?: string | null
  // Seçilen dosyanın saklamaya göre değişen gri notu (F3-47), ör. 50 MB'tan büyük dosya. Seçili saklamanın notu görünür;
  // o saklamanın notu yoksa hiçbir şey görünmez.
  not?: Partial<Record<DosyaSaklama, string>>
  kapali?: boolean
  onOnay: (secim: DosyaSecimSonucu) => void
  onVazgec: () => void
}

type Secenek = DosyaSecimSonucu['tur']

export function DosyaBaglantiPenceresi(o: DosyaBaglantiPenceresiOzellikleri) {
  const { mevcut, dosya, dokumanlar, hazirlaniyor = false } = o
  const ilk: Secenek = mevcut?.tur ?? 'yeni'
  const [secenek, setSecenek] = useState<Secenek>(ilk)
  const [saklamaSecimi, setSaklama] = useState<DosyaSaklama>('kopya')
  const [dokuman, setDokuman] = useState(mevcut?.tur === 'dokuman' ? mevcut.kimlik : null)
  const [arama, setArama] = useState('')
  const [adres, setAdres] = useState(mevcut?.tur === 'internet' ? mevcut.adres : '')
  const [ad, setAd] = useState(mevcut?.tur === 'internet' ? mevcut.ad : '')
  const [adresUyarisi, setAdresUyarisi] = useState(false)
  const kimlik = useId()

  const saklama: DosyaSaklama = dosya?.agda === false ? 'kopya' : saklamaSecimi
  // Aramayla listeden çıkan doküman seçilmiş sayılmaz.
  const secilen = arananDokumanlar(dokumanlar, arama).find((d) => d.kimlik === dokuman)
  const sonuc: DosyaSecimSonucu | null =
    secenek === 'yeni' ? (dosya === null || dosya.eklenemez ? null : { tur: 'yeni', saklama })
    : secenek === 'dokuman' ? (secilen === undefined ? null : { tur: 'dokuman', kimlik: secilen.kimlik })
    : internetAdresiMi(adres) ? { tur: 'internet', adres: adres.trim(), ad: ad.trim() }
    : null
  const onayAdi = hazirlaniyor && saklama === 'kopya' ? 'Kopyalanıyor…' : mevcut || o.degistir ? 'Değiştir' : 'Ekle'

  return (
    <OnayPenceresi baslik={o.baslik} onayAdi={onayAdi} onayKapali={o.kapali || hazirlaniyor || sonuc === null} onOnay={() => sonuc !== null && o.onOnay(sonuc)} onVazgec={o.onVazgec}>
      <fieldset disabled={hazirlaniyor} style={{ minWidth: 0, margin: 0, padding: '8px 0 0', border: 'none' }}>
        <SecenekKartlari<Secenek>
          adGizli
          ad="Ne bağlansın"
          secili={secenek}
          onSec={setSecenek}
          secenekler={[
            {
              kimlik: 'yeni',
              ad: 'Yeni dosya',
              aciklama: 'Bilgisayarınızdan ya da ağdan seçin. Dokümanlar sekmesine de eklenir.',
              ek: (
                <div style={{ ...DIKEY, gap: 10 }}>
                  <DosyaSecimi adsiz dosyaAdi={dosya?.ad ?? null} onSec={o.onDosyaSec} />
                  <SaklamaSecimi secili={saklama} baglantiKapali={dosya?.agda === false} onSec={setSaklama} />
                  {o.not?.[saklama] && <p style={{ margin: 0, fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>{o.not[saklama]}</p>}
                  {o.uyari && <UyariSeridi tur="uyari">{o.uyari}</UyariSeridi>}
                </div>
              )
            },
            {
              kimlik: 'dokuman',
              ad: 'Projedeki bir doküman',
              aciklama: 'Dokümanlar sekmesindeki listeden seçin.',
              ek: <DokumanSecimi dokumanlar={dokumanlar} arama={arama} onArama={setArama} secili={dokuman} onSec={setDokuman} odaklan={ilk === 'dokuman'} />
            },
            {
              kimlik: 'internet',
              ad: 'İnternet adresi',
              aciklama: 'Tıklayınca tarayıcınızda açılır.',
              ek: (
                <div style={{ ...DIKEY, gap: 10 }}>
                  <div style={DIKEY}>
                    <label htmlFor={`${kimlik}-adres`} style={ETIKET}>
                      Adres
                      <Yildiz />
                    </label>
                    <div>
                      <input
                        id={`${kimlik}-adres`}
                        type="text"
                        inputMode="url"
                        spellCheck={false}
                        aria-required
                        aria-invalid={adresUyarisi}
                        data-odaklan={ilk === 'internet' || undefined}
                        value={adres}
                        onChange={(e) => {
                          setAdres(e.target.value)
                          setAdresUyarisi(false)
                        }}
                        // Uyarı yazarken değil, kutudan çıkınca görünür.
                        onBlur={() => setAdresUyarisi(adres.trim() !== '' && !HTTP.test(adres.trim()))}
                        style={KUTU}
                      />
                      <GirisHatasi metin={adresUyarisi ? 'Adres http:// ya da https:// ile başlamalıdır.' : null} />
                    </div>
                  </div>
                  <div style={DIKEY}>
                    <label htmlFor={`${kimlik}-ad`} style={ETIKET}>
                      Görünen ad
                    </label>
                    <input id={`${kimlik}-ad`} type="text" placeholder="İsteğe bağlı" value={ad} onChange={(e) => setAd(e.target.value)} style={KUTU} />
                  </div>
                </div>
              )
            }
          ]}
        />
      </fieldset>
    </OnayPenceresi>
  )
}
