/**
 * dist HTML 의 링크 패턴 점검 (앱 WebView 에서 깨지기 쉬운 형태)
 * node scripts/scan-dist-links.mjs
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')

function walk(dir, files = []) {
  if (!existsSync(dir)) return files
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name)
    if (statSync(p).isDirectory()) walk(p, files)
    else if (name.endsWith('.html')) files.push(p)
  }
  return files
}

if (!existsSync(dist)) {
  console.error('[scan-dist-links] dist 없음')
  process.exit(1)
}

const htmlFiles = walk(dist)
let warns = 0

for (const file of htmlFiles) {
  const rel = path.relative(dist, file)
  const html = readFileSync(file, 'utf8')
  if (/target\s*=\s*["']_blank["']/i.test(html)) {
    console.warn(
      `[WARN] ${rel}: target="_blank" — WebView 에서 안 열릴 수 있음 → _self 또는 상대 href`,
    )
    warns++
  }
  if (/href\s*=\s*["']https?:\/\/localhost/i.test(html)) {
    console.warn(
      `[WARN] ${rel}: http(s)://localhost — 상대경로(./page.html) 권장`,
    )
    warns++
  }
  if (/href\s*=\s*["']https?:\/\/127\.0\.0\.1/i.test(html)) {
    console.warn(`[WARN] ${rel}: 127.0.0.1 절대 URL → dist 내 상대 경로 권장`)
    warns++
  }
}

if (warns === 0) {
  console.log(`[scan-dist-links] OK: ${htmlFiles.length}개 HTML`)
} else {
  console.log(
    `[scan-dist-links] ${warns}건 경고 → HTML 수정 후 dist 재복사 + pnpm sync`,
  )
  process.exit(1)
}
