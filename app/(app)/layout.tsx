import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { SpaceProvider } from '@/components/space-provider'
import { BottomNav } from '@/components/bottom-nav'
import { Credit } from '@/components/credit'
import type { Profile, Space } from '@/lib/types'

export const dynamic = 'force-dynamic'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: membership } = await supabase
    .from('space_members')
    .select('space_id, couple_spaces(id, name, invite_code, anniversary)')
    .eq('user_id', user.id)
    .limit(1)
    .maybeSingle()
  if (!membership) redirect('/onboarding')

  const raw = membership.couple_spaces as unknown
  const space = (Array.isArray(raw) ? raw[0] : raw) as Space | null
  if (!space) redirect('/onboarding')

  const { data: rows } = await supabase
    .from('space_members')
    .select('user_id, profiles(id, full_name, avatar_url)')
    .eq('space_id', space.id)

  const members: Profile[] = ((rows ?? []) as { profiles: unknown }[])
    .map((r) => (Array.isArray(r.profiles) ? r.profiles[0] : r.profiles) as Profile | null)
    .filter((p): p is Profile => !!p)

  const me: Profile = members.find((m) => m.id === user.id) ?? {
    id: user.id,
    full_name: user.email ?? 'Kamu',
    avatar_url: null,
  }

  return (
    <SpaceProvider userId={user.id} me={me} space={space} members={members}>
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
        <div>{children}</div>
        <Credit className="mt-auto px-5 pt-10" />
      </div>
      <BottomNav />
    </SpaceProvider>
  )
}
