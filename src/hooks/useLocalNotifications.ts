import { App } from '@capacitor/app'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import type { PermissionState, PluginListenerHandle } from '@capacitor/core'
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import {
  checkExactAlarmPermission,
  checkNotificationPermission,
  readNotificationPreferences,
  requestNotificationPermission,
  saveNotificationPreferences,
  scheduleTestNotification,
  syncDailyReminders,
  type NotificationPreferences,
} from '../lib/localNotifications'

interface NotificationSettingsPlugin {
  openAppNotificationSettings(): Promise<void>
}

const NotificationSettings = registerPlugin<NotificationSettingsPlugin>(
  'NotificationSettings',
)

const ONBOARDING_SEEN_KEY = 'hybrid_notification_onboarding_seen'

type SheetMode = 'onboarding' | 'settings' | null

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : '알림 설정 중 오류가 발생했습니다.'
}

function subscribeToNativePlatform(): () => void {
  return () => {}
}

function getNativeSnapshot(): boolean {
  return Capacitor.isNativePlatform()
}

function getServerSnapshot(): boolean {
  return false
}

function readOnboardingSeen(): boolean {
  try {
    return window.localStorage.getItem(ONBOARDING_SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export function useLocalNotifications() {
  const isNative = useSyncExternalStore(
    subscribeToNativePlatform,
    getNativeSnapshot,
    getServerSnapshot,
  )
  const [preferences, setPreferences] = useState(readNotificationPreferences)
  const [permission, setPermission] = useState<PermissionState | null>(null)
  const [exactAlarmPermission, setExactAlarmPermission] =
    useState<PermissionState | null>(null)
  const [isScheduled, setIsScheduled] = useState<boolean | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(readOnboardingSeen)
  const [statusMessage, setStatusMessage] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  const sheetMode: SheetMode = settingsOpen
    ? 'settings'
    : isNative && permission !== null && !hasSeenOnboarding
      ? 'onboarding'
      : null

  const refreshPermissionState = useCallback(async () => {
    const [nextPermission, nextExact] = await Promise.all([
      checkNotificationPermission(),
      checkExactAlarmPermission(),
    ])
    setPermission(nextPermission)
    setExactAlarmPermission(nextExact)
  }, [])

  const applySchedule = useCallback((prefs: NotificationPreferences) => {
    void syncDailyReminders(prefs.enabled, prefs.times).then((scheduled) => {
      setIsScheduled(scheduled)
    })
  }, [])

  useEffect(() => {
    if (!isNative) return

    let active = true
    let appStateListener: PluginListenerHandle | null = null

    const refresh = () => {
      void refreshPermissionState().catch((error: unknown) => {
        console.error(error)
        if (active) setPermission('prompt')
      })
    }

    refresh()

    void App.addListener('appStateChange', ({ isActive }) => {
      if (isActive) refresh()
    }).then((handle) => {
      appStateListener = handle
    })

    return () => {
      active = false
      void appStateListener?.remove()
    }
  }, [isNative, refreshPermissionState])

  useEffect(() => {
    if (!isNative) return
    applySchedule(preferences)
  }, [isNative, preferences, applySchedule])

  const persistPreferences = (next: NotificationPreferences) => {
    saveNotificationPreferences(next)
    setPreferences(next)
    applySchedule(next)
  }

  const closeSheet = () => {
    setSettingsOpen(false)
    setStatusMessage('')
    if (!hasSeenOnboarding) {
      window.localStorage.setItem(ONBOARDING_SEEN_KEY, '1')
      setHasSeenOnboarding(true)
    }
  }

  const enableNotifications = async () => {
    setIsBusy(true)
    setStatusMessage('')
    try {
      const display = await requestNotificationPermission()
      setPermission(display)
      if (display !== 'granted') {
        setStatusMessage('알림 권한이 필요합니다.')
        return
      }
      const next = { ...preferences, enabled: true }
      persistPreferences(next)
      setStatusMessage('자동 알림을 켰습니다.')
    } catch (error) {
      setStatusMessage(getErrorMessage(error))
    } finally {
      setIsBusy(false)
    }
  }

  const disableNotifications = () => {
    const next = { ...preferences, enabled: false }
    persistPreferences(next)
    setStatusMessage('자동 알림을 껐습니다.')
  }

  const runTestNotification = async () => {
    setIsBusy(true)
    setStatusMessage('')
    try {
      const display = await requestNotificationPermission()
      setPermission(display)
      if (display !== 'granted') {
        setStatusMessage('테스트 알림에 권한이 필요합니다.')
        return
      }
      await scheduleTestNotification()
      setStatusMessage('5초 뒤 테스트 알림이 표시됩니다.')
    } catch (error) {
      setStatusMessage(getErrorMessage(error))
    } finally {
      setIsBusy(false)
    }
  }

  const openAppNotificationSettings = async () => {
    setIsBusy(true)
    try {
      await NotificationSettings.openAppNotificationSettings()
    } catch (error) {
      setStatusMessage(getErrorMessage(error))
    } finally {
      setIsBusy(false)
    }
  }

  const openExactAlarmSettings = async () => {
    setIsBusy(true)
    try {
      const result = await LocalNotifications.changeExactNotificationSetting()
      setExactAlarmPermission(result.exact_alarm)
    } catch (error) {
      setStatusMessage(getErrorMessage(error))
    } finally {
      setIsBusy(false)
    }
  }

  const updateReminderTime = (index: number, time: string) => {
    const times = [...preferences.times]
    times[index] = time
    persistPreferences({ ...preferences, times })
  }

  const addReminderTime = () => {
    if (preferences.times.length >= 5) return
    persistPreferences({
      ...preferences,
      times: [...preferences.times, '09:00'],
    })
  }

  const removeReminderTime = (index: number) => {
    if (preferences.times.length <= 1) return
    persistPreferences({
      ...preferences,
      times: preferences.times.filter((_, i) => i !== index),
    })
  }

  return {
    isNative,
    sheetMode,
    preferences,
    permission,
    exactAlarmPermission,
    isScheduled,
    statusMessage,
    isBusy,
    openSettings: () => {
      setStatusMessage('')
      setSettingsOpen(true)
    },
    closeSheet,
    enableNotifications,
    disableNotifications,
    updateReminderTime,
    addReminderTime,
    removeReminderTime,
    runTestNotification,
    openAppNotificationSettings,
    openExactAlarmSettings,
  }
}
