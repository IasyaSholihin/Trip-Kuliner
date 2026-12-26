import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { OnboardingClient } from './onboarding-client'

export const metadata = { title: 'Mulai' }

export default async function OnboardingPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: member } = await supabase.from('space_members').select('space_id').eq('user_id', user.id).limit(1).maybeSingle()
  if (member) redirect('/')

  const { data: profile } = await supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle()
  const name = (profile?.full_name as string | undefined) || (user.email ?? '')

  return <OnboardingClient name={name} />
}
