// 상태 4종(REQ-CM-05): 로딩 / 정상 / 빈 / 에러
export function Spinner({ full = false }: { full?: boolean }) {
  return (
    <div className={`flex items-center justify-center ${full ? 'h-screen' : 'py-16'}`}>
      <div
        className="h-7 w-7 animate-spin rounded-full border-2 border-line border-t-terra"
        aria-label="로딩 중"
      />
    </div>
  )
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-3 text-3xl">🍽️</div>
      <p className="font-medium text-ink">{title}</p>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <p className="font-medium text-terra">문제가 발생했어요</p>
      <p className="mt-1 text-sm text-muted">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 rounded-xl border border-line bg-card px-4 py-2 text-sm font-medium text-ink"
        >
          다시 시도
        </button>
      )}
    </div>
  )
}
