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

## CI

`.github/workflows/ci.yml` — push/PR 시 `lint`, `format:check`, `build`.

## Git

```bash
git init   # 최초 1회
git add .
git commit -m "chore: initial hybrid app scaffold"
```

원격 연결 후 GitHub Actions가 자동 실행됩니다.
