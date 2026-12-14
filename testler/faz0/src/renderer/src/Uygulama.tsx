// Faz 0 test programı sade arayüzle yapılır (KARARLAR 13.12.2026); yalnızca G2 ve G4 uygulanır.
// F0-05: Sürüm numarası paket ayarlarından okunur; imza tek satırda ve büyük harfe çevrilmeden görünür.
// F0-06: Açılışta ağ klasörünün yolu sorulur; yol seçilmeden test ekranı açılmaz.
// F0-07: Test ekranında sonuç listesi var.
// F0-08 – F0-11: Klasör seçilince testler sırayla çalışır; her sonuç listeye eklenir.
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
export function TestEkrani(props: { testKlasoru: string; sonuclar: TestSonucu[] }): JSX.Element {
  return (
    <section id="faz0-test-ekrani" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <p style={{ margin: 0 }}>
        Test klasörü: <span id="faz0-test-klasoru">{props.testKlasoru}</span>
      </p>
      <label htmlFor="faz0-sonuc-listesi">Sonuçlar (ad | Geçti/Kaldı | süre | hata)</label>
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

  async function klasorSecildi(yol: string): Promise<void> {
    setTestKlasoru(yol)
    for (const test of [
      window.faz0.okumaYazmaTesti,
      window.faz0.adDegistirmeTesti,
      window.faz0.kilitTesti,
      window.faz0.kilitSureAsimiTesti
    ]) {
      const sonuc = await test()
      setSonuclar((onceki) => [...onceki, sonuc])
    }
  }

  return (
    <div id="faz0-uygulama" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', fontFamily: 'sans-serif' }}>
      <main style={{ flex: 1 }}>
        {testKlasoru === null ? <KlasorSecimEkrani onSecildi={klasorSecildi} /> : <TestEkrani testKlasoru={testKlasoru} sonuclar={sonuclar} />}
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
