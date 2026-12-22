import { randomBytes } from 'node:crypto'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { agKlasoruneUlasilamiyor } from './baglantiAyari'
import { bakimDurumu, bekleyenleriGonder, VERI_SEMA_SURUMU } from '@arge/veri'
import type { ArayuzBaglantiDurumu, ArayuzProje, ProgramDurumu } from '../kopru'
import { bekleyenKlasoru, ozetiYenile, type VeriOrtami } from './veriIsleyicileri'

// F2-23: Uyarıların kaynağı olan durumları izler (Faz 2 dikkat notları). Ana süreçte tutulur; değişince arayüze
// bildirilir, arayüz uyarıları gösterir (renderer/src/uyariKurallari.ts).
// - Ağ klasörüne ulaşılabilirlik ve bakım durumu her denetimde yeniden okunur (sistem\ okunamıyorsa bakım
//   "bilinmiyor": veri katmanı hiçbir şeyi ağa yazmaz, kayıtlar bekler).
// - Her denetimde bekleyen kayıtlar gönderilir (F1-21); ağa yazılan kayıtların projelerinin özeti yeniden üretilir
//   (TASARIM.md "Genel bakış ekranının okuma yöntemi" 3). Gönderim yerel diske yazılamadığı için durursa (ör. disk dolu)
//   "yerel disk" uyarısı; bir kayıt daha yeni şemalı bölüme gidemediği için bekliyorsa "güncelleme gerekiyor" uyarısı.
//   Gönderimin hata vermeden bitmesi diskin düzeldiği anlamına gelmez (gönderilecek kayıt yoksa ya da bakım açıksa
//   diske hiç yazılmaz). Yerel disk uyarısı açıkken her denetimde yerel bekleyen\ klasörüne küçük bir deneme dosyası
//   yazılıp hemen silinir; yazma başarılıysa uyarı kalkar, değilse kalır. Ağa hiçbir şey yazılmaz (KARARLAR.md
//   22.12.2026 09:18). Bir kayıt bekleyen\ klasörüne yazılabildiğinde de uyarı kalkar.
// - Açılan projede bozuk dosya ya da daha yeni şemalı bölüm varsa ilgili uyarı (projeOkundu).

// Yerel klasöre küçük bir deneme dosyası yazar ve hemen siler. Yazılabiliyorsa null, yazılamıyorsa hata kodu. Dosya adı
// bekleyen kayıt ve eşleşme dosyalarının adlarına benzemez (veri katmanı onu görmez).
export async function yerelYazmaDenemesi(klasor: string): Promise<string | null> {
  const dosya = join(klasor, `yazma_denemesi_${randomBytes(4).toString('hex')}.tmp`)
  try {
    await mkdir(klasor, { recursive: true })
    await writeFile(dosya, 'deneme', { flag: 'wx' })
  } catch (e) {
    return (e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata'
  }
  await rm(dosya, { force: true }).catch(() => undefined)
  return null
}

export class ProgramDurumuIzleyici {
  private d: ProgramDurumu

  constructor(
    private readonly o: VeriOrtami | null,
    baglanti: ArayuzBaglantiDurumu,
    private readonly degisti?: () => void
  ) {
    this.d = { baglanti, bakim: 'kapalı', yerelDiskHatasi: null, guncellemeGerekiyor: false, bozukDosyaOlanProjeler: [] }
  }

  durum(): ProgramDurumu {
    return structuredClone(this.d)
  }

  private guncelle(parca: Partial<ProgramDurumu>): void {
    const yeni = { ...this.d, ...parca }
    if (JSON.stringify(yeni) === JSON.stringify(this.d)) return
    this.d = yeni
    this.degisti?.()
  }

  // Ağa ulaşılabilirlik, bakım durumu ve bekleyen kayıtların gönderimi.
  async denetle(): Promise<void> {
    if (this.o === null) return
    const ulasilamiyor = (await agKlasoruneUlasilamiyor(this.o.agYolu)) !== null
    const bakim = ulasilamiyor ? this.d.bakim : (await bakimDurumu(this.o.agYolu)).durum
    let yerelDiskHatasi = this.d.yerelDiskHatasi
    let guncellemeGerekiyor = this.d.guncellemeGerekiyor
    // Uyarı açıksa yerel klasöre yazılabildiği deneme dosyasıyla görülür (gönderimin hatasız bitmesine bakılmaz).
    if (yerelDiskHatasi !== null) yerelDiskHatasi = await yerelYazmaDenemesi(bekleyenKlasoru(this.o))
    if (!ulasilamiyor) {
      try {
        const g = await bekleyenleriGonder(this.o.agYolu, bekleyenKlasoru(this.o), { bakimKoku: this.o.agYolu })
        if (g.guncellemeGerekiyor.length > 0) guncellemeGerekiyor = true
        const projeler = new Set(g.gonderilenler.map((k) => k.hedef.split('/')).filter((p) => p.length === 2 && p[0] === 'projeler').map((p) => p[1]))
        for (const kimlik of [...projeler].sort()) await ozetiYenile(this.o, kimlik)
      } catch (e) {
        yerelDiskHatasi = (e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata'
      }
    }
    this.guncelle({ baglanti: ulasilamiyor ? 'ulaşılamıyor' : 'hazır', bakim, yerelDiskHatasi, guncellemeGerekiyor })
  }

  // Kayıt bekleyen\ klasörüne de yazılamadı (yerel disk).
  yerelDiskYazilamadi(kod: string): void {
    this.guncelle({ yerelDiskHatasi: kod })
  }

  // Kayıt bekleyen\ klasörüne yazıldı: yerel diske yeniden yazılabiliyor.
  yerelDiskYazilabildi(): void {
    this.guncelle({ yerelDiskHatasi: null })
  }

  // Kaydetme daha yeni şemalı bölüm yüzünden yapılmadı (D10).
  guncellemeGerekiyorGoruldu(): void {
    this.guncelle({ guncellemeGerekiyor: true })
  }

  // Açılan projenin bozuk dosyaları ve şeması.
  projeOkundu(p: ArayuzProje): void {
    const bolumler = Object.values(p.bolumler)
    const bozuk = bolumler.some((b) => b.bozukDosyaVar)
    const digerleri = this.d.bozukDosyaOlanProjeler.filter((k) => k !== p.kimlik)
    this.guncelle({
      bozukDosyaOlanProjeler: bozuk ? [...digerleri, p.kimlik].sort() : digerleri,
      guncellemeGerekiyor: this.d.guncellemeGerekiyor || bolumler.some((b) => b.sema > VERI_SEMA_SURUMU)
    })
  }
}
