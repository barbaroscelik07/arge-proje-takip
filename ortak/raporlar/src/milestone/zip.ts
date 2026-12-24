// F4-01 (yöntem F0-19'da denendi): xlsx (zip) dosyasını Node.js'in yerleşik zlib modülüyle okur ve yazar.
// Değişmeyen girdiler sıkıştırılmış halleriyle bayt bayt kopyalanır; yalnızca
// değiştirilen girdiler yeniden sıkıştırılır. Programa yeni kütüphane girmez.
import { deflateRawSync, inflateRawSync } from 'node:zlib'

const YEREL_IMZA = 0x04034b50
const MERKEZ_IMZA = 0x02014b50
const SON_IMZA = 0x06054b50

export interface ZipGirdisi {
  ad: string
  /** Merkezi dizindeki kaydın ham baytları (ad, ek alan ve açıklama dahil). */
  merkezKaydi: Buffer
  /** Yerel başlık + sıkıştırılmış veri (+ varsa veri tanımlayıcısı), olduğu gibi. */
  yerelBolge: Buffer
  yontem: number
  sikistirilmisBoyut: number
  /** Yerel başlıkta verinin başladığı yer (yerelBolge içinde). */
  veriBasi: number
}

export interface ZipArsivi {
  /** Dosyadaki yerel sıraya göre girdiler. */
  girdiler: ZipGirdisi[]
  /** Merkezi dizindeki sıra (girdiler dizisindeki indeksler). */
  merkezSirasi: number[]
  sonAciklama: Buffer
}

export function zipOku(veri: Buffer): ZipArsivi {
  const sonKonum = sonKaydiBul(veri)
  const girdiSayisi = veri.readUInt16LE(sonKonum + 10)
  const merkezBoyut = veri.readUInt32LE(sonKonum + 12)
  const merkezKonum = veri.readUInt32LE(sonKonum + 16)
  const aciklamaUzunluk = veri.readUInt16LE(sonKonum + 20)
  if (girdiSayisi === 0xffff || merkezBoyut === 0xffffffff || merkezKonum === 0xffffffff) {
    throw new Error('ZIP64 biçimindeki dosyalar desteklenmiyor.')
  }

  const kayitlar: { ad: string; merkezKaydi: Buffer; yerelKonum: number; yontem: number; sikistirilmisBoyut: number }[] = []
  let p = merkezKonum
  for (let i = 0; i < girdiSayisi; i++) {
    if (veri.readUInt32LE(p) !== MERKEZ_IMZA) throw new Error('Zip merkezi dizini bozuk.')
    const yontem = veri.readUInt16LE(p + 10)
    const sikistirilmisBoyut = veri.readUInt32LE(p + 20)
    const adUzunluk = veri.readUInt16LE(p + 28)
    const ekUzunluk = veri.readUInt16LE(p + 30)
    const aciklama = veri.readUInt16LE(p + 32)
    const yerelKonum = veri.readUInt32LE(p + 42)
    if (sikistirilmisBoyut === 0xffffffff || yerelKonum === 0xffffffff) {
      throw new Error('ZIP64 biçimindeki dosyalar desteklenmiyor.')
    }
    const ad = veri.subarray(p + 46, p + 46 + adUzunluk).toString('utf8')
    const uzunluk = 46 + adUzunluk + ekUzunluk + aciklama
    kayitlar.push({ ad, merkezKaydi: Buffer.from(veri.subarray(p, p + uzunluk)), yerelKonum, yontem, sikistirilmisBoyut })
    p += uzunluk
  }

  // Yerel bölgeler: bir girdinin başından sonraki girdinin başına (ya da merkezi dizine) kadar.
  const yerelSira = kayitlar.map((_, i) => i).sort((a, b) => kayitlar[a]!.yerelKonum - kayitlar[b]!.yerelKonum)
  const girdiler: ZipGirdisi[] = []
  const eskidenYeniye = new Map<number, number>()
  yerelSira.forEach((k, sira) => {
    const kayit = kayitlar[k]!
    const bas = kayit.yerelKonum
    const son = sira + 1 < yerelSira.length ? kayitlar[yerelSira[sira + 1]!]!.yerelKonum : merkezKonum
    if (veri.readUInt32LE(bas) !== YEREL_IMZA) throw new Error(`Zip yerel başlığı bozuk: ${kayit.ad}`)
    const veriBasi = 30 + veri.readUInt16LE(bas + 26) + veri.readUInt16LE(bas + 28)
    if (veriBasi + kayit.sikistirilmisBoyut > son - bas) throw new Error(`Zip girdisi bozuk: ${kayit.ad}`)
    eskidenYeniye.set(k, girdiler.length)
    girdiler.push({
      ad: kayit.ad,
      merkezKaydi: kayit.merkezKaydi,
      yerelBolge: Buffer.from(veri.subarray(bas, son)),
      yontem: kayit.yontem,
      sikistirilmisBoyut: kayit.sikistirilmisBoyut,
      veriBasi
    })
  })

  return {
    girdiler,
    merkezSirasi: kayitlar.map((_, i) => eskidenYeniye.get(i)!),
    sonAciklama: Buffer.from(veri.subarray(sonKonum + 22, sonKonum + 22 + aciklamaUzunluk))
  }
}

/** Girdinin açılmış (sıkıştırması çözülmüş) içeriği. */
export function girdiIcerigi(g: ZipGirdisi): Buffer {
  const ham = g.yerelBolge.subarray(g.veriBasi, g.veriBasi + g.sikistirilmisBoyut)
  if (g.yontem === 0) return Buffer.from(ham)
  if (g.yontem === 8) return inflateRawSync(ham)
  throw new Error(`Desteklenmeyen sıkıştırma yöntemi (${g.yontem}): ${g.ad}`)
}

/**
 * Arşivi yeniden yazar. `degisenler` içindeki girdiler yeni içerikle sıkıştırılır,
 * `silinenler` atlanır; geri kalan bütün girdiler olduğu gibi kopyalanır.
 */
export function zipYaz(arsiv: ZipArsivi, degisenler: Map<string, Buffer>, silinenler: Set<string>): Buffer {
  const parcalar: Buffer[] = []
  const yeniMerkez = new Map<number, Buffer>()
  let konum = 0

  arsiv.girdiler.forEach((g, i) => {
    if (silinenler.has(g.ad)) return
    const icerik = degisenler.get(g.ad)
    let merkez: Buffer
    if (icerik === undefined) {
      parcalar.push(g.yerelBolge)
      merkez = Buffer.from(g.merkezKaydi)
      merkez.writeUInt32LE(konum, 42)
      konum += g.yerelBolge.length
    } else {
      const sikismis = deflateRawSync(icerik)
      const crc = crc32(icerik)
      const bayrak = g.merkezKaydi.readUInt16LE(8) & ~0x0008 // veri tanımlayıcısı kullanılmaz
      const ad = g.merkezKaydi.subarray(46, 46 + g.merkezKaydi.readUInt16LE(28))
      const baslik = Buffer.alloc(30)
      baslik.writeUInt32LE(YEREL_IMZA, 0)
      baslik.writeUInt16LE(g.merkezKaydi.readUInt16LE(6), 4) // gereken sürüm
      baslik.writeUInt16LE(bayrak, 6)
      baslik.writeUInt16LE(8, 8)
      baslik.writeUInt16LE(g.merkezKaydi.readUInt16LE(12), 10) // saat
      baslik.writeUInt16LE(g.merkezKaydi.readUInt16LE(14), 12) // tarih
      baslik.writeUInt32LE(crc, 14)
      baslik.writeUInt32LE(sikismis.length, 18)
      baslik.writeUInt32LE(icerik.length, 22)
      baslik.writeUInt16LE(ad.length, 26)
      baslik.writeUInt16LE(0, 28)
      parcalar.push(baslik, ad, sikismis)

      merkez = Buffer.from(g.merkezKaydi)
      merkez.writeUInt16LE(bayrak, 8)
      merkez.writeUInt16LE(8, 10)
      merkez.writeUInt32LE(crc, 16)
      merkez.writeUInt32LE(sikismis.length, 20)
      merkez.writeUInt32LE(icerik.length, 24)
      merkez.writeUInt32LE(konum, 42)
      konum += baslik.length + ad.length + sikismis.length
    }
    yeniMerkez.set(i, merkez)
  })

  const merkezKonum = konum
  let merkezBoyut = 0
  let sayi = 0
  for (const i of arsiv.merkezSirasi) {
    const m = yeniMerkez.get(i)
    if (!m) continue
    parcalar.push(m)
    merkezBoyut += m.length
    sayi++
  }

  const son = Buffer.alloc(22)
  son.writeUInt32LE(SON_IMZA, 0)
  son.writeUInt16LE(sayi, 8)
  son.writeUInt16LE(sayi, 10)
  son.writeUInt32LE(merkezBoyut, 12)
  son.writeUInt32LE(merkezKonum, 16)
  son.writeUInt16LE(arsiv.sonAciklama.length, 20)
  parcalar.push(son, arsiv.sonAciklama)
  return Buffer.concat(parcalar)
}

function sonKaydiBul(veri: Buffer): number {
  const enAz = Math.max(0, veri.length - 22 - 0xffff)
  for (let i = veri.length - 22; i >= enAz; i--) {
    if (veri.readUInt32LE(i) === SON_IMZA) return i
  }
  throw new Error('Dosya bir xlsx (zip) dosyası değil.')
}

let crcTablosu: Uint32Array | undefined

export function crc32(veri: Buffer): number {
  if (!crcTablosu) {
    crcTablosu = new Uint32Array(256)
    for (let n = 0; n < 256; n++) {
      let c = n
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      crcTablosu[n] = c >>> 0
    }
  }
  let crc = 0xffffffff
  for (let i = 0; i < veri.length; i++) crc = crcTablosu[(crc ^ veri[i]!) & 0xff]! ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}
