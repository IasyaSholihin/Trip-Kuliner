'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, Trash2 } from 'lucide-react'
import { Modal } from '@/components/modal'
import { Field, Group, Segmented } from '@/components/ui'
import { useSpace } from '@/components/space-provider'
import { createClient } from '@/lib/supabase/client'
import { pesanError } from '@/lib/utils'
import { CATEGORIES, type Category, type ListRow, type ShareWith, type Visibility } from '@/lib/types'

export function ListFormModal({
  open,
  onClose,
  list,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  list?: ListRow | null
  onSaved?: () => void
}) {
  const { space, userId } = useSpace()
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [category, setCategory] = useState<Category>('Kuliner')
  const [visibility, setVisibility] = useState<Visibility>('bersama')
  const [shareWith, setShareWith] = useState<ShareWith>('pasangan')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setName(list?.name ?? '')
    setDesc(list?.description ?? '')
    setCategory(list?.category ?? 'Kuliner')
    setVisibility(list?.visibility ?? 'bersama')
    setShareWith(list?.share_with ?? 'pasangan')
    setErr(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, list?.id])

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setErr('Nama list wajib diisi.')
    setBusy(true)
    setErr(null)
    const sb = createClient()
    const payload = {
      name: name.trim(),
      description: desc.trim() || null,
      category,
      visibility,
      share_with: shareWith,
    }
    const res = list
      ? await sb.from('lists').update(payload).eq('id', list.id)
      : await sb.from('lists').insert({ ...payload, space_id: space.id, created_by: userId })
    setBusy(false)
    if (res.error) return setErr(pesanError(res.error.message))
    onSaved?.()
    onClose()
  }

  async function remove() {
    if (!list) return
    if (!window.confirm(`Hapus list "${list.name}"? Tempat di dalamnya tetap tersimpan.`)) return
    setBusy(true)
    const { error } = await createClient().from('lists').delete().eq('id', list.id)
    setBusy(false)
    if (error) return setErr(pesanError(error.message))
    onSaved?.()
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={list ? 'Ubah list' : 'List baru'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nama list">
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Kafe yang mau dicoba" maxLength={80} />
        </Field>
        <Field label="Tentang list ini" hint="(opsional)">
          <textarea className="input min-h-20 resize-none" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Tulis sedikit tentang isi list ini" maxLength={300} />
        </Field>
        <Group label="Kategori">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
                className={`chip ${category === c ? 'chip-on' : ''}`}
              >
                {c}
              </button>
            ))}
          </div>
        </Group>
        <Group label="Siapa yang bisa lihat?">
          <Segmented<Visibility>
            value={visibility}
            onChange={setVisibility}
            options={[
              { value: 'pribadi', label: 'Pribadi' },
              { value: 'bersama', label: 'Bersama' },
            ]}
          />
        </Group>
        <Group label="Bagikan dengan">
          <Segmented<ShareWith>
            value={shareWith}
            onChange={setShareWith}
            disabled={visibility === 'pribadi'}
            options={[
              { value: 'pasangan', label: 'Pasangan' },
              { value: 'teman', label: 'Teman' },
              { value: 'semua', label: 'Semua koneksi' },
            ]}
          />
        </Group>

        {err && <p className="text-sm text-[#F5A397]" role="alert">{err}</p>}

        <div className="flex gap-3 pt-1">
          {list && list.created_by === userId && (
            <button type="button" onClick={remove} disabled={busy} className="btn-ghost px-4" aria-label="Hapus list">
              <Trash2 size={18} />
            </button>
          )}
          <button type="submit" disabled={busy} className="btn-primary flex-1">
            {busy && <Loader2 size={18} className="animate-spin" />}
            {list ? 'Simpan perubahan' : 'Buat list'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
