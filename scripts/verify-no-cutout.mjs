/**
 * 노치/컷아웃 미사용 설정 정적·(선택) 기기 검증
 * 사용: node scripts/verify-no-cutout.mjs
 */
import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
let ok = true

function fail(msg) {
  console.error(`[verify-no-cutout] FAIL: ${msg}`)
  ok = false
}

function pass(msg) {
  console.log(`[verify-no-cutout] OK: ${msg}`)
}

const v28 = path.join(root, 'android/app/src/main/res/values-v28/styles.xml')
if (!existsSync(v28)) {
  fail('values-v28/styles.xml 없음')
} else {
  const xml = readFileSync(v28, 'utf8')
  if (
    !xml.includes('windowLayoutInDisplayCutoutMode') ||
    !xml.includes('never') ||
    xml.includes('shortEdges')
  ) {
    fail('windowLayoutInDisplayCutoutMode 가 never 가 아님')
  } else {
    pass('cutoutMode = never')
  }
}

const main = path.join(
  root,
  'android/app/src/main/java/com/example/hybridapp/MainActivity.java',
)
const mainSrc = readFileSync(main, 'utf8')
if (!mainSrc.includes('setDecorFitsSystemWindows(getWindow(), true)')) {
  fail('MainActivity 에 setDecorFitsSystemWindows(true) 없음')
} else {
  pass('decorFitsSystemWindows = true')
}

const nativeTs = readFileSync(path.join(root, 'src/lib/native.ts'), 'utf8')
if (!nativeTs.includes('overlay: false')) {
  fail('StatusBar overlay 가 false 가 아님')
} else {
  pass('StatusBar.setOverlaysWebView(false)')
}

const html = readFileSync(path.join(root, 'index.html'), 'utf8')
if (html.includes('viewport-fit=cover')) {
  fail('index.html 에 viewport-fit=cover 가 남아 있음')
} else {
  pass('viewport-fit=cover 제거됨')
}

const localProps = path.join(root, 'android/local.properties')
if (existsSync(localProps)) {
  const text = readFileSync(localProps, 'utf8')
  const m = text.match(/sdk\.dir=(.+)/)
  if (m) {
    const sdk = m[1].trim().replace(/\\\\/g, '\\').replace(/\\:/g, ':')
    const adb = path.join(sdk, 'platform-tools', 'adb.exe')
    if (existsSync(adb)) {
      try {
        const devices = execSync(`"${adb}" devices`, { encoding: 'utf8' })
        if (devices.includes('\tdevice')) {
          const appId = readFileSync(
            path.join(root, 'capacitor.config.ts'),
            'utf8',
          ).match(/appId:\s*['"]([^'"]+)['"]/)?.[1]
          if (appId) {
            execSync(`"${adb}" shell am force-stop ${appId}`, {
              stdio: 'ignore',
            })
            execSync(`"${adb}" shell am start -n ${appId}/.MainActivity`, {
              stdio: 'ignore',
            })
            execSync('timeout /t 2 /nobreak >nul', {
              shell: true,
              stdio: 'ignore',
            })
            const dump = execSync(`"${adb}" shell dumpsys window displays`, {
              encoding: 'utf8',
              maxBuffer: 5_000_000,
            })
            if (/mInsetsRoundedCorner|DisplayCutout|cutout/i.test(dump)) {
              console.log(
                '[verify-no-cutout] 기기 window dump 수집됨 (컷아웃은 기기 하드웨어에 존재할 수 있음 — 앱은 never+fitsSystemWindows 로 침범하지 않음)',
              )
            }
            pass('연결된 기기에서 앱 기동 확인')
          }
        } else {
          console.log(
            '[verify-no-cutout] SKIP: 기기 없음 — Studio Run 후 헤더가 상태바와 겹치지 않는지 눈으로 확인',
          )
        }
      } catch {
        console.log('[verify-no-cutout] SKIP: adb 런타임 검증 생략')
      }
    }
  }
} else {
  console.log('[verify-no-cutout] SKIP: local.properties 없음 (adb 검증 생략)')
}

process.exit(ok ? 0 : 1)
