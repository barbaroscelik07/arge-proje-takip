import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react'
import { AsamaBasligi, OnayPenceresi, RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from '@arge/arayuz'
import type { AktarimCevabi, AktarimDegisikligi, AktarimDurumu, AktarimKutusu, AktarimOnizlemeProjesi } from '../../kopru'
import { AktarimDosyalari } from './AktarimDosyalari'
import { AktarimOnizlemesi } from './AktarimOnizlemesi'

// F3-19, F3-20: "Excel'den aktar" ekranı (TASARIM.md "Excel'den aktarma ekranları"): 1 Dosyalar, 2 Önizleme. Dosyalar,
// eşleştirme ve cevaplar ana süreçteki oturumdadır (aktarimOturumu.ts); ekran onun son halini gösterir. Bu iki aşamada
// hiçbir projeye yazılmaz. Cevap verilmişse ekrandan çıkarken sorulur.
const ASAMALAR = ['Dosyalar', 'Önizleme', 'Aktarım'] as const
const BOS: AktarimDurumu = { dosyaSayisi: { timeline: 0, durum: 0 }, uyarilar: [], satirlar: [], eslesmemis: { timeline: [], durum: [] }, projeler: [], taninmayan: [], onizlenebilir: false, cevapVar: false }
const ACIKLAMALAR = {
  dosyalar: 'Dosyaları ait olduğu kutuya sürükleyin; program aynı ürünün iki dosyasını eşleştirir. Asıl dosyalar değişmez.',
  onizleme: 'Henüz hiçbir şey yazılmadı. Soruları yanıtlayın, bilgileri gözden geçirin.'
} as const

export interface AktarimEkraniOzellikleri {
  duzenlemeAcik: boolean
  cikis: MutableRefObject<() => void> // menüden Projeler'e basılınca çağrılır: gerekiyorsa sorar, sonra kapatır
  onKapat: () => void
  onAktar?: (satirlar: string[]) => void // F3-21; verilmezse aktarım başlatılamaz
}

export function AktarimEkrani({ duzenlemeAcik, cikis, onKapat, onAktar }: AktarimEkraniOzellikleri) {
  const [durum, setDurum] = useState(BOS)
  const [okunuyor, setOkunuyor] = useState(false)
  const [hazirlaniyor, setHazirlaniyor] = useState(false)
  const [okunamadi, setOkunamadi] = useState(false)
  const [projeler, setProjeler] = useState<AktarimOnizlemeProjesi[] | null>(null) // null: Dosyalar aşaması
  const [secili, setSecili] = useState('')
  const [cikisSoruluyor, setCikisSoruluyor] = useState(false)
  const sonIstek = useRef(0) // art arda isteklerde geç gelen eski yanıt kullanılmaz

  const durumAl = useCallback((istek: Promise<AktarimDurumu>): Promise<void> => {
    const bu = ++sonIstek.current
    return istek.then((d) => bu === sonIstek.current && setDurum(d)).then(() => undefined, () => undefined)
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
  const asama = projeler === null ? 'dosyalar' : 'onizleme'
  useEffect(() => {
    document.documentElement.scrollTop = 0
  }, [asama])

  const cik = (): void => ((projeler === null ? durum.cevapVar : projeler.some((p) => p.cevaplandi)) ? setCikisSoruluyor(true) : onKapat())
  cikis.current = cik

  const ekle = async (kutu: AktarimKutusu, yollar: string[]): Promise<void> => {
    if (yollar.length === 0) return
    setOkunuyor(true)
    await durumAl(window.arge.aktarimDosyaEkle(kutu, yollar))
    setOkunuyor(false)
  }
  const degistir = (d: AktarimDegisikligi): void => void durumAl(window.arge.aktarimDegistir(d))

  const onizle = async (): Promise<void> => {
    setHazirlaniyor(true)
    setOkunamadi(false)
    const s = await window.arge.aktarimOnizle().catch(() => ({ hata: 'OKUNAMADI' }))
    setHazirlaniyor(false)
    if ('hata' in s) return setOkunamadi(true)
    setProjeler(s.projeler)
    setSecili((k) => (s.projeler.some((p) => p.kimlik === k) ? k : (s.projeler[0]?.kimlik ?? '')))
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
    if (p !== null && sonCevap.current.get(satir) === bu) setProjeler((l) => l?.map((x) => (x.kimlik === satir ? p : x)) ?? null)
  }, [])

  return (
    <>
      <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
        <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
          <button type="button" onClick={cik} style={{ padding: 0, border: 'none', background: 'transparent', font: 'inherit', fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.baglanti, cursor: 'pointer' }}>
            ← Projeler
          </button>
          <h1 style={{ margin: 0, fontSize: YAZI_BOYUTU.sayfaBasligi, fontWeight: YAZI_KALINLIGI.kalin }}>Excel'den aktar</h1>
          <p style={{ margin: 0, fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>{ACIKLAMALAR[asama]}</p>
        </div>
        <AsamaBasligi ad="Aktarım aşamaları" asamalar={ASAMALAR} secili={projeler === null ? 0 : 1} />
      </header>
      {projeler === null ? (
        <AktarimDosyalari durum={durum} okunuyor={okunuyor} hazirlaniyor={hazirlaniyor} okunamadi={okunamadi} onEkle={(kutu, yollar) => void ekle(kutu, yollar)} onDegistir={degistir} onVazgec={cik} onOnizle={() => void onizle()} />
      ) : (
        <AktarimOnizlemesi projeler={projeler} secili={secili} onSec={setSecili} onCevap={cevapla} duzenlemeAcik={duzenlemeAcik} onGeri={geri} onAktar={onAktar} />
      )}
      {cikisSoruluyor && (
        <OnayPenceresi baslik="Aktarımdan çıkılsın mı?" onayAdi="Çık" onOnay={onKapat} onVazgec={() => setCikisSoruluyor(false)}>
          Verdiğiniz yanıtlar silinir. Projelere hiçbir şey yazılmadı.
        </OnayPenceresi>
      )}
    </>
  )
}
