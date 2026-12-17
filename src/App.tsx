import { useCallback, useEffect, useState } from 'react'
import { DemoModal } from './components/DemoModal'
import { NotificationSheet } from './components/NotificationSheet'
import { useLocalNotifications } from './hooks/useLocalNotifications'
import {
  NATIVE_BACK_EXIT_CONFIRM_MS,
  useNativeBackButton,
} from './hooks/useNativeBackButton'
import { initNativeShell, isNative } from './lib/native'

function App() {
  const [count, setCount] = useState(0)
  const [demoOpen, setDemoOpen] = useState(false)
  const [exitToast, setExitToast] = useState(false)
  const notifications = useLocalNotifications()

  useEffect(() => {
    void initNativeShell()
  }, [])

  const handleExitPrompt = useCallback(() => {
    setExitToast(true)
  }, [])

  useNativeBackButton(handleExitPrompt)

  useEffect(() => {
    if (!exitToast) return
    const timer = window.setTimeout(() => {
      setExitToast(false)
    }, NATIVE_BACK_EXIT_CONFIRM_MS)
    return () => window.clearTimeout(timer)
  }, [exitToast])

  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-white/10 bg-slate-900 px-4">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
          <span className="text-sm font-medium text-violet-300">Hybrid</span>
          <div className="flex items-center gap-2">
            {isNative && (
              <button
                type="button"
                className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-slate-300"
                onClick={notifications.openSettings}
              >
                알림
              </button>
            )}
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-slate-400">
              {isNative ? '앱(WebView)' : '브라우저'}
            </span>
          </div>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-white">
          테스트야
        </h1>
        <p className="max-w-sm text-sm leading-relaxed text-slate-400">
          Routine Challenger 앱 패턴: 로컬 알림·권한, 오버레이 우선 뒤로가기, 두
          번 눌러 종료.
        </p>
        <button
          type="button"
          onClick={() => setCount((n) => n + 1)}
          className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-violet-900/40 transition hover:bg-violet-500 active:scale-[0.98]"
        >
          탭 {count}
        </button>
        <button
          type="button"
          onClick={() => setDemoOpen(true)}
          className="rounded-xl border border-white/15 px-5 py-2.5 text-sm text-slate-200"
        >
          모달 열기 (뒤로가기 테스트)
        </button>
      </main>

      <footer className="pb-safe text-center text-xs text-slate-500">
        <p className="py-4">하단 시스템 영역 여백</p>
      </footer>

      {demoOpen && (
        <DemoModal title="샘플 모달" onClose={() => setDemoOpen(false)} />
      )}

      {notifications.sheetMode && (
        <NotificationSheet
          mode={notifications.sheetMode}
          preferences={notifications.preferences}
          permission={notifications.permission}
          exactAlarmPermission={notifications.exactAlarmPermission}
          isScheduled={notifications.isScheduled}
          statusMessage={notifications.statusMessage}
          isBusy={notifications.isBusy}
          onClose={notifications.closeSheet}
          onEnable={() => void notifications.enableNotifications()}
          onDisable={notifications.disableNotifications}
          onTimeChange={notifications.updateReminderTime}
          onAddTime={notifications.addReminderTime}
          onRemoveTime={notifications.removeReminderTime}
          onTest={() => void notifications.runTestNotification()}
          onOpenAppSettings={() =>
            void notifications.openAppNotificationSettings()
          }
          onOpenExactAlarmSettings={() =>
            void notifications.openExactAlarmSettings()
          }
        />
      )}

      {exitToast && (
        <div
          className="fixed inset-x-4 bottom-6 z-30 rounded-xl bg-black/80 px-4 py-3 text-center text-sm text-white"
          role="status"
        >
          뒤로가기를 한 번 더 누르면 앱이 종료됩니다.
        </div>
      )}
    </div>
  )
}

export default App
