import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const klasor = (yol: string) => fileURLToPath(new URL(yol, import.meta.url))

// Bileşeni gerçek tarayıcıda denemek için küçük bir React programını tek betiğe derler. İçe aktarma yolları test/
// klasörüne göredir. esbuild, vitest ile gelir.
export async function betikDerle(program: string): Promise<string> {
  const sonuc = await build({
    stdin: { contents: program, resolveDir: klasor('..'), loader: 'tsx' },
    nodePaths: [klasor('../../node_modules')],
    bundle: true,
    write: false,
    jsx: 'automatic'
  })
  return sonuc.outputFiles[0].text
}
