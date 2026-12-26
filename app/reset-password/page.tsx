'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { KeyRound, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Field } from '@/components/ui'
import { pesanError } from '@/lib/utils'

export default function ResetPasswordPage() {
  const router = useRouter()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setErr(null)
    if (pw.length < 6) return setErr('Kata sandi minimal 6 karakter.')
    if (pw !== pw2) return setErr('Konfirmasi kata sandi belum sama.')
    setBusy(true)
    const { error } = await createClient().auth.updateUser({ password: pw })
    setBusy(false)
    if (error) return setErr(pesanError(error.message))
    setDone(true)
    setTimeout(() => {
      router.replace('/')
      router.refresh()
    }, 1500)
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10 pt-[calc(2.5rem+env(safe-area-inset-top))]">
      <div className="mb-8">
        <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-cocoa text-terra">
          <KeyRound size={24} />
        </div>
        <h1 className="font-display text-[36px] font-semibold leading-tight tracking-tight">Kata sandi baru</h1>
        <p className="mt-2 text-[15px] text-muted">Buat kata sandi baru untuk akunmu.</p>
      </div>

      {done ? (
        <p className="rounded-xl bg-cocoa px-4 py-3 text-sm" role="status">
          Kata sandi berhasil diganti. Mengarahkan ke Beranda...
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Kata sandi baru">
            <input type="password" className="input" autoComplete="new-password" minLength={6} required value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Minimal 6 karakter" />
          </Field>
          <Field label="Ulangi kata sandi baru">
            <input type="password" className="input" autoComplete="new-password" minLength={6} required value={pw2} onChange={(e) => setPw2(e.target.value)} />
          </Field>
          {err && <p className="text-sm text-[#F5A397]" role="alert">{err}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy && <Loader2 size={18} className="animate-spin" />}
            Simpan kata sandi
          </button>
        </form>
      )}
    </main>
  )
}
