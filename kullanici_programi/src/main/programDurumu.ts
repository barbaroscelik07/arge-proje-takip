import { agKlasoruneUlasilamiyor } from './baglantiAyari'
import { bakimDurumu, bekleyenleriGonder, bekleyenleriListele, bellektekiBekleyenler, bellektekileriKlasoreYaz, VERI_SEMA_SURUMU, type BekleyenAyarlari, type YedekUyarisi } from '@arge/veri'
import type { AktarimIlerlemesi, ArayuzBaglantiDurumu, ArayuzProje, ProgramDurumu } from '../kopru'
import { bekleyenKlasoru, kapanisBasladi, kendiDosyasiniEkle, ozetiYenile, yazmaIsi, type VeriOrtami } from './veriIsleyicileri'
import { yazilanKayitEkle } from './yazilanKayitlar'

// F2-23: Uyarıların kaynağı olan durumları izler (Faz 2 dikkat notları). Ana süreçte tutulur; değişince arayüze
// bildirilir, arayüz uyarıları gösterir (renderer/src/uyariKurallari.ts).
// - Ağ klasörüne ulaşılabilirlik ve bakım durumu her denetimde yeniden okunur (sistem\ okunamıyorsa bakım
//   "bilinmiyor": veri katmanı hiçbir şeyi ağa yazmaz, kayıtlar bekler).
// - Her denetimde bekleyen kayıtlar gönderilir (F1-21); ağa yazılan kayıtların projelerinin özeti yeniden üretilir
//   (TASARIM.md "Genel bakış ekranının okuma yöntemi" 3).
// - Yerel disk uyarısı (F2-23a; KARARLAR.md 22.12.2026 10:36, F2-23'teki deneme dosyası kuralının yerine geçer):
//   - Bellekte ne bekleyen\ klasörüne ne ağa yazılabilmiş bir kayıt bulunduğu sürece açıktır; bu kayıtların hepsi
//     gerçekten bir yere yazılınca kalkar. Bellekte kayıt varken her denetimde, ağ olmasa da, kayıtlar bekleyen\
//     klasörüne yazılmaya çalışılır.
//   - Gönderim yerel diske yazılamadığı için durursa da açıktır (bekleyen kayıtlar duruyor; DEN-78); sonraki gönderim
//     hatasız bitince bu neden kalkar.
//   - Uyarı her seferinde bellekteki kayıtlara bakılarak bulunur: denetim sürerken belleğe giren kayıt uyarıyı açık tutar.
// - Açılan projede bozuk dosya ya da daha yeni şemalı bölüm varsa ilgili uyarı (projeOkundu).
// - F2-24: Bekleyen (ağa yazılamamış) kaydı olan projeler ("kaydedilmeyi bekliyor"): bellekteki ve bekleyen\ klasöründeki
//   kayıtların hedeflerinden bulunur; her denetimde ve her kayıttan sonra yenilenir. Klasör okunamazsa önceki liste kalır.

export interface IzleyiciAyari {
  gonder?: typeof bekleyenleriGonder // testte değiştirilebilir
  yerelYazici?: BekleyenAyarlari['yerelYazici'] // testte değiştirilebilir (ör. dolu disk taklidi)
  klasoruDenetle?: () => Promise<unknown> // F4-16: yol hâlâ aynı ortak klasörü mü gösteriyor (kurulum.ts)
  kimlikYok?: true // F4-16: ortak klasörün kimliği yazılamadı, program salt okunur
}

export class ProgramDurumuIzleyici {
  private d: ProgramDurumu
  private bellekHatasi: string | null = null // bellekteki kayıtların son yazma hatası
  private gonderimHatasi: string | null = null // son gönderimin yerel hatası
  private kayitHatasi: string | null = null // kayıt hiçbir yere saklanamadı (beklenmeyen hata)

  constructor(
    private readonly o: VeriOrtami | null,
    baglanti: ArayuzBaglantiDurumu,
    private readonly degisti?: () => void,
    private readonly ayar: IzleyiciAyari = {}
  ) {
    this.d = { baglanti, bakim: 'kapalı', yerelDiskHatasi: null, guncellemeGerekiyor: false, bozukDosyaOlanProjeler: [], bekleyenProjeler: [], kaydediliyor: false, sonYenileme: null, ...(ayar.kimlikYok ? { kimlikYok: true } : {}) }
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

  // F3-18: Excel'den aktarım yazılırken salt okunur olan projeler
  aktarilanlarDegisti(projeler: string[]): void {
    this.guncelle({ aktarilanProjeler: projeler })
  }

  // F3-21: Aktarımın ilerlemesi; null: aktarım yok ya da sonucu kapatıldı
  aktarimDegisti(aktarim: AktarimIlerlemesi | null): void {
    this.guncelle({ aktarim })
  }

  // F4-17
  ayrilanSayisi(sayi: number): void {
    this.guncelle({ ayrilanSayisi: sayi })
  }

  // F5-31
  yedekUyarisiDegisti(yedekUyarisi: YedekUyarisi | null): void {
    this.guncelle({ yedekUyarisi })
  }

  // F5-37, F5-38. dokumanUyarisi verilmezse uyarı değişmez.
  yedekBilgisiDegisti(dokumanUyarisi: number | null | undefined): void {
    this.guncelle({ yedekSurumu: (this.d.yedekSurumu ?? 0) + 1, ...(dokumanUyarisi === undefined ? {} : { dokumanYedegiUyarisi: dokumanUyarisi }) })
  }

  kapanisSoruluyor(soruluyor: boolean): void {
    this.guncelle({ kapanisSoruluyor: soruluyor })
  }

  // Yerel disk uyarısını bellekteki kayıtlara ve son hatalara göre yeniden bulur.
  yerelDiskDurumunuGuncelle(): void {
    const bellekte = this.o !== null && bellektekiBekleyenler(bekleyenKlasoru(this.o)).length > 0
    if (!bellekte) this.bellekHatasi = null
    this.guncelle({ yerelDiskHatasi: bellekte ? (this.bellekHatasi ?? 'BELLEKTE') : (this.gonderimHatasi ?? this.kayitHatasi) })
  }

  // F2-24: Bekleyen kaydı olan projeleri yeniden bulur.
  async bekleyenProjeleriGuncelle(): Promise<void> {
    if (this.o === null) return
    const klasor = bekleyenKlasoru(this.o)
    let hedefler: string[]
    try {
      hedefler = [...bellektekiBekleyenler(klasor), ...(await bekleyenleriListele(klasor)).bekleyenler].map((b) => b.hedef)
    } catch {
      return // bekleyen\ klasörü okunamadı: önceki liste kalır
    }
    const projeler = new Set(hedefler.map((h) => h.split('/')).filter((p) => p.length === 2 && p[0] === 'projeler').map((p) => p[1]))
    this.guncelle({ bekleyenProjeler: [...projeler].sort() })
  }

  // Ağa ulaşılabilirlik, bakım durumu, bellekteki kayıtların bekleyen\ klasörüne yazılması ve gönderim. Her sonuç
  // bulunduğu anda yazılır; başlangıçtaki durum sonunda geri yazılmaz.
  // F2-24 (MIM-55): Denetim kapanış işaretinden geçer: kapanış başladıysa başlamaz. F2-63: Süren denetimin yalnızca bekleyen
  // kayıtları gönderen kısmı kapanışta beklenir; gönderilecek kayıt yoksa kapanış denetimi beklemez.
  async denetle(): Promise<void> {
    if (this.o === null) return void (await this.ayar.klasoruDenetle?.())
    await yazmaIsi(this.o, () => this.denetimiYap(), true)
  }

  private async denetimiYap(): Promise<void> {
    if (this.o === null) return
    const bekleyen = bekleyenKlasoru(this.o)
    const ulasilamiyor = (await agKlasoruneUlasilamiyor(this.o.agYolu)) !== null
    this.guncelle({ baglanti: ulasilamiyor ? 'ulaşılamıyor' : 'hazır' })
    if (!ulasilamiyor) {
      await this.ayar.klasoruDenetle?.()
      if (kapanisBasladi(this.o)) return // başka bir ortak klasöre geçildi; bu izleyici artık kullanılmıyor
      this.guncelle({ bakim: (await bakimDurumu(this.o.agYolu, { kimliksiz: true })).durum })
    }
    // Bellekteki kayıtlar bekleyen\ klasörüne (ağ olmasa da)
    const bellekHatasi = await bellektekileriKlasoreYaz(bekleyen, { yerelYazici: this.ayar.yerelYazici })
    if (bellekHatasi !== null) this.bellekHatasi = bellekHatasi
    this.yerelDiskDurumunuGuncelle()
    if (ulasilamiyor) return this.bekleyenProjeleriGuncelle()
    const bekleyenVar = bellektekiBekleyenler(bekleyen).length > 0 || (await bekleyenleriListele(bekleyen).then((l) => l.bekleyenler.length > 0, () => true))
    await yazmaIsi(this.o, () => this.gonder(bekleyen), !bekleyenVar)
    this.yerelDiskDurumunuGuncelle()
    await this.bekleyenProjeleriGuncelle()
  }

  private async gonder(bekleyen: string): Promise<void> {
    if (this.o === null) return
    try {
      const g = await (this.ayar.gonder ?? bekleyenleriGonder)(this.o.agYolu, bekleyen, { bakimKoku: this.o.agYolu, yerelYazici: this.ayar.yerelYazici })
      this.gonderimHatasi = null
      if (g.guncellemeGerekiyor.length > 0) this.guncelle({ guncellemeGerekiyor: true })
      // F2-25: Gönderilen bekleyen kayıtların ağdaki adları bu bilgisayarın kayıtlarıdır.
      for (const k of g.gonderilenler) {
        const p = k.hedef.split('/')
        if (p.length !== 2 || p[0] !== 'projeler') continue
        await yazilanKayitEkle(this.o.yerelKok, p[1], k.agAdi)
        await kendiDosyasiniEkle(this.o, k.hedef, k.agAdi, k.kayit) // F2-61: listede henüz görünmeyebilir
      }
      const projeler = new Set(g.gonderilenler.map((k) => k.hedef.split('/')).filter((p) => p.length === 2 && p[0] === 'projeler').map((p) => p[1]))
      for (const kimlik of [...projeler].sort()) {
        await ozetiYenile(this.o, kimlik)
        this.agaYazildi(kimlik)
      }
    } catch (e) {
      this.gonderimHatasi = (e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata'
    }
  }

  // F2-26: Özetler ağdan yenilendi (kenar menüdeki "N sn önce yenilendi").
  ozetlerYenilendi(): void {
    this.guncelle({ sonYenileme: (this.o?.simdi?.() ?? new Date()).toISOString(), listeOkunamadi: undefined })
  }

  // F3-45: ortak klasör yerinde ama özetler okunamıyor
  ozetlerOkunamadi(): void {
    this.guncelle({ listeOkunamadi: true })
  }

  // F2-24 (MIM-53): Program kapanmaya başladı: ekran düzenlemeye kapanır, "Kaydediliyor…" gösterilir.
  kapanisBasladi(): void {
    this.guncelle({ kaydediliyor: true })
  }

  // Kayıt bellekte bekliyor (ne bekleyen\ klasörüne ne ağa yazılabildi).
  kayitBellekte(kod: string): void {
    this.bellekHatasi = kod
    this.yerelDiskDurumunuGuncelle()
    void this.bekleyenProjeleriGuncelle()
  }

  // Kayıt hiçbir yere saklanamadı (beklenmeyen hata); sonraki başarılı kayıtta kalkar.
  kayitSaklanamadi(kod: string): void {
    this.kayitHatasi = kod
    this.yerelDiskDurumunuGuncelle()
  }

  // F3-54: Projenin kaydı ağa yazıldı. Açık kart düzenli yenilemeyi beklemeden yeniden okunur; aynı alanı başkası da
  // değiştirdiyse çakışma sorusu hemen çıkar.
  agaYazildi(kimlik: string): void {
    const once = this.d.yazilanSayisi ?? {}
    this.guncelle({ yazilanSayisi: { ...once, [kimlik]: (once[kimlik] ?? 0) + 1 } })
  }

  // Kayıt ağa ya da bekleyen\ klasörüne yazıldı.
  kayitYazildi(): void {
    this.kayitHatasi = null
    this.yerelDiskDurumunuGuncelle()
    void this.bekleyenProjeleriGuncelle()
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
