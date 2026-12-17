import type { ReactNode } from 'react'
import { useOverlayBack } from '../hooks/useOverlayBack'

interface DemoModalProps {
  title: string
  children?: ReactNode
  onClose: () => void
}

export function DemoModal({ title, children, onClose }: DemoModalProps) {
  useOverlayBack(true, onClose)

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-6"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-modal-title"
        className="w-full max-w-sm rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2
          id="demo-modal-title"
          className="mb-2 text-lg font-semibold text-white"
        >
          {title}
        </h2>
        <p className="mb-4 text-sm text-slate-400">
          {children ?? '뒤로가기를 누르면 이 창이 먼저 닫힙니다.'}
        </p>
        <button
          type="button"
          className="w-full rounded-xl bg-white/10 py-2 text-sm text-white"
          onClick={onClose}
        >
          닫기
        </button>
      </div>
    </div>
  )
}
