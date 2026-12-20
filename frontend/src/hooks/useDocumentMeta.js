import { useEffect } from 'react'

/** Sets the page <title> and meta description for as long as the calling
 * page is mounted, restoring the site default on unmount/route change. */
export function useDocumentMeta(title, description) {
  useEffect(() => {
    const prevTitle = document.title
    const meta = document.querySelector('meta[name="description"]')
    const prevDescription = meta?.getAttribute('content')

    if (title) document.title = title
    if (description && meta) meta.setAttribute('content', description)

    return () => {
      document.title = prevTitle
      if (meta && prevDescription != null) meta.setAttribute('content', prevDescription)
    }
  }, [title, description])
}
