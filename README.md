# Hybrid App

**Vite + React + Tailwind** UI를 **Capacitor**로 Android 앱에 번들합니다. 저장소 루트가 프로젝트 전체입니다 (`web/` 하위 폴더 없음).

## 요구 사항

- Node **22+**
- pnpm
- Android 개발: Android Studio, SDK (`android/local.properties`는 Git 제외)

## 명령어

```bash
pnpm install
pnpm dev              # 브라우저 개발
pnpm build
pnpm lint
pnpm format:check
pnpm cap:sync           # build + assets 복사
pnpm android            # Android Studio 열기
pnpm android:reinstall  # sync + 삭제 + APK 빌드 + adb install (에뮬 켠 채 유지)
pnpm android:apk        # debug APK만 생성 (기기 불필요)
```

## 노치

`index.html` (`viewport-fit=cover`), `src/index.css` (safe-area 유틸), `android/.../values-v28/styles.xml` (`shortEdges`).

## Node / Capacitor

**Capacitor 8.7** (Node 22). Capacitor 9 CLI는 Node 24+ 필요.  
pnpm 11+ `minimumReleaseAge` → `pnpm-workspace.yaml`에 `minimumReleaseAge: 0` 설정됨.

## 웹 미리보기 (GitHub Pages)

배포 URL: **https://janghong-jun.github.io/HybridApp/**

1. GitHub 저장소 → **Settings → Pages → Build and deployment → Source: GitHub Actions**
2. `main`에 push 하면 `deploy-pages.yml`이 `dist`를 배포합니다.
3. 로컬에서 Pages와 동일 경로로 보려면:
   ```bash
   pnpm build:pages
   pnpm preview
   ```
   브라우저에서 표시된 주소 + `/HybridApp/` 로 접속합니다.

앱(Capacitor) 빌드는 `pnpm build` (`base: './'`) — Pages용 `build:pages`와 분리되어 있습니다.

## CI

`.github/workflows/ci.yml` — push/PR 시 `lint`, `format:check`, `build`.  
`.github/workflows/deploy-pages.yml` — `main` push 시 GitHub Pages 배포.

## Git

```bash
git init   # 최초 1회
git add .
git commit -m "chore: initial hybrid app scaffold"
```

원격 연결 후 GitHub Actions가 자동 실행됩니다.
