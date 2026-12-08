'use client'

import { useEffect, useState } from 'react'
import { apiRequest, errorMessage } from './apiClient'

// One shared fetch lifecycle for the three managers and the public library.
export function useApi<T>(endpoint: string) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    setData(undefined)
    apiRequest<T>(endpoint, { signal: controller.signal })
      .then(value => { if (!controller.signal.aborted) setData(value) })
      .catch(error => { if (!controller.signal.aborted) setError(errorMessage(error)) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [endpoint, revision])
  return { data, error, loading, reload: () => setRevision(value => value + 1) }
}
