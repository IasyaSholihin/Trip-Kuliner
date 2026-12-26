import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Tautan "lupa kata sandi" dari email mendarat di sini, lalu diarahkan ke form kata sandi baru.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(`${origin}/reset-password`)
  }
  return NextResponse.redirect(`${origin}/login`)
}
