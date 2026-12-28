import {
  BekleyenSiparisler,
  BolumSirasi,
  DurumOzeti,
  DurumOzetKarti,
  GecikenGorevler,
  OncelikliProjeler,
  SonAciklamalar,
  YaklasanGorevler,
  type GecikenGorev,
  type OncelikliProje
} from '../../../../ortak/arayuz/src/index'

// Genel Bakış'ın uydurma veriyle bütünü. Hem jsdom testinde hem gerçek tarayıcıda çizilir.
export const GECIKENLER: GecikenGorev[] = Array.from({ length: 11 }, (_, i) => ({
  kimlik: `g${i}`,
  ad: i === 0 ? 'Kolon-reaktif-standart-impürite siparişi' : `Geciken ${i}`,
  proje: `Ürün ${i % 6}`,
  projeKimligi: `p${i % 6}`,
  sorumlu: 'A. Deneme',
  planlananBitis: '2026-11-17',
  gecikme: 41 - i
}))

const proje = (i: number, ek: Partial<OncelikliProje> = {}): OncelikliProje => ({
  kimlik: `p${i}`,
  ad: `Ürün ${i} 50 mg Tablet`,
  tur: 'Jenerik',
  oncelik: i === 0 ? 1 : 2,
  durum: 'Devam ediyor',
  genel: { yuzde: 72, metin: '%72' },
  milestone: { yuzde: 62, metin: '10/16' },
  siradaki: { ad: 'Scale-up üretimi', planlananBitis: '2027-01-07' },
  hedefBitis: '2027-04-30',
  ...ek
})
export const PROJELER = [proje(0), proje(1, { durum: 'Beklemede' }), proje(2, { durum: 'Yarım kaldı', siradaki: null, hedefBitis: null }), proje(3, { durum: null, genel: { yuzde: null, metin: '' } }), ...[4, 5, 6, 7, 8, 9].map((i) => proje(i))]

export function GenelBakisOrnegi({ bildir, bos = false }: { bildir: (ne: string, kimlik?: string) => void; bos?: boolean }) {
  const l = <T,>(dizi: T[]) => (bos ? [] : dizi)
  return (
    <>
      <DurumOzeti sik>
        <DurumOzetKarti sik ad="Toplam proje" sayi={28} onTikla={() => bildir('durum', 'Toplam')} />
        {(['baslamadi', 'suruyor', 'beklemede', 'tamamlandi', 'pasif'] as const).map((n, i) => (
          <DurumOzetKarti sik key={n} nokta={n} ad={['Başlamadı', 'Devam ediyor', 'Beklemede', 'Tamamlandı', 'Yarım kaldı / İptal'][i]} sayi={i} onTikla={() => bildir('durum', n)} />
        ))}
      </DurumOzeti>
      <BolumSirasi>
        <GecikenGorevler gorevler={l(GECIKENLER)} onAc={(g) => bildir('geciken', g.kimlik)} onTumu={() => bildir('gecikenler')} />
        <YaklasanGorevler
          gorevler={l([0, 1, 3, 14].map((kalan) => ({ kimlik: `y${kalan}`, ad: `Yaklaşan ${kalan}`, proje: 'Ürün 1', sorumlu: 'B. Deneme', planlananBitis: '2026-12-28', kalan })))}
          onAc={(g) => bildir('yaklasan', g.kimlik)}
          onEkran={() => bildir('gorevler')}
        />
      </BolumSirasi>
      <BolumSirasi>
        <OncelikliProjeler projeler={l(PROJELER)} toplam={28} onAc={(p) => bildir('proje', p.kimlik)} onTumu={() => bildir('projeler')} />
      </BolumSirasi>
      <BolumSirasi>
        <BekleyenSiparisler
          siparisler={l([
            { kimlik: 's1', ad: 'Etkin madde · Madde A', proje: 'Ürün 1', siparisTarihi: '2026-11-02', tahminiGelis: '2026-12-21', gunuGecti: true },
            { kimlik: 's2', ad: 'Laktoz monohidrat', proje: 'Ürün 2', siparisTarihi: null, tahminiGelis: null, gunuGecti: false }
          ])}
          onAc={(s) => bildir('siparis', s.kimlik)}
          onEkran={() => bildir('tedarik')}
        />
        <SonAciklamalar
          aciklamalar={l([1, 2, 3, 4, 5, 6].map((i) => ({ kimlik: `a${i}`, proje: `Ürün ${i}`, kutu: 'Formülasyon', tarih: '2026-12-28', metin: i === 1 ? 'Uzun açıklama. '.repeat(60) : 'Kısa açıklama.' })))}
          onAc={(a) => bildir('aciklama', a.kimlik)}
        />
      </BolumSirasi>
    </>
  )
}
