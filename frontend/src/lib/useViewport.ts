import { useEffect, useState } from 'react'

// 디자인 기준 반응형: wide = 뷰포트 너비 ≥ 900px (데스크톱)
export const WIDE_BREAKPOINT = 900

export function useViewport() {
  const [vw, setVw] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1280))
  useEffect(() => {
    const onResize = () => setVw(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return { vw, wide: vw >= WIDE_BREAKPOINT }
}
