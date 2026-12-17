import { LocalNotifications } from '@capacitor/local-notifications'
import type { PermissionState } from '@capacitor/core'
import type { LocalNotificationSchema } from '@capacitor/local-notifications'

export const DEFAULT_REMINDER_TIME = '21:00'
export const REMINDER_NOTIFICATION_ID_BASE = 901_000
export const TEST_NOTIFICATION_ID = 901_001
export const REMINDER_KIND = 'hybrid-reminder'
export const TEST_KIND = 'hybrid-test'
export const CHANNEL_ID = 'hybrid-reminders'

const PREFERENCES_KEY = 'hybrid_notification_preferences'
const MINUTES_PER_DAY = 24 * 60

export interface NotificationPreferences {
  enabled: boolean
  times: string[]
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  enabled: false,
  times: [DEFAULT_REMINDER_TIME],
}

async function ensureNotificationChannel(): Promise<void> {
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'HybridApp 알림',
      description: '예약 알림 및 테스트',
      importance: 5,
      visibility: 1,
      sound: 'default',
      vibration: true,
    })
  } catch (error) {
    console.error('알림 채널을 생성하지 못했습니다.', error)
  }
}

export function isValidReminderTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

export function isValidReminderTimes(values: string[]): boolean {
  return (
    values.length > 0 &&
    values.every(isValidReminderTime) &&
    new Set(values).size === values.length
  )
}

export function readNotificationPreferences(): NotificationPreferences {
  if (typeof window === 'undefined') return DEFAULT_NOTIFICATION_PREFERENCES

  try {
    const saved = window.localStorage.getItem(PREFERENCES_KEY)
    if (!saved) return DEFAULT_NOTIFICATION_PREFERENCES

    const parsed: unknown = JSON.parse(saved)
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('enabled' in parsed) ||
      typeof parsed.enabled !== 'boolean'
    ) {
      return DEFAULT_NOTIFICATION_PREFERENCES
    }

    const times =
      'times' in parsed && Array.isArray(parsed.times)
        ? parsed.times
        : 'time' in parsed && typeof parsed.time === 'string'
          ? [parsed.time]
          : null
    if (
      times === null ||
      !times.every((time): time is string => typeof time === 'string') ||
      !isValidReminderTimes(times)
    ) {
      return DEFAULT_NOTIFICATION_PREFERENCES
    }

    return { enabled: parsed.enabled, times }
  } catch (error) {
    console.error('알림 설정을 읽지 못했습니다.', error)
    return DEFAULT_NOTIFICATION_PREFERENCES
  }
}

export function saveNotificationPreferences(
  preferences: NotificationPreferences,
): void {
  if (!isValidReminderTimes(preferences.times)) {
    throw new Error(
      '알림 시간은 하나 이상이며 서로 다른 HH:mm 형식이어야 합니다.',
    )
  }
  window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences))
}

export async function checkNotificationPermission(): Promise<PermissionState> {
  const { display } = await LocalNotifications.checkPermissions()
  return display
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  const current = await checkNotificationPermission()
  if (current === 'granted') return current
  const { display } = await LocalNotifications.requestPermissions()
  return display
}

export async function checkExactAlarmPermission(): Promise<PermissionState> {
  const { exact_alarm } =
    await LocalNotifications.checkExactNotificationSetting()
  return exact_alarm
}

async function cancelReminderNotifications(): Promise<void> {
  const { notifications } = await LocalNotifications.getPending()
  const lastId = REMINDER_NOTIFICATION_ID_BASE + MINUTES_PER_DAY - 1
  const pending = notifications.filter(
    ({ id }) => id >= REMINDER_NOTIFICATION_ID_BASE && id <= lastId,
  )
  if (pending.length === 0) return
  await LocalNotifications.cancel({
    notifications: pending.map(({ id }) => ({ id })),
  })
}

export async function syncDailyReminders(
  enabled: boolean,
  times: string[],
): Promise<boolean> {
  await cancelReminderNotifications()
  if (!enabled) return false
  if (!isValidReminderTimes(times)) return false

  await ensureNotificationChannel()
  const notifications: LocalNotificationSchema[] = times.map((time) => {
    const [hour, minute] = time.split(':').map(Number)
    return {
      id: REMINDER_NOTIFICATION_ID_BASE + hour * 60 + minute,
      title: 'HybridApp 알림',
      body: '설정한 시각 알림입니다. 앱을 열어 확인하세요.',
      schedule: {
        on: { hour, minute },
        allowWhileIdle: true,
      },
      channelId: CHANNEL_ID,
      extra: { kind: REMINDER_KIND },
    }
  })

  try {
    await LocalNotifications.schedule({ notifications })
  } catch (error) {
    console.warn('정확한 알림 예약 실패, 일반 알람으로 재시도합니다.', error)
    await LocalNotifications.schedule({
      notifications: notifications.map((n) => ({
        ...n,
        schedule: { on: n.schedule?.on, allowWhileIdle: false },
      })),
    })
  }
  return true
}

export async function scheduleTestNotification(): Promise<void> {
  await ensureNotificationChannel()
  const notification: LocalNotificationSchema = {
    id: TEST_NOTIFICATION_ID,
    title: 'HybridApp 테스트 알림',
    body: '알림을 눌러 앱이 정상적으로 실행되는지 확인하세요.',
    schedule: { at: new Date(Date.now() + 5_000), allowWhileIdle: true },
    channelId: CHANNEL_ID,
    extra: { kind: TEST_KIND },
  }

  await LocalNotifications.cancel({
    notifications: [{ id: TEST_NOTIFICATION_ID }],
  })

  try {
    await LocalNotifications.schedule({ notifications: [notification] })
  } catch (error) {
    console.warn(
      '정확한 테스트 알람 예약 실패, 일반 알람으로 재시도합니다.',
      error,
    )
    await LocalNotifications.schedule({
      notifications: [
        {
          ...notification,
          schedule: { at: notification.schedule?.at, allowWhileIdle: false },
        },
      ],
    })
  }
}
