/**
 * 앱에 넣기 전 dist 구조 점검 (외부 프로젝트 복사 후)
 * 사용: node scripts/verify-dist.mjs [entry=worklist/worklist.html]
 */
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const entry = process.argv[2] ?? 'index.html'

function fail(msg) {
  console.error(`[verify-dist] FAIL: ${msg}`)
  process.exit(1)
}

if (!existsSync(dist)) {
  fail('dist/ 폴더가 없습니다. 다른 프로젝트 build 결과를 dist 에 넣으세요.')
}

const indexPath = path.join(dist, 'index.html')
const entryPath = path.join(dist, entry)

if (!existsSync(indexPath)) {
  console.warn(
    '[verify-dist] WARN: dist/index.html 없음 — Capacitor는 기본적으로 index.html 을 엽니다.',
  )
}

if (!existsSync(entryPath)) {
  fail(
    `진입 파일 없음: dist/${entry}\n` +
      '  - dist 안에 빌드 "루트" 내용을 넣었는지 확인 (dist/dist 중첩 X)\n' +
      '  - 복사 후: pnpm sync (pnpm cap:sync 는 이 repo build 로 덮어씀)',
  )
}

if (existsSync(indexPath)) {
  const html = readFileSync(indexPath, 'utf8')
  const abs = html.match(/(?:href|src)=["']\/(?!\/)/g)
  if (abs?.length) {
    console.warn(
      '[verify-dist] WARN: index.html 에 절대경로(/...) 링크가 있습니다. 앱에서는 base ./ 빌드 권장.',
    )
  }
}

console.log(`[verify-dist] OK: dist/${entry} 존재`)
console.log('[verify-dist] 다음: pnpm sync → 앱 삭제 후 재설치 또는 Run')
