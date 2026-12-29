import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react'
import { AsamaBasligi, OnayPenceresi, RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from '@arge/arayuz'
import type { AktarimCevabi, AktarimDegisikligi, AktarimDurumu, AktarimIlerlemesi, AktarimKutusu, AktarimOnizlemeProjesi } from '../../kopru'
import { AktarimDosyalari } from './AktarimDosyalari'
import { AktarimOnizlemesi } from './AktarimOnizlemesi'
import { AktarimSonuclari } from './AktarimSonuclari'

// F3-19 – F3-21: "Excel'den aktar" ekranı (TASARIM.md "Excel'den aktarma ekranları"): 1 Dosyalar, 2 Önizleme, 3 Aktarım. Dosyalar,
// eşleştirme ve cevaplar ana süreçteki oturumdadır (aktarimOturumu.ts); ekran onun son halini gösterir. İlk iki aşamada
// hiçbir projeye yazılmaz; cevap verilmişse ekrandan çıkarken sorulur. Aktarım ana süreçte yürür (aktarimIsi.ts) ve program
// durumuyla gelir: ekrandan çıkılsa da sürer, ekran yeniden açılınca kaldığı yerden görünür.
const ASAMALAR = ['Dosyalar', 'Önizleme', 'Aktarım'] as const
const BOS: AktarimDurumu = { sira: 0, dosyaSayisi: { timeline: 0, durum: 0 }, uyarilar: [], satirlar: [], eslesmemis: { timeline: [], durum: [] }, projeler: [], taninmayan: [], onizlenebilir: false, cevapVar: false }
const ACIKLAMALAR = {
  dosyalar: 'Dosyaları ait olduğu kutuya sürükleyin; program aynı ürünün iki dosyasını eşleştirir. Asıl dosyalar değişmez.',
  onizleme: 'Henüz hiçbir şey yazılmadı. Soruları yanıtlayın, bilgileri gözden geçirin.',
  aktarim: 'Projeler sırayla yazılır. Bir projedeki sorun ötekileri durdurmaz.'
} as const

export interface AktarimEkraniOzellikleri {
  duzenlemeAcik: boolean
  cikis: MutableRefObject<(sonra: () => void) => void> // menüden başka ekrana geçilince çağrılır: gerekiyorsa sorar, sonra kapatır
  onKapat: () => void
  aktarim: AktarimIlerlemesi | null // süren ya da sonucu kapatılmamış aktarım
  onProjeAc: (kimlik: string) => void
}

export function AktarimEkrani({ duzenlemeAcik, cikis, onKapat, aktarim, onProjeAc }: AktarimEkraniOzellikleri) {
  const [durum, setDurum] = useState(BOS)
  const [okunuyor, setOkunuyor] = useState(false)
  const [hazirlaniyor, setHazirlaniyor] = useState(false)
  const [okunamadi, setOkunamadi] = useState(false)
  const [projeler, setProjeler] = useState<AktarimOnizlemeProjesi[] | null>(null) // null: Dosyalar aşaması
  const [hazirlanan, setHazirlanan] = useState(0) // kaçıncı önizleme; yeniden hazırlanınca ekrandaki yanıtlar sıfırlanır
  const [secili, setSecili] = useState('')
  const [cikisSorusu, setCikisSorusu] = useState<{ sonra: () => void } | null>(null)
  const [baslatiliyor, setBaslatiliyor] = useState(false)

  const durumAl = useCallback((istek: Promise<AktarimDurumu>): Promise<void> => {
    // Uzun süren dosya okuması, sonradan yapılan değişiklikten geç dönebilir: hangisi yeniyse o kalır.
    return istek.then((d) => setDurum((eski) => (d.sira > eski.sira ? d : eski))).then(() => undefined, () => undefined)
  }, [])
  useEffect(() => {
    void durumAl(window.arge.aktarimAc())
    return () => void window.arge.aktarimKapat()
  }, [durumAl])
  // Kutunun dışına bırakılan dosyayı pencere açmaya çalışmasın.
  useEffect(() => {
    const engelle = (o: DragEvent): void => {
      if (o.defaultPrevented) return
      o.preventDefault()
      if (o.dataTransfer) o.dataTransfer.dropEffect = 'none'
    }
    window.addEventListener('dragover', engelle)
    window.addEventListener('drop', engelle)
    return () => {
      window.removeEventListener('dragover', engelle)
      window.removeEventListener('drop', engelle)
    }
  }, [])
  const asama = aktarim !== null ? 'aktarim' : projeler === null ? 'dosyalar' : 'onizleme'
  useEffect(() => {
    document.documentElement.scrollTop = 0
  }, [asama])

  const cik = (sonra: () => void = () => undefined): void => {
    if (aktarim === null && (projeler === null ? durum.cevapVar : projeler.some((p) => p.cevaplandi))) return setCikisSorusu({ sonra })
    onKapat()
    sonra()
  }
  cikis.current = cik

  const ekle = async (kutu: AktarimKutusu, yollar: string[]): Promise<void> => {
    if (yollar.length === 0) return
    setOkunuyor(true)
    await durumAl(window.arge.aktarimDosyaEkle(kutu, yollar))
    setOkunuyor(false)
  }
  const degistir = (d: AktarimDegisikligi): void => void durumAl(window.arge.aktarimDegistir(d))

  const onizle = useCallback(async (): Promise<void> => {
    setHazirlaniyor(true)
    setOkunamadi(false)
    const s = await window.arge.aktarimOnizle().catch(() => ({ hata: 'OKUNAMADI' }))
    setHazirlaniyor(false)
    if ('projeler' in s) {
      setProjeler(s.projeler)
      setHazirlanan((n) => n + 1)
      return setSecili((k) => (s.projeler.some((p) => p.kimlik === k) ? k : (s.projeler[0]?.kimlik ?? '')))
    }
    setProjeler(null)
    if ('durum' in s) await durumAl(Promise.resolve(s.durum))
    else setOkunamadi(true)
  }, [durumAl])
  const aktar = async (satirlar: string[]): Promise<void> => {
    setBaslatiliyor(true)
    const basladi = await window.arge.aktarimBaslat(satirlar).catch(() => false)
    if (!basladi) await onizle() // önizleme artık geçerli değil: yeniden hazırlanır, hiçbir şey yazılmadı
    setBaslatiliyor(false)
  }
  const geri = (): void => {
    const cevapVar = projeler?.some((p) => p.cevaplandi) === true
    setDurum((d) => ({ ...d, cevapVar }))
    setProjeler(null)
  }
  const sonCevap = useRef(new Map<string, number>())
  const cevapla = useCallback(async (satir: string, c: AktarimCevabi): Promise<void> => {
    const bu = (sonCevap.current.get(satir) ?? 0) + 1
    sonCevap.current.set(satir, bu)
    const p = await window.arge.aktarimCevapla(satir, c).catch(() => null)
    if (sonCevap.current.get(satir) !== bu) return
    if (p !== null) setProjeler((l) => l?.map((x) => (x.kimlik === satir ? p : x)) ?? null)
    else await onizle() // cevap kaydedilemedi: ekran kaydedilmemiş yanıtı işaretli göstermesin
  }, [onizle])

  return (
    <>
      <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
        <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
          <button type="button" onClick={() => cik()} style={{ padding: 0, border: 'none', background: 'transparent', font: 'inherit', fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.baglanti, cursor: 'pointer' }}>
            ← Projeler
          </button>
          <h1 style={{ margin: 0, fontSize: YAZI_BOYUTU.sayfaBasligi, fontWeight: YAZI_KALINLIGI.kalin }}>Excel'den aktar</h1>
          <p style={{ margin: 0, fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>{ACIKLAMALAR[asama]}</p>
        </div>
        <AsamaBasligi ad="Aktarım aşamaları" asamalar={ASAMALAR} secili={Object.keys(ACIKLAMALAR).indexOf(asama)} />
      </header>
      {aktarim !== null ? (
        <AktarimSonuclari aktarim={aktarim} onProjeAc={onProjeAc} onProjeler={() => void window.arge.aktarimBitir().finally(onKapat)} />
      ) : projeler === null ? (
        <AktarimDosyalari durum={durum} okunuyor={okunuyor} hazirlaniyor={hazirlaniyor} okunamadi={okunamadi} onEkle={(kutu, yollar) => void ekle(kutu, yollar)} onDegistir={degistir} onVazgec={() => cik()} onOnizle={() => void onizle()} />
      ) : (
        <AktarimOnizlemesi key={hazirlanan} projeler={projeler} secili={secili} onSec={setSecili} onCevap={cevapla} duzenlemeAcik={duzenlemeAcik && !baslatiliyor} onGeri={geri} onAktar={(satirlar) => void aktar(satirlar)} />
      )}
      {cikisSorusu !== null && (
        <OnayPenceresi baslik="Aktarımdan çıkılsın mı?" onayAdi="Çık" onOnay={() => (onKapat(), cikisSorusu.sonra())} onVazgec={() => setCikisSorusu(null)}>
          Verdiğiniz yanıtlar silinir. Projelere hiçbir şey yazılmadı.
        </OnayPenceresi>
      )}
    </>
  )
}
