import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.example.hybridapp',
  appName: 'HybridApp',
  webDir: 'dist',
  // 앱 내 정적 HTML: https://localhost/{path} — 외부/구형 http 링크도 WebView에서 열리게
  server: {
    androidScheme: 'https',
    hostname: 'localhost',
    cleartext: true,
    allowNavigation: ['localhost', '127.0.0.1'],
  },
  android: {
    allowMixedContent: true,
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_routine_challenger',
    },
    SplashScreen: {
      launchAutoHide: false,
    },
  },
}

export default config
