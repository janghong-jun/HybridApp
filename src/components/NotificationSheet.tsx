import type { PermissionState } from '@capacitor/core'
import { useOverlayBack } from '../hooks/useOverlayBack'
import type { NotificationPreferences } from '../lib/localNotifications'

type SheetMode = 'onboarding' | 'settings'

interface NotificationSheetProps {
  mode: SheetMode
  preferences: NotificationPreferences
  permission: PermissionState | null
  exactAlarmPermission: PermissionState | null
  isScheduled: boolean | null
  statusMessage: string
  isBusy: boolean
  onClose: () => void
  onEnable: () => void
  onDisable: () => void
  onTimeChange: (index: number, time: string) => void
  onAddTime: () => void
  onRemoveTime: (index: number) => void
  onTest: () => void
  onOpenAppSettings: () => void
  onOpenExactAlarmSettings: () => void
}

export function NotificationSheet({
  mode,
  preferences,
  permission,
  exactAlarmPermission,
  isScheduled,
  statusMessage,
  isBusy,
  onClose,
  onEnable,
  onDisable,
  onTimeChange,
  onAddTime,
  onRemoveTime,
  onTest,
  onOpenAppSettings,
  onOpenExactAlarmSettings,
}: NotificationSheetProps) {
  useOverlayBack(true, onClose)

  const title = mode === 'onboarding' ? '알림 안내' : '알림 설정'

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="notification-sheet-title"
        className="w-full max-w-lg rounded-2xl border border-white/10 bg-slate-900 p-5 text-left shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2
            id="notification-sheet-title"
            className="text-lg font-semibold text-white"
          >
            {title}
          </h2>
          <button
            type="button"
            className="rounded-lg px-2 py-1 text-sm text-slate-400 hover:bg-white/10"
            onClick={onClose}
          >
            닫기
          </button>
        </div>

        {mode === 'onboarding' && (
          <p className="mb-4 text-sm leading-relaxed text-slate-400">
            Routine Challenger와 같은 방식의{' '}
            <strong className="text-slate-200">로컬 알림</strong>
            입니다. 서버 푸시(FCM)가 아니며 기기에 예약됩니다.
          </p>
        )}

        <p className="mb-3 text-xs text-slate-500">
          알림 권한: {permission ?? '확인 중…'} / 정확한 알람:{' '}
          {exactAlarmPermission ?? '—'}
          {isScheduled !== null && (
            <> / 예약: {isScheduled ? '있음' : '없음'}</>
          )}
        </p>

        <label className="mb-3 flex items-center gap-2 text-sm text-slate-300">
          <input
            type="checkbox"
            checked={preferences.enabled}
            onChange={(event) =>
              event.target.checked ? onEnable() : onDisable()
            }
            disabled={isBusy}
          />
          자동 알림 사용
        </label>

        <ul className="mb-4 space-y-2">
          {preferences.times.map((time, index) => (
            <li key={`${time}-${index}`} className="flex items-center gap-2">
              <input
                type="time"
                value={time}
                className="rounded-lg border border-white/10 bg-slate-800 px-2 py-1 text-sm text-white"
                onChange={(event) => onTimeChange(index, event.target.value)}
                disabled={isBusy || !preferences.enabled}
              />
              <button
                type="button"
                className="text-xs text-slate-500 hover:text-red-400"
                onClick={() => onRemoveTime(index)}
                disabled={preferences.times.length <= 1}
              >
                삭제
              </button>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-lg bg-white/10 px-3 py-2 text-xs text-slate-200"
            onClick={onAddTime}
            disabled={isBusy}
          >
            시간 추가
          </button>
          <button
            type="button"
            className="rounded-lg bg-violet-600 px-3 py-2 text-xs text-white"
            onClick={onTest}
            disabled={isBusy}
          >
            5초 뒤 테스트
          </button>
          <button
            type="button"
            className="rounded-lg bg-white/10 px-3 py-2 text-xs text-slate-200"
            onClick={onOpenAppSettings}
            disabled={isBusy}
          >
            앱 알림 설정
          </button>
          <button
            type="button"
            className="rounded-lg bg-white/10 px-3 py-2 text-xs text-slate-200"
            onClick={onOpenExactAlarmSettings}
            disabled={isBusy}
          >
            정확한 알람
          </button>
        </div>

        {statusMessage && (
          <p className="mt-3 text-xs text-violet-300" role="status">
            {statusMessage}
          </p>
        )}

        {mode === 'onboarding' && (
          <button
            type="button"
            className="mt-4 w-full rounded-xl bg-violet-600 py-2.5 text-sm font-medium text-white"
            onClick={onClose}
          >
            확인
          </button>
        )}
      </div>
    </div>
  )
}
