'use client'

import { sitePath } from './paths'
import { useEffect, useState } from 'react'

export function useLocalData<T>(url: string, enabled = true) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    fetch(sitePath(url), { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.json() as Promise<T>
      })
      .then(setData, () => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [attempt, enabled, url])
  return { data, error, retry: () => { setError(false); setAttempt(attempt + 1) } }
}
