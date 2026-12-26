'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, MapPin } from 'lucide-react'
import { Modal } from '@/components/modal'
import { Field, Group, Segmented } from '@/components/ui'
import { useSpace } from '@/components/space-provider'
import { createClient } from '@/lib/supabase/client'
import { geocodePlace, type LatLng } from '@/lib/geo'
import { LocationPickerModal } from '@/components/location-picker'
import { cn, pesanError, todayISO } from '@/lib/utils'
import { CATEGORIES, type Category, type Memory, type Visibility } from '@/lib/types'

export function MemoryFormModal({
  open,
  onClose,
  memory,
  listId,
  defaultVisited = true,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  memory?: Memory | null
  listId?: string | null
  defaultVisited?: boolean
  onSaved?: (id: string) => void
}) {
  const { space, userId } = useSpace()
  const [title, setTitle] = useState('')
  const [place, setPlace] = useState('')
  const [city, setCity] = useState('')
  const [visited, setVisited] = useState(true)
  const [date, setDate] = useState(todayISO())
  const [category, setCategory] = useState<Category>('Lainnya')
  const [visibility, setVisibility] = useState<Visibility>('bersama')
  const [list, setList] = useState('')
  const [story, setStory] = useState('')
  const [about, setAbout] = useState('')
  const [lists, setLists] = useState<{ id: string; name: string }[]>([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [manual, setManual] = useState<LatLng | null>(null)
  const [pickOpen, setPickOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    setTitle(memory?.title ?? '')
    setPlace(memory?.location_name ?? '')
    setCity(memory?.city ?? '')
    setVisited(memory ? memory.visited : defaultVisited)
    setDate(memory?.memory_date ?? todayISO())
    setCategory(memory?.category ?? 'Lainnya')
    setVisibility(memory?.visibility ?? 'bersama')
    setList(memory ? memory.list_id ?? '' : listId ?? '')
    setStory(memory?.story ?? '')
    setAbout(memory?.about ?? '')
    setErr(null)
    setManual(null)
    createClient()
      .from('lists')
      .select('id,name')
      .eq('space_id', space.id)
      .order('name')
      .then(({ data }) => setLists((data ?? []) as { id: string; name: string }[]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, memory?.id])

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return setErr('Judul wajib diisi.')
    setBusy(true)
    setErr(null)
    const sb = createClient()
    const placeT = place.trim()
    const cityT = city.trim()
    const needGeo =
      !manual &&
      (!memory || (memory.location_name ?? '') !== placeT || (memory.city ?? '') !== cityT || memory.lat == null)
    let geo: { lat: number; lng: number } | null = null
    if (needGeo && (placeT || cityT)) {
      setStatus('Mencari lokasi di peta...')
      geo = await geocodePlace(placeT, cityT)
      setStatus(null)
    }
    const payload = {
      ...(manual ? { lat: manual.lat, lng: manual.lng } : needGeo ? { lat: geo?.lat ?? null, lng: geo?.lng ?? null } : {}),
      title: title.trim(),
      location_name: place.trim() || null,
      city: city.trim() || null,
      visited,
      memory_date: visited ? date || todayISO() : null,
      category,
      visibility,
      list_id: list || null,
      story: story.trim() || null,
      about: about.trim() || null,
    }
    if (memory) {
      const { error } = await sb.from('memories').update(payload).eq('id', memory.id)
      setBusy(false)
      if (error) return setErr(pesanError(error.message))
      onSaved?.(memory.id)
    } else {
      const { data, error } = await sb
        .from('memories')
        .insert({ ...payload, space_id: space.id, created_by: userId })
        .select('id')
        .single()
      setBusy(false)
      if (error || !data) return setErr(pesanError(error?.message ?? 'Gagal menyimpan.'))
      onSaved?.(data.id as string)
    }
    onClose()
  }

  return (
    <>
    <Modal open={open} onClose={onClose} title={memory ? 'Ubah kenangan' : visited ? 'Kenangan baru' : 'Tempat baru'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Judul">
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Makan malam pertama di sini" maxLength={120} />
        </Field>
        <Field label="Nama tempat" hint="(opsional)">
          <input className="input" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Warung Bu Rina" maxLength={120} />
        </Field>
        <Field label="Kota / daerah" hint="(dipakai untuk peta di Beranda)">
          <input className="input" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Samarinda" maxLength={80} />
        </Field>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-bg px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-medium">Titik di peta</p>
            <p className="text-xs text-muted">
              {manual
                ? 'Titik diatur manual'
                : memory?.lat != null
                  ? 'Titik sudah tersimpan'
                  : 'Otomatis dari nama tempat dan kota'}
            </p>
          </div>
          <button type="button" onClick={() => setPickOpen(true)} className="btn-ghost shrink-0 px-3.5 py-2.5 text-sm">
            <MapPin size={15} /> Atur
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-bg px-4 py-3">
          <div>
            <p className="text-sm font-medium">Sudah didatangi bareng</p>
            <p className="text-xs text-muted">Matikan jika masih rencana.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={visited}
            aria-label="Sudah didatangi bareng"
            onClick={() => setVisited(!visited)}
            className={cn('relative h-7 w-12 shrink-0 rounded-full transition', visited ? 'bg-primary' : 'bg-raised')}
          >
            <span className={cn('absolute top-1 h-5 w-5 rounded-full bg-white transition-all', visited ? 'left-6' : 'left-1')} />
          </button>
        </div>

        {visited && (
          <Field label="Tanggal">
            <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
        )}

        <Group label="Kategori">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={cn('chip', category === c && 'chip-on')}>
                {c}
              </button>
            ))}
          </div>
        </Group>

        <Field label="Masukkan ke list" hint="(opsional)">
          <select className="input" value={list} onChange={(e) => setList(e.target.value)}>
            <option value="">Tanpa list</option>
            {lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </Field>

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

        <Field label="Ceritanya" hint="(opsional)">
          <textarea className="input min-h-24 resize-none" value={story} onChange={(e) => setStory(e.target.value)} placeholder="Apa yang bikin hari itu berkesan?" />
        </Field>
        <Field label="Tentang tempat ini" hint="(opsional)">
          <textarea className="input min-h-20 resize-none" value={about} onChange={(e) => setAbout(e.target.value)} placeholder="Menu andalan, jam buka, tips parkir..." />
        </Field>

        {status && <p className="text-sm text-muted" role="status">{status}</p>}
        {err && <p className="text-sm text-[#F5A397]" role="alert">{err}</p>}

        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy && <Loader2 size={18} className="animate-spin" />}
          {memory ? 'Simpan perubahan' : 'Simpan'}
        </button>
      </form>
    </Modal>
    <LocationPickerModal
      open={pickOpen}
      onClose={() => setPickOpen(false)}
      initial={manual ?? (memory?.lat != null && memory?.lng != null ? { lat: memory.lat, lng: memory.lng } : null)}
      query={{ place, city }}
      onPick={setManual}
    />
    </>
  )
}
