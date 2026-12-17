import { App } from '@capacitor/app'
import { Capacitor, type PluginListenerHandle } from '@capacitor/core'
import { useEffect, useRef } from 'react'
import { consumeNativeBack } from '../lib/nativeBack'

export const NATIVE_BACK_EXIT_CONFIRM_MS = 2000

export function useNativeBackButton(
  onExitPrompt: () => void,
  onBack: () => boolean = consumeNativeBack,
) {
  const onExitPromptRef = useRef(onExitPrompt)
  const onBackRef = useRef(onBack)

  useEffect(() => {
    onExitPromptRef.current = onExitPrompt
    onBackRef.current = onBack
  }, [onBack, onExitPrompt])

  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return

    let disposed = false
    let listener: PluginListenerHandle | undefined
    let exitConfirmTimer: number | null = null

    const listenerPromise = App.addListener('backButton', ({ canGoBack }) => {
      if (onBackRef.current()) {
        if (exitConfirmTimer !== null) {
          window.clearTimeout(exitConfirmTimer)
          exitConfirmTimer = null
        }
        return
      }

      if (canGoBack) {
        if (exitConfirmTimer !== null) {
          window.clearTimeout(exitConfirmTimer)
          exitConfirmTimer = null
        }
        window.history.back()
        return
      }

      if (exitConfirmTimer !== null) {
        window.clearTimeout(exitConfirmTimer)
        exitConfirmTimer = null
        void App.exitApp().catch((error: unknown) => {
          console.error('앱을 종료하지 못했습니다.', error)
        })
        return
      }

      onExitPromptRef.current()
      exitConfirmTimer = window.setTimeout(() => {
        exitConfirmTimer = null
      }, NATIVE_BACK_EXIT_CONFIRM_MS)
    })

    void listenerPromise
      .then((handle) => {
        if (disposed) {
          void handle.remove()
          return
        }
        listener = handle
      })
      .catch((error: unknown) => {
        console.error('Android 뒤로가기 리스너를 등록하지 못했습니다.', error)
      })

    return () => {
      disposed = true
      if (listener) void listener.remove()
      if (exitConfirmTimer !== null) window.clearTimeout(exitConfirmTimer)
    }
  }, [])
}
