import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const klasor = (yol: string) => fileURLToPath(new URL(yol, import.meta.url))

// Bileşeni gerçek tarayıcıda denemek için küçük bir React programını tek betiğe derler. İçe aktarma yolları test/
// klasörüne göredir. Bütün paket (index) de alınabilir: gömülü yazı tipi sayfaya eklenir, logo dosyası yüklenmez. esbuild,
// vitest ile gelir.
export async function betikDerle(program: string): Promise<string> {
  const sonuc = await build({
    stdin: { contents: program, resolveDir: klasor('..'), loader: 'tsx' },
    nodePaths: [klasor('../../node_modules')],
    bundle: true,
    write: false,
    jsx: 'automatic',
    outdir: 'bellekte',
    loader: { '.woff2': 'dataurl' },
    define: { 'import.meta.url': '"http://localhost/"' }
  })
  const dosya = (uzanti: string) => sonuc.outputFiles.find((d) => d.path.endsWith(uzanti))?.text
  const stil = dosya('.css')
  return `${stil ? `document.head.append(Object.assign(document.createElement('style'), { textContent: ${JSON.stringify(stil)} }));` : ''}${dosya('.js')}`
}
