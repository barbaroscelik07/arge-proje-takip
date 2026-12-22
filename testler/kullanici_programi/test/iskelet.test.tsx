import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { PENCERE_BASLIGI } from '../../../kullanici_programi/src/kopru'
import { pencereAyarlari } from '../../../kullanici_programi/src/main/pencereAyarlari'
import { yazimDenetiminiKapat } from '../../../kullanici_programi/src/main/yazimDenetimi'
import { Uygulama } from '../../../kullanici_programi/src/renderer/src/Uygulama'

const programKlasoru = join(__dirname, '../../../kullanici_programi')

describe('program iskeleti (F2-02)', () => {
  it('pencere başlığı "ARGE Proje Takip Programı"; sayfa başlığı da aynı (yüklenince pencere başlığını değiştirmesin)', () => {
    expect(PENCERE_BASLIGI).toBe('ARGE Proje Takip Programı')
    const a = pencereAyarlari('/preload.js')
    expect(a.title).toBe('ARGE Proje Takip Programı')
    const html = readFileSync(join(programKlasoru, 'src/renderer/index.html'), 'utf8')
    expect(html).toContain('<title>ARGE Proje Takip Programı</title>')
  })

  it('arayüz Node.js e erişemiyor; yazım denetimi kapalı', () => {
    const w = pencereAyarlari('/preload.js').webPreferences!
    expect(w).toMatchObject({ preload: '/preload.js', contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false })
    const oturum = { setSpellCheckerLanguages: vi.fn(), setSpellCheckerEnabled: vi.fn() }
    yazimDenetiminiKapat(oturum)
    expect(oturum.setSpellCheckerLanguages).toHaveBeenCalledWith([])
    expect(oturum.setSpellCheckerEnabled).toHaveBeenCalledWith(false)
  })

  it('pencere ortak arayüz paketini (@arge/arayuz) kullanıyor', () => {
    expect(renderToStaticMarkup(<Uygulama />).replace(/<[^>]+>/g, '')).toContain('Design by Barbaros ÇELİK')
  })

  it('paketler programa gömülür: package.json da çalışma zamanı bağımlılığı yok; ortak paketler bağlı', () => {
    const p = JSON.parse(readFileSync(join(programKlasoru, 'package.json'), 'utf8')) as { productName: string; dependencies?: object; devDependencies: Record<string, string> }
    expect(p.productName).toBe('ARGE Proje Takip Programı')
    expect(p.dependencies).toBeUndefined()
    expect(p.devDependencies['@arge/arayuz']).toBe('file:../ortak/arayuz')
    expect(p.devDependencies['@arge/veri']).toBe('file:../ortak/veri')
  })
})
