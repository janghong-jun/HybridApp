import { useEffect } from 'react'
import { pushNativeBackHandler } from '../lib/nativeBack'

/** 열린 오버레이·모달에서 네이티브/JS 뒤로가기로 닫기 */
export function useOverlayBack(isOpen: boolean, onClose: () => void): void {
  useEffect(() => {
    if (!isOpen) return
    return pushNativeBackHandler(() => {
      onClose()
      return true
    })
  }, [isOpen, onClose])
}
