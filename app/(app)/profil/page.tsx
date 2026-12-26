'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Loader2, LogOut } from 'lucide-react'
import { useSpace } from '@/components/space-provider'
import { createClient } from '@/lib/supabase/client'
import { firstName, pesanError } from '@/lib/utils'
import { Field, PageHeader } from '@/components/ui'
import { CopyCode } from '@/components/copy-code'

export default function ProfilPage() {
  const router = useRouter()
  const { me, userId, space, members, partner } = useSpace()
  const [name, setName] = useState(me.full_name)
  const [anniv, setAnniv] = useState(space.anniversary ?? '')
  const [busy, setBusy] = useState<'nama' | 'tanggal' | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  async function saveName(e: FormEvent) {
    e.preventDefault()
    if (name.trim().length < 2) return setMsg({ ok: false, text: 'Nama minimal 2 karakter.' })
    setBusy('nama')
    const { error } = await createClient().from('profiles').update({ full_name: name.trim() }).eq('id', userId)
    setBusy(null)
    if (error) return setMsg({ ok: false, text: pesanError(error.message) })
    setMsg({ ok: true, text: 'Nama tersimpan.' })
    router.refresh()
  }

  async function saveAnniv(e: FormEvent) {
    e.preventDefault()
    setBusy('tanggal')
    const { error } = await createClient()
      .from('couple_spaces')
      .update({ anniversary: anniv || null })
      .eq('id', space.id)
    setBusy(null)
    if (error) return setMsg({ ok: false, text: pesanError(error.message) })
    setMsg({ ok: true, text: 'Tanggal jadian tersimpan.' })
    router.refresh()
  }

  async function logout() {
    await createClient().auth.signOut()
    router.replace('/login')
    router.refresh()
  }

  return (
    <div>
      <PageHeader title="Profil" subtitle="Akun dan ruang bersama kalian." />

      <div className="space-y-4 px-5">
        <div className="card flex items-center gap-4 p-4">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-cocoa font-display text-2xl font-semibold text-terra">
            {me.full_name.trim().charAt(0).toUpperCase() || '?'}
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-xl font-semibold">{me.full_name}</p>
            <p className="text-sm text-muted">
              {partner ? `Bersama ${firstName(partner.full_name)}` : 'Menunggu pasangan bergabung'}
            </p>
          </div>
        </div>

        {msg && (
          <p
            role="status"
            className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm ${msg.ok ? 'bg-cocoa text-cream' : 'border border-primary/30 bg-primary/10 text-[#F5A397]'}`}
          >
            {msg.ok && <Check size={16} className="text-primary" />}
            {msg.text}
          </p>
        )}

        <form onSubmit={saveName} className="card space-y-3 p-4">
          <Field label="Nama lengkap">
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          </Field>
          <button type="submit" disabled={busy !== null || name.trim() === me.full_name} className="btn-ghost w-full">
            {busy === 'nama' && <Loader2 size={16} className="animate-spin" />}
            Simpan nama
          </button>
        </form>

        <section className="card space-y-4 p-4">
          <div>
            <h2 className="font-display text-xl font-semibold">{space.name}</h2>
            <p className="mt-0.5 text-sm text-muted">
              {members.length < 2 ? 'Bagikan kode ini ke pasanganmu.' : 'Kode undangan ruang kalian.'}
            </p>
          </div>
          <CopyCode code={space.invite_code} />
          <ul className="space-y-2">
            {members.map((m) => (
              <li key={m.id} className="flex items-center gap-3 text-sm">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-raised text-xs font-semibold">
                  {m.full_name.charAt(0).toUpperCase()}
                </span>
                {m.full_name}
                {m.id === userId && <span className="text-muted">(kamu)</span>}
              </li>
            ))}
          </ul>
        </section>

        <form onSubmit={saveAnniv} className="card space-y-3 p-4">
          <Field label="Tanggal jadian" hint="(opsional)">
            <input type="date" className="input" value={anniv} onChange={(e) => setAnniv(e.target.value)} />
          </Field>
          <button type="submit" disabled={busy !== null || anniv === (space.anniversary ?? '')} className="btn-ghost w-full">
            {busy === 'tanggal' && <Loader2 size={16} className="animate-spin" />}
            Simpan tanggal
          </button>
        </form>

        <button onClick={logout} className="btn-ghost w-full text-[#F5A397]">
          <LogOut size={18} /> Keluar
        </button>
      </div>
    </div>
  )
}
