import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { RENKLER, TEMEL_STIL, YAZI_BOYUTU, YAZI_KALINLIGI, YAZI_TIPI } from '../../../ortak/arayuz'

const PAKET = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'ortak', 'arayuz')
const CSS = readFileSync(join(PAKET, 'src', 'yaziTipi.css'), 'utf8')

// Tasarım sayfasındaki altı A4 ekranında (Seçenek A4; Proje kartı · Bilgiler, Etkin Madde, Görevler, Milestone,
// Tedarik) geçen renkler, ekranların kaynağından 21.12.2026'da çıkarıldı. İki renk bilerek alınmadı:
//   #5C4500 ("Beklemede" yazısı): sarının yanında lacivert kuralı (G3) için yerine #0F1B2D kullanılıyor (F2-07).
//   #142A4F (yalnızca Milestone ekranının menüsü): menü rengi grafittir (#1F2933; G1 ve diğer beş ekran).
const A4_RENKLERI = `
  0E7490 0F1B2D 134E5E 155E75 15803D 166534 16A34A 1D4ED8 1F2933 22B8CF 2563EB 334155 3B4654 3F4A5C 4A5565 4ADE80
  5B6576 64748B 94A3B8 B42318 B4BDC8 B6BFCB B8C2D0 BEE7EF D6DCE3 DCE2EC DCE7FB DDE3ED E0A800 E2E7EF E3ECFB E3F4EA
  E5E8EC E6F6F9 E7C24A E7EBF2 ECF7F9 EEF1F5 F4F5F7 F8FAFC F8FCFD FFF1BF FFFFFF`
  .trim().split(/\s+/).map((r) => `#${r}`)

// O altı ekranda bulunmayıp TASARIM.md'de yazılı olan renkler: "Yarım kaldı" etiketinin zemini (F2-11b) ve Zaman
// Çizelgesi'ndeki planlanan çubuk (F6-05; "Kartlar ve Zaman Çizelgesi" 6).
const TASARIM_RENKLERI = ['#E2E8F0', '#BFE7EE']

describe('A4 teması (F2-05)', () => {
  it('ana renkler: grafit #1F2933, camgöbeği #22B8CF (G1)', () => {
    expect(RENKLER.grafit).toBe('#1F2933')
    expect(RENKLER.camgobegi).toBe('#22B8CF')
  })

  it('temadaki renkler A4 ekranlarındaki ve TASARIM.md içindeki renklerle aynı: eksik ya da fazla renk yok', () => {
    expect([...new Set<string>(Object.values(RENKLER))].sort()).toEqual([...A4_RENKLERI, ...TASARIM_RENKLERI].sort())
  })

  it('yazı tipi, boyutlar ve kalınlıklar A4 ile aynı', () => {
    expect(YAZI_TIPI).toBe("'IBM Plex Sans', system-ui, sans-serif")
    expect(Object.values(YAZI_BOYUTU)).toEqual([12, 12.5, 13, 13.5, 14, 16, 18, 26, 30])
    expect(Object.values(YAZI_KALINLIGI)).toEqual([400, 500, 600, 700])
    expect(TEMEL_STIL).toMatchObject({ fontFamily: YAZI_TIPI, color: '#0F1B2D', background: '#F4F5F7' })
  })
})

describe('gömülü yazı tipi (F2-05, F5)', () => {
  const adresler = [...CSS.matchAll(/url\('([^']+)'\)/g)].map((m) => m[1])

  it('dört kalınlığın Türkçe harfleri de içeren dosyaları paketin içinde', () => {
    for (const kalinlik of Object.values(YAZI_KALINLIGI)) {
      for (const kume of ['latin', 'latin-ext']) {
        expect(adresler).toContain(`../yazi_tipi/ibm-plex-sans-${kume}-${kalinlik}-normal.woff2`)
      }
    }
    expect(adresler).toHaveLength(8)
    for (const adres of adresler) {
      const dosya = join(PAKET, 'src', adres)
      expect(existsSync(dosya), adres).toBe(true)
      expect(readFileSync(dosya).subarray(0, 4).toString('latin1'), adres).toBe('wOF2')
      // Vite 4 KB'tan küçük dosyaları data: adresine çevirir; programın güvenlik ayarı (CSP) bunu yüklemez.
      expect(statSync(dosya).size, adres).toBeGreaterThan(4096)
    }
  })

  it('lisans dosyası yazı tipinin yanında', () => {
    expect(readFileSync(join(PAKET, 'yazi_tipi', 'OFL.txt'), 'utf8')).toMatch(/SIL Open Font License, Version 1\.1/i)
  })

  it('paketin kaynağında internet adresi yok', () => {
    const kaynaklar = readdirSync(join(PAKET, 'src'), { recursive: true, encoding: 'utf8' }).filter((d) => /\.(tsx?|css)$/.test(d))
    expect(kaynaklar.length).toBeGreaterThan(0)
    for (const kaynak of kaynaklar) {
      // DosyaAlani'ndeki onaylı uyarı "http:// ya da https://" yazar (F3-27); orada arkasından sunucu adı gelen, yani
      // gerçek bir adres aranır.
      const adres = kaynak === 'DosyaAlani.tsx' ? /https?:\/\/[^\s/]|url\(\s*['"]?\/\//i : /https?:|url\(\s*['"]?\/\//i
      expect(readFileSync(join(PAKET, 'src', kaynak), 'utf8'), kaynak).not.toMatch(adres)
    }
  })
})
