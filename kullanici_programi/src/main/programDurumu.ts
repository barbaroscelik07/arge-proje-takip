import { randomBytes } from 'node:crypto'
import { mkdir, open, rm, type FileHandle } from 'node:fs/promises'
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
//   diske hiç yazılmaz). Yerel disk uyarısı açıkken her denetimde yerel bekleyen\ klasörüne en az 64 KB'lık bir deneme
//   dosyası yazılır ve yazma başarılı da olsa başarısız da olsa hemen silinir; uyarı yalnızca yazma tam olarak
//   başarılıysa kalkar. Ağa hiçbir şey yazılmaz (KARARLAR.md 22.12.2026 09:18 ve 09:31).
// - Denetim bulduğu her sonucu bulduğu anda yazar; başladığı andaki durumu sonunda geri yazmaz. Böylece denetim
//   sürerken başka yerden gelen uyarı (ör. kaydetmede yerel disk, açılan projede yeni şema) kaybolmaz. Deneme yazması
//   başladıktan sonra yeni bir yerel yazma hatası geldiyse uyarı o denetimde kalkmaz; ancak araya yeni hata girmeyen
//   sonraki başarılı denemede kalkar (KARARLAR.md 22.12.2026 09:50).
// - Açılan projede bozuk dosya ya da daha yeni şemalı bölüm varsa ilgili uyarı (projeOkundu).

// Deneme dosyasının boyutu: en az 64 KB (Windows'ta dolu diske çok küçük bir dosyanın yazılabilmesi ihtimali;
// doğrulanmadı).
export const YAZMA_DENEMESI_BOYUTU = 64 * 1024

export interface YazmaDenemesiAyari {
  icerikYaz?: (dosya: FileHandle, veri: Buffer) => Promise<void> // testte değiştirilebilir (ör. disk dolu taklidi)
}

// Yerel klasöre deneme dosyası yazar ve (yazma başarılı da olsa başarısız da olsa) hemen siler. Tam olarak
// yazılabildiyse null, yazılamadıysa hata kodu. Dosya adı bekleyen kayıt ve eşleşme dosyalarının adlarına benzemez
// (veri katmanı onu görmez).
export async function yerelYazmaDenemesi(klasor: string, ayar: YazmaDenemesiAyari = {}): Promise<string | null> {
  const dosya = join(klasor, `yazma_denemesi_${randomBytes(4).toString('hex')}.tmp`)
  let olustu = false
  try {
    await mkdir(klasor, { recursive: true })
    const fh = await open(dosya, 'wx')
    olustu = true
    try {
      const veri = Buffer.alloc(YAZMA_DENEMESI_BOYUTU, 0x41)
      await (ayar.icerikYaz ?? ((f, v) => f.writeFile(v)))(fh, veri)
      await fh.sync()
    } finally {
      await fh.close()
    }
    return null
  } catch (e) {
    return (e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata'
  } finally {
    if (olustu) await rm(dosya, { force: true }).catch(() => undefined)
  }
}

export interface IzleyiciAyari {
  yazmaDenemesi?: (klasor: string) => Promise<string | null> // testte değiştirilebilir
  gonder?: typeof bekleyenleriGonder // testte değiştirilebilir
}

export class ProgramDurumuIzleyici {
  private d: ProgramDurumu
  private yerelHataSayisi = 0 // gelen yerel yazma hatalarının sayısı (deneme sürerken yeni hata geldi mi?)

  constructor(
    private readonly o: VeriOrtami | null,
    baglanti: ArayuzBaglantiDurumu,
    private readonly degisti?: () => void,
    private readonly ayar: IzleyiciAyari = {}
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

  // Ağa ulaşılabilirlik, bakım durumu, yerel disk (uyarı açıksa) ve bekleyen kayıtların gönderimi. Her sonuç bulunduğu
  // anda yazılır.
  async denetle(): Promise<void> {
    if (this.o === null) return
    const ulasilamiyor = (await agKlasoruneUlasilamiyor(this.o.agYolu)) !== null
    this.guncelle({ baglanti: ulasilamiyor ? 'ulaşılamıyor' : 'hazır' })
    if (!ulasilamiyor) this.guncelle({ bakim: (await bakimDurumu(this.o.agYolu)).durum })
    // Uyarı açıksa: yalnızca deneme yazması tam olarak başarılıysa kalkar; başarısızsa olduğu gibi kalır.
    if (this.d.yerelDiskHatasi !== null) {
      const once = this.yerelHataSayisi
      const basarili = (await (this.ayar.yazmaDenemesi ?? yerelYazmaDenemesi)(bekleyenKlasoru(this.o))) === null
      if (basarili && this.yerelHataSayisi === once) this.guncelle({ yerelDiskHatasi: null }) // deneme sürerken yeni hata gelmedi
    }
    if (ulasilamiyor) return
    try {
      const g = await (this.ayar.gonder ?? bekleyenleriGonder)(this.o.agYolu, bekleyenKlasoru(this.o), { bakimKoku: this.o.agYolu })
      if (g.guncellemeGerekiyor.length > 0) this.guncelle({ guncellemeGerekiyor: true })
      const projeler = new Set(g.gonderilenler.map((k) => k.hedef.split('/')).filter((p) => p.length === 2 && p[0] === 'projeler').map((p) => p[1]))
      for (const kimlik of [...projeler].sort()) await ozetiYenile(this.o, kimlik)
    } catch (e) {
      this.yerelDiskYazilamadi((e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata')
    }
  }

  // Kayıt bekleyen\ klasörüne de yazılamadı (yerel disk).
  yerelDiskYazilamadi(kod: string): void {
    this.yerelHataSayisi++
    this.guncelle({ yerelDiskHatasi: kod })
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
