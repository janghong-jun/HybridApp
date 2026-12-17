import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'

/** 네이티브 셸에서만: 상태바·엣지 투 엣지 기본 설정 */
export async function initNativeShell(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return

  try {
    await StatusBar.setOverlaysWebView({ overlay: true })
    await StatusBar.setStyle({ style: Style.Dark })
  } catch {
    // 웹 프리뷰 등에서 플러그인 미지원 시 무시
  }
}

export const isNative = Capacitor.isNativePlatform()
