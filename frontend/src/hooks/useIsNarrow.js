import { useEffect, useState } from 'react'

/** Matches the export's nav breakpoint: below 900px shows the mobile hamburger nav. */
export function useIsNarrow(breakpoint = 900) {
  const [isNarrow, setIsNarrow] = useState(
    typeof window !== 'undefined' ? window.innerWidth < breakpoint : false,
  )

  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < breakpoint)
    window.addEventListener('resize', onResize)
    onResize()
    return () => window.removeEventListener('resize', onResize)
  }, [breakpoint])

  return isNarrow
}
