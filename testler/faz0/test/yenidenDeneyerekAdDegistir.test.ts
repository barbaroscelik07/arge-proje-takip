import { beforeEach, describe, expect, it, vi } from 'vitest'

// Ad değiştirme işlevi sahtelenir: Windows'taki geçici EPERM hatası Linux'ta oluşturulamıyor.
vi.mock('node:fs/promises', async (orijinal) => ({ ...(await orijinal<typeof import('node:fs/promises')>()), rename: vi.fn() }))

const { rename } = await import('node:fs/promises')
const { yenidenDeneyerekAdDegistir } = await import('../src/main/eszamanliYazma')
const sahteRename = vi.mocked(rename)

const hata = (code: string): NodeJS.ErrnoException => Object.assign(new Error(code), { code })

describe('ad değiştirmede yeniden deneme', () => {
  beforeEach(() => {
    sahteRename.mockReset()
  })

  it('geçici EPERM/EBUSY hatalarından sonra yeniden dener ve başarır', async () => {
    sahteRename.mockRejectedValueOnce(hata('EPERM')).mockRejectedValueOnce(hata('EBUSY')).mockResolvedValueOnce(undefined)
    await expect(yenidenDeneyerekAdDegistir('a', 'b')).resolves.toBeUndefined()
    expect(sahteRename).toHaveBeenCalledTimes(3)
  })

  it('geçici olmayan hatada hemen vazgeçer', async () => {
    sahteRename.mockRejectedValueOnce(hata('ENOENT'))
    await expect(yenidenDeneyerekAdDegistir('a', 'b')).rejects.toThrow('ENOENT')
    expect(sahteRename).toHaveBeenCalledTimes(1)
  })

  it('deneme sayısı dolunca hatayı verir', async () => {
    sahteRename.mockImplementation(async () => {
      throw hata('EPERM')
    })
    let yakalanan: unknown
    try {
      await yenidenDeneyerekAdDegistir('a', 'b', 3)
    } catch (e) {
      yakalanan = e
    }
    expect((yakalanan as NodeJS.ErrnoException).code).toBe('EPERM')
    expect(sahteRename).toHaveBeenCalledTimes(3)
  })
})
