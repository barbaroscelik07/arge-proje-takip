import { contextBridge, ipcRenderer } from 'electron'
import {
  AD_DEGISTIRME_KANALI,
  DURUM_DOSYASI_ELECTRON_KANALI,
  DURUM_DOSYASI_KANALI,
  ESZAMANLI_YAZMA_KANALI,
  KILIT_KANALI,
  KILIT_SURE_ASIMI_KANALI,
  KLASOR_SEC_KANALI,
  LISTE_OLCUMU_KANALI,
  MILESTONE_TESTI_KANALI,
  OKUMA_YAZMA_KANALI,
  OZET_OKUMA_KANALI,
  OZET_URETIMI_KANALI,
  SURUM_KONTROLU_KANALI,
  SURUM_KOPYALAMA_KANALI,
  SURUME_GECIS_KANALI,
  TANI_TESTI_KANALI,
  type Faz0Kopru
} from '../kopru'

// F0-06: Yol seçimi ve klasör açma ana süreçte yapılır; arayüz yol göndermez.
// F0-08: Testler ana süreçte, seçilen faz0_test klasöründe çalışır.
const kopru: Faz0Kopru = {
  klasorSec: () => ipcRenderer.invoke(KLASOR_SEC_KANALI),
  okumaYazmaTesti: () => ipcRenderer.invoke(OKUMA_YAZMA_KANALI),
  adDegistirmeTesti: () => ipcRenderer.invoke(AD_DEGISTIRME_KANALI),
  kilitTesti: () => ipcRenderer.invoke(KILIT_KANALI),
  kilitSureAsimiTesti: () => ipcRenderer.invoke(KILIT_SURE_ASIMI_KANALI),
  eszamanliYazmaTesti: () => ipcRenderer.invoke(ESZAMANLI_YAZMA_KANALI),
  ozetUretimi: () => ipcRenderer.invoke(OZET_URETIMI_KANALI),
  ozetOkuma: () => ipcRenderer.invoke(OZET_OKUMA_KANALI),
  durumDosyasiTesti: () => ipcRenderer.invoke(DURUM_DOSYASI_KANALI),
  durumDosyasiElectronTesti: () => ipcRenderer.invoke(DURUM_DOSYASI_ELECTRON_KANALI),
  surumKontrolu: () => ipcRenderer.invoke(SURUM_KONTROLU_KANALI),
  yeniSurumuKopyala: () => ipcRenderer.invoke(SURUM_KOPYALAMA_KANALI),
  surumeGecis: () => ipcRenderer.invoke(SURUME_GECIS_KANALI),
  milestoneTesti: () => ipcRenderer.invoke(MILESTONE_TESTI_KANALI),
  taniTesti: () => ipcRenderer.invoke(TANI_TESTI_KANALI),
  listeOlcumu: () => ipcRenderer.invoke(LISTE_OLCUMU_KANALI)
}

contextBridge.exposeInMainWorld('faz0', kopru)
