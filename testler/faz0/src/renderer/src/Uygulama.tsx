// Faz 0 test programı sade arayüzle yapılır (KARARLAR 13.12.2026); yalnızca G2 ve G4 uygulanır.
// F0-05: Sürüm numarası paket ayarlarından okunur; imza tek satırda ve büyük harfe çevrilmeden görünür.
// F0-06: Açılışta ağ klasörünün yolu sorulur; yol seçilmeden test ekranı açılmaz.
// F0-07: Test ekranında sonuç listesi var.
// F0-08 – F0-11, F0-13 – F0-18: Klasör seçilince testler sırayla çalışır; her sonuç listeye eklenir.
// F0-12: Eşzamanlı yazma testi düğmeyle başlar; sonucu da listeye eklenir.
import { useState } from 'react'
import { version } from '../../../package.json'
import type { TestSonucu } from '../../kopru'
import { sonucMetni } from './sonucListesi'

export const IMZA = 'Design by Barbaros ÇELİK'

export function KlasorSecimEkrani(props: { onSecildi: (testKlasoru: string) => void }): JSX.Element {
  const [hata, setHata] = useState<string | null>(null)
  const [bekliyor, setBekliyor] = useState(false)

  async function sec(): Promise<void> {
    setBekliyor(true)
    setHata(null)
    try {
      const sonuc = await window.faz0.klasorSec()
      if (sonuc.durum === 'tamam') props.onSecildi(sonuc.testKlasoru)
      else if (sonuc.durum === 'hata') setHata(sonuc.mesaj)
    } finally {
      setBekliyor(false)
    }
  }

  return (
    <section id="faz0-klasor-secimi" style={{ padding: 24 }}>
      <p>Testlere başlamak için ağ klasörünü seçin. Program bu klasörde yalnızca faz0_test alt klasörüne yazar.</p>
      <button type="button" onClick={sec} disabled={bekliyor}>
        Klasör seç
      </button>
      {hata && <p id="faz0-klasor-hatasi">Klasör açılamadı: {hata}</p>}
    </section>
  )
}

// F0-07: Sonuç listesi tek bir seçilip kopyalanabilir metindir (salt okunur metin kutusu).
// F0-12, F0-44: "Eşzamanlı yazma" düğmesi; test 30 artış sürer, bu sırada düğme kapalıdır.
// F0-20: "MILESTONE testi" düğmesi; kullanıcı MILESTONE.xlsx dosyasını seçer.
// F0-32: "Tanı testi" düğmesi; her deneme listeye ayrı satır olarak eklenir.
// F0-46: "Liste ölçümü" düğmesi; her ölçüm ayrı satırdır, çalışırken düğme kapalıdır.
export function TestEkrani(props: {
  testKlasoru: string
  sonuclar: TestSonucu[]
  eszamanliCalisiyor?: boolean
  onEszamanliYazma?: () => void
  onMilestoneTesti?: () => void
  taniCalisiyor?: boolean
  onTaniTesti?: () => void
  listeCalisiyor?: boolean
  onListeOlcumu?: () => void
}): JSX.Element {
  return (
    <section id="faz0-test-ekrani" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <p style={{ margin: 0 }}>
        Test klasörü: <span id="faz0-test-klasoru">{props.testKlasoru}</span>
      </p>
      <p style={{ margin: 0 }}>
        <button type="button" id="faz0-eszamanli-yazma" onClick={props.onEszamanliYazma} disabled={props.eszamanliCalisiyor === true}>
          Eşzamanlı yazma
        </button>
        {props.eszamanliCalisiyor === true && <span> Çalışıyor (30 artış)…</span>}{' '}
        <button type="button" id="faz0-milestone-testi" onClick={props.onMilestoneTesti}>
          MILESTONE testi
        </button>{' '}
        <button type="button" id="faz0-tani-testi" onClick={props.onTaniTesti} disabled={props.taniCalisiyor === true}>
          Tanı testi
        </button>
        {props.taniCalisiyor === true && <span> Tanı testi çalışıyor…</span>}{' '}
        <button type="button" id="faz0-liste-olcumu" onClick={props.onListeOlcumu} disabled={props.listeCalisiyor === true}>
          Liste ölçümü
        </button>
        {props.listeCalisiyor === true && <span> Liste ölçümü çalışıyor…</span>}
      </p>
      <label htmlFor="faz0-sonuc-listesi">Sonuçlar (ad | Geçti/Kaldı | süre | bilgi | hata)</label>
      <textarea
        id="faz0-sonuc-listesi"
        readOnly
        rows={12}
        value={sonucMetni(props.sonuclar)}
        placeholder="Henüz sonuç yok."
        style={{ fontFamily: 'monospace', fontSize: 13, width: '100%', boxSizing: 'border-box' }}
      />
    </section>
  )
}

export function Uygulama(): JSX.Element {
  const [testKlasoru, setTestKlasoru] = useState<string | null>(null)
  const [sonuclar, setSonuclar] = useState<TestSonucu[]>([])
  const [eszamanliCalisiyor, setEszamanliCalisiyor] = useState(false)
  const [taniCalisiyor, setTaniCalisiyor] = useState(false)
  const [listeCalisiyor, setListeCalisiyor] = useState(false)

  async function klasorSecildi(yol: string): Promise<void> {
    setTestKlasoru(yol)
    for (const test of [
      window.faz0.okumaYazmaTesti,
      window.faz0.adDegistirmeTesti,
      window.faz0.kilitTesti,
      window.faz0.kilitSureAsimiTesti,
      window.faz0.ozetUretimi,
      window.faz0.ozetOkuma,
      window.faz0.durumDosyasiTesti,
      window.faz0.durumDosyasiElectronTesti,
      window.faz0.surumKontrolu,
      window.faz0.yeniSurumuKopyala,
      window.faz0.surumeGecis
    ]) {
      const sonuc = await test()
      setSonuclar((onceki) => [...onceki, sonuc])
    }
  }

  async function taniTesti(): Promise<void> {
    setTaniCalisiyor(true)
    try {
      const satirlar = await window.faz0.taniTesti()
      setSonuclar((onceki) => [...onceki, ...satirlar])
    } finally {
      setTaniCalisiyor(false)
    }
  }

  async function listeOlcumu(): Promise<void> {
    setListeCalisiyor(true)
    try {
      const satirlar = await window.faz0.listeOlcumu()
      setSonuclar((onceki) => [...onceki, ...satirlar])
    } finally {
      setListeCalisiyor(false)
    }
  }

  async function milestoneTesti(): Promise<void> {
    const sonuc = await window.faz0.milestoneTesti()
    if (sonuc !== null) setSonuclar((onceki) => [...onceki, sonuc])
  }

  async function eszamanliYazma(): Promise<void> {
    setEszamanliCalisiyor(true)
    try {
      const sonuc = await window.faz0.eszamanliYazmaTesti()
      setSonuclar((onceki) => [...onceki, sonuc])
    } finally {
      setEszamanliCalisiyor(false)
    }
  }

  return (
    <div id="faz0-uygulama" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', fontFamily: 'sans-serif' }}>
      <main style={{ flex: 1 }}>
        {testKlasoru === null ? <KlasorSecimEkrani onSecildi={klasorSecildi} /> : (
          <TestEkrani
            testKlasoru={testKlasoru}
            sonuclar={sonuclar}
            eszamanliCalisiyor={eszamanliCalisiyor}
            onEszamanliYazma={eszamanliYazma}
            onMilestoneTesti={milestoneTesti}
            taniCalisiyor={taniCalisiyor}
            onTaniTesti={taniTesti}
            listeCalisiyor={listeCalisiyor}
            onListeOlcumu={listeOlcumu}
          />
        )}
      </main>
      <footer style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', fontSize: 12 }}>
        <span id="faz0-surum">Sürüm {version}</span>
        <span id="faz0-imza" style={{ whiteSpace: 'nowrap', textTransform: 'none' }}>
          {IMZA}
        </span>
      </footer>
    </div>
  )
}
