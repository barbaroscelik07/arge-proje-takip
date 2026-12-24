import { Menu } from 'electron'

// F2-54: Electron'un hazır menüsü (File, Edit, View…) kaldırılır; menü çubuğu olmadığı için Alt tuşuyla da açılmaz. Pencere
// başlığı ve düğmeleri kalır. Kes, kopyala, yapıştır, tümünü seç ve geri al menüye bağlı değildir (Windows'ta metin
// kutusunun kendi kısayollarıdır). Uygulama hazır olmadan çağrılır.
export const menuyuKaldir = (): void => Menu.setApplicationMenu(null)
