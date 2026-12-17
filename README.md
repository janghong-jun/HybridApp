# HybridApp

React로 UI를 만들고, 빌드 결과를 **Capacitor**가 Android 앱 안(WebView)에 넣는 하이브리드 프로젝트입니다.

- **웹:** Vite + React + TypeScript + Tailwind (`src/`)
- **앱:** Capacitor Android (`android/`)
- **저장소:** [github.com/janghong-jun/HybridApp](https://github.com/janghong-jun/HybridApp)

## 폴더 구조

```
.
├── src/                 # React UI
├── public/
├── android/             # Android Studio 프로젝트 (Capacitor)
├── scripts/             # adb / Gradle 보조 스크립트
├── dist/                # 웹 빌드 산출물 (git 제외)
├── capacitor.config.ts
└── package.json
```

## 시작하기

```bash
pnpm install
pnpm dev                 # http://localhost:5173
```

## 개발 흐름

### 1. 브라우저에서 UI 작업

```bash
pnpm dev
```

가장 빠릅니다. HMR로 저장 즉시 반영됩니다.

### 2. Android 앱에서 확인

웹을 수정했다면 **빌드 → 앱에 복사**가 필요합니다.

```bash
pnpm cap:sync            # tsc + vite build + dist → android/.../assets/public
```

그다음:

- **Android Studio:** `android/` 열기 → 에뮬/실기기 → Run  
  또는 `pnpm android` (sync 후 Studio 실행)
- **터미널:** 에뮬 부팅 후 `pnpm android:reinstall` / `pnpm android:install`

| 명령 | 설명 |
| ---- | ---- |
| `pnpm cap:sync` | 웹 빌드 + Capacitor 동기화 |
| `pnpm android` | sync 후 Android Studio 열기 |
| `pnpm android:reinstall` | sync → (선택) 앱 삭제 → APK 빌드 → `adb install` |
| `pnpm android:install` | APK만 기기에 설치 (sync 없음) |
| `pnpm android:apk` | debug APK만 생성 (`android/app/build/outputs/apk/debug/`) |

Studio만 쓸 때: **`cap:sync` → Run**. 화면이 안 바뀌면 에뮬에서 앱 삭제 후 다시 Run.

#### 다른 프로젝트 `dist` 를 앱에 넣기

1. 다른 프로젝트를 **`base: './'`** 로 빌드
2. 빌드 결과 **안쪽 내용**을 이 repo의 `dist/` 에 복사 (`dist/dist` 중첩 주의)
3. **`pnpm sync` 만** 실행 (`pnpm cap:sync` / `android:*` 는 이 repo 를 다시 빌드함)
4. `pnpm verify:dist` 또는 `node scripts/verify-dist.mjs worklist/worklist.html`
5. 앱 **삭제 후 재설치** (WebView 캐시)

**`https://localhost/...` + Webpage not available**  
→ 앱 assets 에 해당 HTML 이 없을 때 (`pnpm sync` 후 `android/.../assets/public/` 확인).

**링크 클릭해도 이동 안 됨**

1. `pnpm scan:dist-links` — `http://localhost`, `target="_blank"` 등 경고 확인  
2. HTML 링크는 **상대 경로** (`./other.html`, `../index.html`) — 앱은 `https://localhost` 기준  
3. 설정 반영: `capacitor.config.ts` (`allowMixedContent`, `server.cleartext`) 후 **`pnpm sync`** · 앱 재설치  
4. 이동할 **`.html` 파일이 dist에 포함**돼 있는지 확인 (빌드 누락)

### 3. GitHub Pages (브라우저 배포)

**https://janghong-jun.github.io/HybridApp/**

앱 번들(`pnpm build`, `base: ./`)과 경로가 달라 **별도 빌드**를 씁니다.

```bash
pnpm build:pages          # base: /HybridApp/
```

저장소 **Settings → Pages → Source: GitHub Actions** 후 `main` push 시 `deploy-pages.yml`이 배포합니다.

## 품질 / CI

```bash
pnpm lint
pnpm format:check        # *.md 는 Prettier 제외
pnpm build                 # Capacitor용
pnpm build:pages           # Pages용
```

| 워크플로 | 트리거 | 역할 |
| -------- | ------ | ---- |
| `ci.yml` | PR, `main` push | lint, format, 앱·Pages 빌드 검증 |
| `deploy-pages.yml` | `main` push | Pages 배포 |

## Routine Challenger 앱 패턴 (로컬 알림·뒤로가기)

[Routine Challenger](https://github.com/janghong-jun/RoutineChallenger)의 Android WebView 패턴을 이식했습니다. **서버 푸시(FCM)는 없고** `@capacitor/local-notifications` 로컬 알림만 사용합니다.

| 기능 | 구현 |
| ---- | ---- |
| 알림·권한 | `src/lib/localNotifications.ts`, `useLocalNotifications`, `NotificationSheet` |
| 앱 알림 설정 열기 | `NotificationSettingsPlugin.java` |
| 뒤로가기 | `nativeBack` 스택 + `MainActivity` → `window.__hybridNativeBack()` |
| 오버레이 닫기 | `useOverlayBack` (모달·알림 시트) |
| 두 번 눌러 종료 | 네이티브 토스트 + `useNativeBackButton` (JS 보조) |

APK 반영: `pnpm cap:sync` 또는 `pnpm android:reinstall` 후 기기에 재설치.

**Gradle `PackageAndroidArtifact` / `NullPointerException` (packageDebug)**  
증분 빌드 꼬임 또는 **`pnpm sync` 도는 중 Studio/Gradle Run** 일 때 자주 납니다.

```bash
# sync 끝난 뒤
pnpm android:clean
pnpm android:apk
```

Studio: **Build → Clean Project** → Rebuild. 그래도 안 되면 `android/app/build`, `android/.gradle` 삭제 후 다시 빌드.

Gradle 빌드 JDK: Android Studio **JBR(21+)** 를 우선합니다. 터미널 `JAVA_HOME`이 **JDK 17 등 21 미만**이면 `Unsupported class file major version 69` 같은 오류가 날 수 있으니, `JAVA_HOME`을 끄거나 JDK 21 이상으로 맞추세요. (`android/build.gradle` AGP **8.7.2**, Gradle **9.7.1** — Routine Challenger Android와 동일 계열)

## 런처 아이콘·스플래시 (Routine Challenger와 동일)

Android 리소스는 **Routine Challenger** `apps/capacitor/android` 와 맞춰 두었습니다.

- **런처:** `res/drawable/ic_launcher_*`, `mipmap-anydpi-v26/ic_launcher*.xml` (벡터 적응형 아이콘)
- **스플래시:** Android 12 `Theme.SplashScreen` + `splash_brand_animated` 등 drawable·anim, `MainActivity`에서 최소 3초·페이드 아웃. Capacitor 플러그인은 `launchShowDuration: 0`(WebView 그리기 차단 방지). `launchAutoHide: false`만 두고 `SplashScreen.hide()`를 호출하지 않으면 스플래시 후 빈 화면이 됩니다.
- **알림 작은 아이콘:** `ic_stat_routine_challenger` (`capacitor.config.ts` → `LocalNotifications.smallIcon`)

`cap sync`가 예전 Capacitor 기본 `drawable-*dpi/splash.png` 를 다시 넣을 수 있습니다. 네이티브 스플래시만 쓸 때는 해당 PNG 폴더를 지우고 `:app:clean` 후 다시 빌드하세요. 아이콘 링크 오류가 나면 `:app:clean` 후 `assembleDebug`를 시도합니다.

## 디스플레이 컷아웃 (노치 미사용)

앱 콘텐츠는 **상태바 아래**에서만 그려지며, 노치·펀치홀 영역으로 확장하지 않습니다.

- `values-v28/styles.xml`: `windowLayoutInDisplayCutoutMode` = **never**
- `MainActivity`: `WindowCompat.setDecorFitsSystemWindows(true)`
- `src/lib/native.ts`: `StatusBar.setOverlaysWebView(false)`
- `index.html`: `viewport-fit=cover` 없음 (WebView가 시스템 인셋 처리)

검증: `pnpm android:verify-cutout` (설정 정적 검사 + 기기 연결 시 앱 기동)

## 환경

- Node **22+**, pnpm
- **Capacitor 8.7** (CLI 9.x는 Node 24+)
- Android: JDK는 Studio JBR 등, SDK는 `android/local.properties` (로컬 전용, git 제외)