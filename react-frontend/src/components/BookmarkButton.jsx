import { useState, useEffect } from 'react'
import api from '../services/api.js'

// Star toggle used for both cases and citations. `url` is the toggle
// endpoint (e.g. /bookmarks/case/:id). Optimistic: the star flips right away
// and only flips back if the request fails. No opacity dip while saving --
// that used to make it look like the colour changed twice.
export default function BookmarkButton({ url, bookmarked, size = 'text-lg', label = 'this case' }) {
  const [active, setActive] = useState(!!bookmarked)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setActive(!!bookmarked)
  }, [bookmarked])

  const handleClick = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (saving) return
    const next = !active
    setActive(next)
    setSaving(true)
    try {
      await api.post(url)
    } catch {
      setActive(!next)
    } finally {
      setSaving(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      title={active ? 'Remove bookmark' : `Bookmark ${label}`}
      aria-label={active ? 'Remove bookmark' : `Bookmark ${label}`}
      aria-pressed={active}
      className={`${size} leading-none shrink-0 transition-colors ${
        active ? 'text-primary-700' : 'text-gray-300 hover:text-gray-400'
      }`}
    >
      {active ? '★' : '☆'}
    </button>
  )
}
