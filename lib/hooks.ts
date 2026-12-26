'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { errMessage } from '@/lib/utils'

/**
 * Ambil data + langganan Supabase Realtime.
 * Setiap ada perubahan di tabel milik ruang ini (dari kamu atau pasangan), data dimuat ulang.
 */
export function useLive<T>(
  fetcher: (sb: SupabaseClient) => Promise<T>,
  tables: string[],
  spaceId: string,
  key = ''
) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  const load = useCallback(async () => {
    try {
      const result = await fetcherRef.current(createClient())
      setData(result)
      setError(null)
    } catch (e) {
      setError(errMessage(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load, key, spaceId])

  const tableKey = tables.join(',')
  useEffect(() => {
    const sb = createClient()
    let timer: ReturnType<typeof setTimeout> | undefined
    const trigger = () => {
      if (timer) clearTimeout(timer)
      timer = setTimeout(load, 250)
    }
    const channel = sb.channel(`live:${spaceId}:${tableKey}:${key}`)
    for (const table of tableKey.split(',')) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table, filter: `space_id=eq.${spaceId}` },
        trigger
      )
    }
    channel.subscribe()
    window.addEventListener('focus', trigger)
    return () => {
      if (timer) clearTimeout(timer)
      window.removeEventListener('focus', trigger)
      sb.removeChannel(channel)
    }
  }, [spaceId, tableKey, key, load])

  return { data, loading, error, reload: load }
}
