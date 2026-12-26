'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Heart, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Field, Segmented } from '@/components/ui'
import { Credit } from '@/components/credit'
import { pesanError } from '@/lib/utils'

type Mode = 'masuk' | 'daftar' | 'lupa'

export default function LoginPage() {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>('masuk')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  function ganti(m: Mode) {
    setMode(m)
    setErr(null)
    setInfo(null)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setErr(null)
    setInfo(null)
    const sb = createClient()

    if (mode === 'lupa') {
      if (!email.trim()) return setErr('Isi email akunmu dulu ya.')
      setBusy(true)
      const { error } = await sb.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/reset`,
      })
      setBusy(false)
      if (error) return setErr(pesanError(error.message))
      setInfo('Kalau email itu terdaftar, tautan untuk membuat kata sandi baru sudah dikirim. Buka tautannya di browser yang sama dengan yang kamu pakai sekarang.')
      return
    }

    if (mode === 'daftar' && name.trim().length < 2) return setErr('Isi nama lengkap kamu dulu ya.')
    setBusy(true)

    if (mode === 'masuk') {
      const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password })
      setBusy(false)
      if (error) return setErr(pesanError(error.message))
      router.replace('/')
      router.refresh()
      return
    }

    const { data, error } = await sb.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: name.trim() },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    setBusy(false)
    if (error) return setErr(pesanError(error.message))
    if (!data.session) {
      setMode('masuk')
      setInfo('Hampir selesai! Kami mengirim tautan konfirmasi ke emailmu. Buka tautannya, lalu masuk.')
      return
    }
    router.replace('/')
    router.refresh()
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10 pt-[calc(2.5rem+env(safe-area-inset-top))]">
      <div className="mb-9">
        <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-cocoa">
          <Heart size={26} className="fill-primary text-primary" />
        </div>
        <h1 className="font-display text-[44px] font-semibold leading-none tracking-tight">Kenangan</h1>
        <p className="mt-3 text-[16px] text-muted">
          {mode === 'lupa'
            ? 'Lupa kata sandi? Tenang, kita buat yang baru.'
            : 'Simpan hari-hari baik berdua, di satu tempat yang sama.'}
        </p>
      </div>

      {mode !== 'lupa' && (
        <Segmented
          value={mode}
          onChange={ganti}
          options={[
            { value: 'masuk', label: 'Masuk' },
            { value: 'daftar', label: 'Daftar' },
          ]}
        />
      )}

      <form onSubmit={submit} className="mt-5 space-y-4">
        {mode === 'daftar' && (
          <Field label="Nama lengkap">
            <input className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama kamu" />
          </Field>
        )}
        <Field label="Email">
          <input type="email" className="input" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="kamu@email.com" />
        </Field>
        {mode !== 'lupa' && (
          <div>
            <Field label="Kata sandi">
              <input
                type="password"
                className="input"
                autoComplete={mode === 'masuk' ? 'current-password' : 'new-password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
              />
            </Field>
            {mode === 'masuk' && (
              <button type="button" onClick={() => ganti('lupa')} className="mt-2 text-sm text-primary underline-offset-4 hover:underline">
                Lupa kata sandi?
              </button>
            )}
          </div>
        )}

        {err && <p className="text-sm text-[#F5A397]" role="alert">{err}</p>}
        {info && <p className="rounded-xl bg-cocoa px-4 py-3 text-sm text-cream" role="status">{info}</p>}

        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy && <Loader2 size={18} className="animate-spin" />}
          {mode === 'masuk' ? 'Masuk' : mode === 'daftar' ? 'Buat akun' : 'Kirim tautan reset'}
        </button>

        {mode === 'lupa' && (
          <button type="button" onClick={() => ganti('masuk')} className="block w-full text-center text-sm text-muted hover:text-cream">
            Kembali ke halaman masuk
          </button>
        )}
      </form>

      <Credit className="mt-10" />
    </main>
  )
}
