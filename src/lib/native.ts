import { Capacitor } from '@capacitor/core'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'
import { HEADER_BAR_COLOR } from '../theme/shell'

/** 네이티브: 상태바 아래부터 WebView, 상태표시줄 색 = 헤더 */
export async function initNativeShell(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return

  try {
    await SplashScreen.hide()
  } catch {
    // launchShowDuration: 0 이면 보통 no-op
  }

  try {
    await StatusBar.setOverlaysWebView({ overlay: false })
    await StatusBar.setStyle({ style: Style.Dark })
    await StatusBar.setBackgroundColor({ color: HEADER_BAR_COLOR })
  } catch {
    // 플러그인 미지원 환경 무시
  }
}

export const isNative = Capacitor.isNativePlatform()
