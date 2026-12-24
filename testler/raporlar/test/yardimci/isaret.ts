// F3-12 testi: bir hücrenin değerini benzersiz bir işaretle değiştirip işareti sonuçta arar. Böylece değer başka bir
// hücrede de geçtiği için "bulundu" sayılmaz.
import { Sayfa, type AktarimProjesi, type HamDeger } from '../../../../ortak/raporlar/src/index.js'

export interface DoluHucre { sayfa: number; satir: number; sutun: number; deger: HamDeger; formul: boolean }

export function doluHucreler(sayfalar: Sayfa[]): DoluHucre[] {
  const cikti: DoluHucre[] = []
  sayfalar.forEach((s, sayfa) => {
    for (let r = 1; r <= s.satirSayisi; r++) {
      for (let c = 1; c <= s.sutunSayisi; c++) {
        const deger = s.deger(r, c)
        if (deger === null || deger === '') continue
        cikti.push({ sayfa, satir: r, sutun: c, deger, formul: s.formulMu(r, c) })
      }
    }
  })
  return cikti
}

export function isaretle(sayfalar: Sayfa[], h: DoluHucre): { sayfalar: Sayfa[]; izler: string[] } {
  const [isaret, izler]: [HamDeger, string[]] =
    h.deger instanceof Date ? [new Date(2031, 10, 17), ['2031-11', '17.11.2031', '"11.2031']]
    : typeof h.deger === 'number' ? [73.45, ['73.45', '73,45']]
    : ['Zxq işareti', ['Zxq işareti']]
  const yeni = sayfalar.map((s, i) => {
    if (i !== h.sayfa) return s
    const izgara: HamDeger[][] = [[]], bicimler: Array<Array<string | undefined>> = [[]], formuller = new Set<string>()
    for (let r = 1; r <= s.satirSayisi; r++) {
      izgara.push([null]); bicimler.push([undefined])
      for (let c = 1; c <= s.sutunSayisi; c++) {
        izgara[r]!.push(r === h.satir && c === h.sutun ? isaret : s.deger(r, c))
        bicimler[r]!.push(s.bicim(r, c))
        if (s.formulMu(r, c)) formuller.add(`${r}:${c}`)
      }
    }
    return new Sayfa(s.ad, s.satirSayisi, s.sutunSayisi, izgara, bicimler, formuller)
  })
  return { sayfalar: yeni, izler }
}

// İşaret modelin alanlarında ya da notlarda mı? Soru ve uyarı metinleri sayılmaz: onlar projeye yazılmaz.
export function isaretVarMi(p: AktarimProjesi, izler: string[]): boolean {
  const yazilan = JSON.stringify({ ...p, sorular: [], uyarilar: [], kaynakSayfa: '' })
  return izler.some((x) => yazilan.includes(x))
}
