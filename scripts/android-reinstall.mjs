import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const androidDir = path.join(root, 'android')
const debugApk = path.join(
  androidDir,
  'app',
  'build',
  'outputs',
  'apk',
  'debug',
  'app-debug.apk',
)
const isWin = process.platform === 'win32'
const gradlew = path.join(androidDir, isWin ? 'gradlew.bat' : 'gradlew')

const STUDIO_JBR_CANDIDATES = [
  process.env['ANDROID_STUDIO_JBR'],
  isWin &&
    path.join(
      process.env.ProgramFiles ?? '',
      'Android',
      'Android Studio',
      'jbr',
    ),
  isWin &&
    path.join(
      process.env.LOCALAPPDATA ?? '',
      'Programs',
      'Android Studio',
      'jbr',
    ),
  isWin &&
    path.join(
      process.env.ProgramFiles ?? '',
      'JetBrains',
      'Android Studio',
      'jbr',
    ),
].filter(Boolean)

function resolveSdkDir() {
  const localProps = path.join(androidDir, 'local.properties')
  try {
    const text = readFileSync(localProps, 'utf8')
    const match = text.match(/sdk\.dir=(.+)/)
    if (match) {
      return match[1].trim().replace(/\\\\/g, '\\').replace(/\\:/g, ':')
    }
  } catch {
    // no local.properties
  }
  return process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT ?? null
}

const sdkDir = resolveSdkDir()

function resolveAdb() {
  if (sdkDir) {
    const adbPath = path.join(
      sdkDir,
      'platform-tools',
      isWin ? 'adb.exe' : 'adb',
    )
    if (existsSync(adbPath)) return `"${adbPath}"`
  }
  return 'adb'
}

function getJavaMajor(javaHome) {
  const javaBin = path.join(javaHome, 'bin', isWin ? 'java.exe' : 'java')
  try {
    const out = execSync(`"${javaBin}" -version 2>&1`, {
      encoding: 'utf8',
      shell: true,
    })
    const match = out.match(/version "(\d+)/)
    return match ? Number(match[1]) : 0
  } catch {
    return 0
  }
}

function resolveJavaHome() {
  const studio = STUDIO_JBR_CANDIDATES.find((candidate) =>
    existsSync(path.join(candidate, 'bin', isWin ? 'java.exe' : 'java')),
  )

  const fromEnv =
    process.env.JAVA_HOME &&
    existsSync(
      path.join(process.env.JAVA_HOME, 'bin', isWin ? 'java.exe' : 'java'),
    )
      ? process.env.JAVA_HOME
      : null

  // JDK 21 미만(또는 구버전 JAVA_HOME)이면 AGP/Gradle 로드 실패 가능 → Studio JBR 우선
  if (fromEnv && getJavaMajor(fromEnv) >= 21) {
    return fromEnv
  }
  if (studio) {
    return studio
  }
  if (fromEnv) {
    return fromEnv
  }
  return null
}

const adb = resolveAdb()
const javaHome = resolveJavaHome()

const pathSep = isWin ? ';' : ':'
const platformTools = sdkDir ? path.join(sdkDir, 'platform-tools') : ''
const gradleEnv = {
  ...process.env,
  ...(javaHome ? { JAVA_HOME: javaHome } : {}),
  ...(sdkDir
    ? {
        ANDROID_HOME: sdkDir,
        ANDROID_SDK_ROOT: sdkDir,
      }
    : {}),
  ...(platformTools
    ? {
        PATH: `${platformTools}${pathSep}${process.env.PATH ?? ''}`,
      }
    : {}),
}

function readAppId() {
  const configPath = path.join(root, 'capacitor.config.ts')
  const text = readFileSync(configPath, 'utf8')
  const match = text.match(/appId:\s*['"]([^'"]+)['"]/)
  if (!match) {
    throw new Error('capacitor.config.ts 에서 appId 를 찾을 수 없습니다.')
  }
  return match[1]
}

function run(command, options = {}) {
  execSync(command, {
    stdio: 'inherit',
    shell: true,
    env: gradleEnv,
    ...options,
  })
}

function listReadyDevices() {
  try {
    const out = execSync(`${adb} devices`, {
      encoding: 'utf8',
      shell: true,
      env: gradleEnv,
    })
    return out
      .split(/\r?\n/)
      .slice(1)
      .map((line) => line.trim())
      .filter((line) => line && line.includes('\tdevice'))
  } catch {
    return []
  }
}

function ensureDevice({ strict = true } = {}) {
  const ready = listReadyDevices()
  if (ready.length > 0) return true
  const msg =
    '[android-reinstall] 연결된 기기/에뮬레이터가 없습니다.\n' +
    '  - 에뮬레이터를 켠 뒤 홈 화면까지 부팅하거나 USB 디버깅을 켜세요.\n' +
    '  - Gradle 빌드(1분+) 동안 연결을 유지하세요.\n' +
    `  - 확인: ${adb} devices`
  if (strict) {
    console.error(msg)
    process.exit(1)
  }
  console.warn(msg)
  return false
}

function waitForBoot(maxMs = 120_000) {
  const start = Date.now()
  while (Date.now() - start < maxMs) {
    try {
      const booted = execSync(`${adb} shell getprop sys.boot_completed`, {
        encoding: 'utf8',
        shell: true,
        env: gradleEnv,
      }).trim()
      if (booted === '1') return
    } catch {
      // emulator still starting
    }
    execSync(isWin ? 'timeout /t 2 /nobreak >nul' : 'sleep 2', {
      shell: true,
      stdio: 'ignore',
    })
  }
  console.error(
    '[android-reinstall] 에뮬레이터 부팅이 끝나지 않았습니다 (sys.boot_completed ≠ 1).',
  )
  process.exit(1)
}

function requireJava() {
  if (javaHome) {
    console.log(`[android-reinstall] JAVA_HOME=${javaHome}`)
    return
  }
  console.error(
    '[android-reinstall] JAVA_HOME 이 없습니다.\n' +
      '  - Android Studio JBR 경로를 찾지 못했습니다.\n' +
      '  - 예: C:\\Program Files\\Android\\Android Studio\\jbr',
  )
  process.exit(1)
}

function adbShellOut(command) {
  return execSync(`${adb} ${command}`, {
    encoding: 'utf8',
    shell: true,
    env: gradleEnv,
  }).trim()
}

function installApkOnDevice() {
  if (!ensureDevice({ strict: false })) {
    console.log(
      `\n[android-reinstall] APK만 생성됨 (설치 스킵):\n  ${debugApk}\n` +
        '  에뮬/실기기 연결 후: pnpm android:install',
    )
    process.exit(0)
  }
  waitForBoot()
  run(`${adb} install -r "${debugApk}"`)
  try {
    run(`${adb} shell am start -n ${readAppId()}/.MainActivity`)
  } catch {
    console.log('[android-reinstall] 설치 완료 (실행은 수동으로 해도 됨)')
  }
}

const appId = readAppId()
const mode = process.argv[2] ?? 'reinstall'

if (mode === 'clean') {
  requireJava()
  run(`"${gradlew}" clean`, { cwd: androidDir })
  console.log('[android-reinstall] Gradle clean 완료')
  process.exit(0)
}

if (mode === 'uninstall') {
  if (!ensureDevice()) waitForBoot()
  try {
    const result = adbShellOut(`uninstall ${appId}`)
    console.log(`[android-reinstall] 제거: ${result || 'OK'}`)
  } catch {
    console.log('[android-reinstall] 제거할 앱 없음 또는 스킵')
  }
  process.exit(0)
}

if (mode === 'assemble') {
  requireJava()
  run(`"${gradlew}" assembleDebug`, { cwd: androidDir })
  console.log(`[android-reinstall] ${debugApk}`)
  process.exit(0)
}

if (mode === 'install' || mode === 'reinstall') {
  if (mode === 'reinstall') {
    if (ensureDevice({ strict: false })) {
      waitForBoot()
      try {
        const result = adbShellOut(`uninstall ${appId}`)
        console.log(`[android-reinstall] 제거됨: ${result || appId}`)
      } catch {
        console.log('[android-reinstall] 제거 스킵 (미설치 등)')
      }
    }
  }

  requireJava()
  console.log('[android-reinstall] assembleDebug (기기 없어도 빌드 가능)…')
  run(`"${gradlew}" assembleDebug`, { cwd: androidDir })

  console.log('[android-reinstall] 기기에 설치 시도…')
  installApkOnDevice()
  console.log('[android-reinstall] 완료')
}
