'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Loader2, LogOut, Search } from 'lucide-react'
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
  const [code, setCode] = useState('')
  const [found, setFound] = useState<{ id: string; name: string; members: number; owner: string } | null>(null)
  const [joinMsg, setJoinMsg] = useState<string | null>(null)
  const [joinBusy, setJoinBusy] = useState<'cari' | 'gabung' | null>(null)

  async function cari(e: FormEvent) {
    e.preventDefault()
    setFound(null)
    setJoinMsg(null)
    const c = code.trim().toUpperCase()
    if (c.length !== 6) return setJoinMsg('Kode terdiri dari 6 karakter.')
    setJoinBusy('cari')
    const { data, error } = await createClient().rpc('lookup_space', { p_code: c })
    setJoinBusy(null)
    if (error) return setJoinMsg(pesanError(error.message))
    const row = (data as { r_id: string; r_name: string; r_members: number; r_owner: string }[] | null)?.[0]
    if (!row) return setJoinMsg('Kode tidak ditemukan. Periksa lagi ya.')
    setFound({ id: row.r_id, name: row.r_name, members: row.r_members, owner: row.r_owner })
  }

  async function gabung() {
    if (!found) return
    if (found.id === space.id) return setJoinMsg('Kamu sudah berada di ruang ini.')
    const ok = window.confirm(
      `Keluar dari ruang "${space.name}" dan gabung ke "${found.name}"?\n\nJika ruang lamamu masih kosong, ruang itu akan dihapus. Data yang sudah ada di ruang lama tidak ikut pindah.`
    )
    if (!ok) return
    setJoinBusy('gabung')
    const { error } = await createClient().rpc('switch_space', { p_code: code.trim().toUpperCase() })
    setJoinBusy(null)
    if (error) return setJoinMsg(pesanError(error.message))
    router.replace('/')
    router.refresh()
  }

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

        <section id="gabung" className="card scroll-mt-6 space-y-3 p-4">
          <div>
            <h2 className="font-display text-xl font-semibold">Gabung ke ruang lain</h2>
            <p className="mt-0.5 text-sm text-muted">
              Salah buat ruang? Masukkan kode dari pasanganmu, cek ruangnya, lalu gabung.
            </p>
          </div>
          <form onSubmit={cari} className="flex gap-2">
            <input
              className="input text-center font-display text-xl uppercase tracking-[0.3em]"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6))
                setFound(null)
                setJoinMsg(null)
              }}
              placeholder="ABC123"
              aria-label="Kode ruang"
              autoCapitalize="characters"
              autoComplete="off"
            />
            <button type="submit" disabled={joinBusy !== null} className="btn-ghost shrink-0 px-4" aria-label="Cari ruang">
              {joinBusy === 'cari' ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
              Cari
            </button>
          </form>

          {joinMsg && <p className="text-sm text-[#F5A397]" role="alert">{joinMsg}</p>}

          {found && (
            <div className="rounded-xl border border-line bg-bg p-3.5">
              <p className="font-display text-lg font-semibold">{found.name}</p>
              <p className="mt-0.5 text-sm text-muted">
                Dibuat oleh {found.owner ? firstName(found.owner) : 'seseorang'}, {found.members} dari 2 anggota
              </p>
              {found.id === space.id ? (
                <p className="mt-3 text-sm text-muted">Ini ruangmu yang sekarang.</p>
              ) : found.members >= 2 ? (
                <p className="mt-3 text-sm text-[#F5A397]">Ruang ini sudah penuh.</p>
              ) : (
                <button onClick={gabung} disabled={joinBusy !== null} className="btn-primary mt-3 w-full">
                  {joinBusy === 'gabung' && <Loader2 size={16} className="animate-spin" />}
                  Gabung ke ruang ini
                </button>
              )}
            </div>
          )}
        </section>

        <button onClick={logout} className="btn-ghost w-full text-[#F5A397]">
          <LogOut size={18} /> Keluar
        </button>
      </div>
    </div>
  )
}
