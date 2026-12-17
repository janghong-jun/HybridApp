import { useEffect, useState } from 'react'
import { initNativeShell, isNative } from './lib/native'

function App() {
  const [count, setCount] = useState(0)

  useEffect(() => {
    void initNativeShell()
  }, [])

  return (
    <div className="flex min-h-screen-safe flex-col">
      <header className="border-b border-white/10 bg-slate-900/80 px-safe pt-safe backdrop-blur">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
          <span className="text-sm font-medium text-violet-300">Hybrid</span>
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-slate-400">
            {isNative ? '앱(WebView)' : '브라우저'}
          </span>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-white">
          테스트야
        </h1>
        <p className="max-w-sm text-sm leading-relaxed text-slate-400">
          빌드 결과물이 앱에 번들되어 별도 도메인 없이 동작합니다. 헤더는 노치
          영역을 피하도록 safe-area 클래스를 사용합니다.
        </p>
        <button
          type="button"
          onClick={() => setCount((n) => n + 1)}
          className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-violet-900/40 transition hover:bg-violet-500 active:scale-[0.98]"
        >
          탭 {count}
        </button>
      </main>

      <footer className="pb-safe text-center text-xs text-slate-500">
        <p className="py-4">하단 safe-area (홈 인디케이터) 대응</p>
      </footer>
    </div>
  )
}

export default App
