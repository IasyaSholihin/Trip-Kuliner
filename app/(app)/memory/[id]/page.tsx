'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { ChevronLeft, Loader2, Lock, MapPin, Navigation, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useSpace } from '@/components/space-provider'
import { useLive } from '@/lib/hooks'
import { createClient } from '@/lib/supabase/client'
import { signUrls } from '@/lib/storage'
import { compressImage, errMessage, formatTanggal, mapsUrl, pesanError } from '@/lib/utils'
import type { Memory, Photo } from '@/lib/types'
import { Badge, CategoryBadge, Empty, ErrorBox, Spinner } from '@/components/ui'
import { MemoryFormModal } from '@/components/memory-form-modal'
import { LocationPickerModal } from '@/components/location-picker'

const MAX_PHOTOS = 50

type MemoryDetail = Memory & { lists: { id: string; name: string } | null }

function EditableText({
  title,
  value,
  placeholder,
  cta,
  onSave,
}: {
  title: string
  value: string | null
  placeholder: string
  cta: string
  onSave: (v: string | null) => Promise<string | null>
}) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  async function save() {
    setBusy(true)
    const e = await onSave(text.trim() || null)
    setBusy(false)
    if (e) return setErr(e)
    setEditing(false)
  }

  return (
    <section className="mt-7">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold">{title}</h2>
        {!editing && value && (
          <button
            onClick={() => {
              setText(value)
              setErr(null)
              setEditing(true)
            }}
            className="flex items-center gap-1.5 text-sm text-muted hover:text-cream"
          >
            <Pencil size={14} /> Ubah
          </button>
        )}
      </div>

      {editing ? (
        <div className="space-y-3">
          <textarea className="input min-h-32 resize-none" value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} autoFocus />
          {err && <p className="text-sm text-[#F5A397]" role="alert">{err}</p>}
          <div className="grid grid-cols-2 gap-2.5">
            <button onClick={() => setEditing(false)} className="btn-ghost py-2.5 text-sm" disabled={busy}>Batal</button>
            <button onClick={save} className="btn-primary py-2.5 text-sm" disabled={busy}>
              {busy && <Loader2 size={16} className="animate-spin" />} Simpan
            </button>
          </div>
        </div>
      ) : value ? (
        <p className="whitespace-pre-wrap font-display text-[17px] leading-relaxed text-cream/90">{value}</p>
      ) : (
        <button
          onClick={() => {
            setText('')
            setErr(null)
            setEditing(true)
          }}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line py-5 text-sm text-muted transition hover:border-muted/50 hover:text-cream"
        >
          <Plus size={16} /> {cta}
        </button>
      )}
    </section>
  )
}

export default function MemoryDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { space, userId, nameOf } = useSpace()
  const fileRef = useRef<HTMLInputElement>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [lightbox, setLightbox] = useState<Photo | null>(null)
  const [progress, setProgress] = useState<string | null>(null)
  const [uploadErr, setUploadErr] = useState<string | null>(null)
  const [pickOpen, setPickOpen] = useState(false)
  const [pointMsg, setPointMsg] = useState<string | null>(null)

  const { data, loading, error, reload } = useLive(
    async (sb) => {
      const { data: m, error: e1 } = await sb.from('memories').select('*, lists(id,name)').eq('id', id).maybeSingle()
      if (e1) throw e1
      if (!m) return { memory: null as MemoryDetail | null, photos: [] as Photo[], urls: {} as Record<string, string> }
      const { data: ph, error: e2 } = await sb.from('memory_photos').select('*').eq('memory_id', id).order('created_at')
      if (e2) throw e2
      const photos = (ph ?? []) as Photo[]
      const urls = await signUrls(sb, photos.map((p) => p.storage_path))
      return { memory: m as MemoryDetail, photos, urls }
    },
    ['memories', 'memory_photos'],
    space.id,
    id
  )

  const memory = data?.memory ?? null
  const photos = data?.photos ?? []
  const urls = data?.urls ?? {}
  const isOwner = memory?.created_by === userId
  const canEdit = !!memory && (isOwner || memory.visibility === 'bersama')

  async function saveField(field: 'story' | 'about', value: string | null) {
    const { error } = await createClient().from('memories').update({ [field]: value }).eq('id', id)
    if (error) return pesanError(error.message)
    reload()
    return null
  }

  async function upload(files: FileList | null) {
    if (!files || files.length === 0 || !memory) return
    setUploadErr(null)
    const room = MAX_PHOTOS - photos.length
    const list = Array.from(files).slice(0, Math.max(0, room))
    if (list.length < files.length) setUploadErr(`Hanya ${list.length} foto yang diunggah karena batas ${MAX_PHOTOS} foto per kenangan.`)
    const sb = createClient()
    let failed = 0
    for (let i = 0; i < list.length; i++) {
      setProgress(`Mengunggah ${i + 1} dari ${list.length}...`)
      const path = `${space.id}/${memory.id}/${crypto.randomUUID()}.jpg`
      try {
        const blob = await compressImage(list[i], 1200, 0.8)
        const up = await sb.storage.from('memories').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '3600' })
        if (up.error) throw up.error
        const ins = await sb
          .from('memory_photos')
          .insert({ memory_id: memory.id, space_id: space.id, storage_path: path, created_by: userId })
        if (ins.error) {
          await sb.storage.from('memories').remove([path])
          throw ins.error
        }
      } catch (e) {
        failed++
        setUploadErr(pesanError(errMessage(e)))
      }
    }
    setProgress(null)
    if (fileRef.current) fileRef.current.value = ''
    if (failed === 0 && list.length === files.length) setUploadErr(null)
    reload()
  }

  async function savePoint(p: { lat: number; lng: number }) {
    setPointMsg(null)
    const { error } = await createClient().from('memories').update({ lat: p.lat, lng: p.lng }).eq('id', id)
    if (error) return setPointMsg(pesanError(error.message))
    reload()
  }

  async function removePhoto(p: Photo) {
    if (!window.confirm('Hapus foto ini dari album?')) return
    const sb = createClient()
    const { error } = await sb.from('memory_photos').delete().eq('id', p.id)
    if (error) return setUploadErr(pesanError(error.message))
    await sb.storage.from('memories').remove([p.storage_path])
    setLightbox(null)
    reload()
  }

  async function removeMemory() {
    if (!memory || !window.confirm(`Hapus "${memory.title}" beserta semua fotonya?`)) return
    const sb = createClient()
    if (photos.length) await sb.storage.from('memories').remove(photos.map((p) => p.storage_path))
    const { error } = await sb.from('memories').delete().eq('id', memory.id)
    if (error) return setUploadErr(pesanError(error.message))
    router.replace('/kenangan')
  }

  return (
    <div className="px-5 pt-[calc(1.25rem+env(safe-area-inset-top))]">
      <div className="mb-4 flex items-center justify-between">
        <button onClick={() => router.back()} className="flex items-center gap-1 text-sm text-muted hover:text-cream">
          <ChevronLeft size={18} /> Kembali
        </button>
        {memory && (
          <div className="flex items-center gap-4">
            {canEdit && (
              <button onClick={() => setEditOpen(true)} className="flex items-center gap-1.5 text-sm text-muted hover:text-cream">
                <Pencil size={15} /> Ubah
              </button>
            )}
            {isOwner && (
              <button onClick={removeMemory} aria-label="Hapus kenangan" className="text-muted hover:text-primary">
                <Trash2 size={17} />
              </button>
            )}
          </div>
        )}
      </div>

      {error && <ErrorBox message={error} />}
      {loading && <Spinner />}

      {data && !memory && (
        <Empty
          icon={<MapPin size={26} />}
          title="Kenangan tidak ditemukan"
          text="Mungkin sudah dihapus, atau disimpan sebagai pribadi oleh pasanganmu."
          action={<Link href="/kenangan" className="btn-ghost">Ke Kenangan</Link>}
        />
      )}

      {memory && (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            <CategoryBadge category={memory.category} />
            {memory.lists && (
              <Link href={`/list/${memory.lists.id}`}>
                <Badge>{memory.lists.name}</Badge>
              </Link>
            )}
            {memory.visibility === 'pribadi' && (
              <Badge>
                <Lock size={10} /> Pribadi
              </Badge>
            )}
          </div>
          <h1 className="mt-3 font-display text-[34px] font-semibold leading-[1.1] tracking-tight">{memory.title}</h1>
          {memory.location_name && <p className="mt-1.5 text-[16px] text-cream/80">{memory.location_name}</p>}
          <p className="mt-1.5 text-sm text-muted">
            {memory.visited && memory.memory_date ? formatTanggal(memory.memory_date) : 'Belum didatangi'}
            {' – '}disimpan oleh {nameOf(memory.created_by)}
          </p>

          <EditableText
            title="Ceritanya"
            value={memory.story}
            placeholder="Apa yang bikin hari itu berkesan?"
            cta="Tulis ceritanya"
            onSave={(v) => saveField('story', v)}
          />

          <EditableText
            title="Tentang tempat ini"
            value={memory.about}
            placeholder="Menu andalan, jam buka, tips parkir..."
            cta="Tambah catatan tentang tempat"
            onSave={(v) => saveField('about', v)}
          />

          <section className="mt-8">
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold">Album kenangan</h2>
                <p className="text-[13px] text-muted">{photos.length} dari {MAX_PHOTOS} foto tersimpan</p>
              </div>
              <button
                onClick={() => fileRef.current?.click()}
                disabled={!!progress || photos.length >= MAX_PHOTOS}
                className="btn-primary shrink-0 px-3.5 py-2.5 text-sm"
              >
                {progress ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Tambah momen
              </button>
              <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
            </div>

            {progress && <p className="mb-3 text-sm text-muted" role="status">{progress}</p>}
            {uploadErr && <p className="mb-3 text-sm text-[#F5A397]" role="alert">{uploadErr}</p>}

            {photos.length === 0 ? (
              <button
                onClick={() => fileRef.current?.click()}
                className="flex w-full flex-col items-center gap-2 rounded-2xl border border-dashed border-line py-10 text-sm text-muted transition hover:border-muted/50 hover:text-cream"
              >
                <Plus size={22} />
                Belum ada foto. Tambahkan momen pertamamu.
              </button>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {photos.map((p) => (
                  <button key={p.id} onClick={() => setLightbox(p)} className="aspect-square overflow-hidden rounded-xl bg-cocoa" aria-label="Buka foto">
                    {urls[p.storage_path] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={urls[p.storage_path]} alt="" loading="lazy" className="h-full w-full object-cover" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="mt-8">
            <h2 className="mb-3 font-display text-xl font-semibold">Lokasi</h2>
            <div className="card flex items-center gap-3 p-4">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-cocoa text-terra">
                <MapPin size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{memory.location_name || memory.title}</p>
                <p className="truncate text-[13px] text-muted">{memory.city || 'Kota belum diisi'}</p>
              </div>
              <a
                href={mapsUrl(memory.location_name || memory.title, memory.city)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost shrink-0 px-3.5 py-2.5 text-sm"
              >
                <Navigation size={15} /> Lihat rute
              </a>
            </div>
            {canEdit && (
              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="text-[12px] leading-snug text-muted">
                  {memory.lat != null ? 'Titik di peta Beranda sudah tersimpan.' : 'Titik di peta belum ada.'} Kalau pinnya kurang pas, atur sendiri.
                </p>
                <button onClick={() => setPickOpen(true)} className="btn-ghost shrink-0 px-3.5 py-2.5 text-sm">
                  <MapPin size={15} /> Atur titik
                </button>
              </div>
            )}
            {pointMsg && <p className="mt-2 text-sm text-[#F5A397]" role="alert">{pointMsg}</p>}
          </section>

          <LocationPickerModal
            open={pickOpen}
            onClose={() => setPickOpen(false)}
            initial={memory.lat != null && memory.lng != null ? { lat: memory.lat, lng: memory.lng } : null}
            query={{ place: memory.location_name, city: memory.city }}
            onPick={savePoint}
          />

          <MemoryFormModal open={editOpen} onClose={() => setEditOpen(false)} memory={memory} onSaved={reload} />
        </>
      )}

      {lightbox && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-black/95" role="dialog" aria-modal="true" aria-label="Foto">
          <div className="flex items-center justify-between px-4 pb-2 pt-[calc(1rem+env(safe-area-inset-top))] text-sm text-muted">
            <span>Diunggah oleh {nameOf(lightbox.created_by)}</span>
            <div className="flex items-center gap-3">
              {lightbox.created_by === userId && (
                <button onClick={() => removePhoto(lightbox)} aria-label="Hapus foto" className="grid h-10 w-10 place-items-center rounded-full bg-raised text-[#F5A397]">
                  <Trash2 size={18} />
                </button>
              )}
              <button onClick={() => setLightbox(null)} aria-label="Tutup" className="grid h-10 w-10 place-items-center rounded-full bg-raised text-cream">
                <X size={18} />
              </button>
            </div>
          </div>
          <button className="flex min-h-0 flex-1 items-center justify-center p-3" onClick={() => setLightbox(null)} aria-label="Tutup foto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={urls[lightbox.storage_path]} alt="" className="max-h-full max-w-full rounded-lg object-contain" />
          </button>
        </div>
      )}
    </div>
  )
}
