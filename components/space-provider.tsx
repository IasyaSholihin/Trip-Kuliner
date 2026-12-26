'use client'

import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { firstName } from '@/lib/utils'
import type { Profile, Space } from '@/lib/types'

interface SpaceCtx {
  userId: string
  me: Profile
  space: Space
  members: Profile[]
  partner: Profile | null
  nameOf: (id: string) => string
  creatorOf: (id: string) => string
}

const Ctx = createContext<SpaceCtx | null>(null)

export function useSpace() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useSpace harus dipakai di dalam SpaceProvider')
  return c
}

export function SpaceProvider({
  userId,
  me,
  space,
  members,
  children,
}: {
  userId: string
  me: Profile
  space: Space
  members: Profile[]
  children: ReactNode
}) {
  const router = useRouter()

  const value = useMemo<SpaceCtx>(
    () => ({
      userId,
      me,
      space,
      members,
      partner: members.find((m) => m.id !== userId) ?? null,
      creatorOf: (id: string) => {
        const p = members.find((m) => m.id === id)
        const n = p ? firstName(p.full_name) : 'pasangan'
        return id === userId ? `${n} (kamu)` : n
      },
      nameOf: (id: string) => {
        if (id === userId) return 'kamu'
        const p = members.find((m) => m.id === id)
        return p ? firstName(p.full_name) : 'pasangan'
      },
    }),
    [userId, me, space, members]
  )

  // Saat pasangan bergabung, muat ulang data ruang secara otomatis.
  useEffect(() => {
    const sb = createClient()
    const channel = sb
      .channel(`members:${space.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'space_members', filter: `space_id=eq.${space.id}` },
        () => router.refresh()
      )
      .subscribe()
    return () => {
      sb.removeChannel(channel)
    }
  }, [space.id, router])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
