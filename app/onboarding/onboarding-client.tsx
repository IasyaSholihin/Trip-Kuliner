'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { KeyRound, Loader2, Sparkles } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Field } from '@/components/ui'
import { firstName, pesanError } from '@/lib/utils'

export function OnboardingClient({ name }: { name: string }) {
  const router = useRouter()
  const [spaceName, setSpaceName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState<'buat' | 'gabung' | null>(null)
  const [err, setErr] = useState<string | null>(null)

  async function buat(e: FormEvent) {
    e.preventDefault()
    setErr(null)
    setBusy('buat')
    const { error } = await createClient().rpc('create_space', { p_name: spaceName.trim() || 'Kita berdua' })
    setBusy(null)
    if (error) return setErr(pesanError(error.message))
    router.replace('/')
    router.refresh()
  }

  async function gabung(e: FormEvent) {
    e.preventDefault()
    setErr(null)
    if (code.trim().length !== 6) return setErr('Kode undangan terdiri dari 6 karakter.')
    setBusy('gabung')
    const { error } = await createClient().rpc('join_space', { p_code: code.trim().toUpperCase() })
    setBusy(null)
    if (error) return setErr(pesanError(error.message))
    router.replace('/')
    router.refresh()
  }

  async function keluar() {
    await createClient().auth.signOut()
    router.replace('/login')
    router.refresh()
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md px-6 pb-10 pt-[calc(3rem+env(safe-area-inset-top))]">
      <h1 className="font-display text-[38px] font-semibold leading-tight tracking-tight">Halo, {firstName(name)}.</h1>
      <p className="mt-2 text-[16px] text-muted">
        Satu langkah lagi. Buat ruang untuk kalian berdua, atau gabung ke ruang yang sudah dibuat pasanganmu.
      </p>

      {err && <p className="mt-5 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-[#F5A397]" role="alert">{err}</p>}

      <form onSubmit={buat} className="card mt-6 space-y-4 p-5">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-cocoa text-terra">
            <Sparkles size={18} />
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold">Buat ruang baru</h2>
            <p className="text-sm text-muted">Kamu akan dapat kode undangan untuk pasangan.</p>
          </div>
        </div>
        <Field label="Nama ruang" hint="(opsional)">
          <input className="input" value={spaceName} onChange={(e) => setSpaceName(e.target.value)} placeholder="Kita berdua" maxLength={40} />
        </Field>
        <button type="submit" disabled={busy !== null} className="btn-primary w-full">
          {busy === 'buat' && <Loader2 size={18} className="animate-spin" />}
          Buat ruang
        </button>
      </form>

      <form onSubmit={gabung} className="card mt-4 space-y-4 p-5">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-cocoa text-terra">
            <KeyRound size={18} />
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold">Punya kode undangan?</h2>
            <p className="text-sm text-muted">Masukkan 6 karakter dari pasanganmu.</p>
          </div>
        </div>
        <input
          className="input text-center font-display text-2xl uppercase tracking-[0.35em]"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6))}
          placeholder="ABC123"
          aria-label="Kode undangan"
          autoCapitalize="characters"
          autoComplete="off"
        />
        <button type="submit" disabled={busy !== null} className="btn-ghost w-full">
          {busy === 'gabung' && <Loader2 size={18} className="animate-spin" />}
          Gabung ke ruang
        </button>
      </form>

      <button onClick={keluar} className="mx-auto mt-8 block text-sm text-muted underline-offset-4 hover:text-cream hover:underline">
        Keluar dari akun ini
      </button>
    </main>
  )
}
