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

## 노치 (safe area)

- `index.html`: `viewport-fit=cover`
- `src/index.css`: `pt-safe`, `pb-safe` 등
- `android/.../values-v28/styles.xml`: display cutout `shortEdges`
- `@capacitor/status-bar`: `src/lib/native.ts`

## 환경

- Node **22+**, pnpm
- **Capacitor 8.7** (CLI 9.x는 Node 24+)
- Android: JDK는 Studio JBR 등, SDK는 `android/local.properties` (로컬 전용, git 제외)