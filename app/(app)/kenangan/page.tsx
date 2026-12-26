'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Images, Plus, Search } from 'lucide-react'
import { useSpace } from '@/components/space-provider'
import { useLive } from '@/lib/hooks'
import { coverPath, signUrls } from '@/lib/storage'
import { groupLabel } from '@/lib/utils'
import type { MemoryWithPhotos } from '@/lib/types'
import { Chip, Empty, ErrorBox, PageHeader, Spinner } from '@/components/ui'
import { MemoryCard } from '@/components/memory-card'
import { MemoryFormModal } from '@/components/memory-form-modal'

export default function KenanganPage() {
  const router = useRouter()
  const { space, creatorOf } = useSpace()
  const [q, setQ] = useState('')
  const [year, setYear] = useState('semua')
  const [order, setOrder] = useState<'baru' | 'lama'>('baru')
  const [open, setOpen] = useState(false)

  const { data, loading, error } = useLive(
    async (sb) => {
      const { data, error } = await sb
        .from('memories')
        .select('*, lists(name), memory_photos(id,storage_path,created_at)')
        .eq('space_id', space.id)
        .eq('visited', true)
      if (error) throw error
      const rows = (data ?? []) as MemoryWithPhotos[]
      const urls = await signUrls(
        sb,
        rows.map((r) => coverPath(r.memory_photos)).filter((p): p is string => !!p)
      )
      return { rows, urls }
    },
    ['memories', 'memory_photos'],
    space.id,
    'kenangan'
  )

  const years = useMemo(() => {
    const s = new Set<string>()
    for (const r of data?.rows ?? []) if (r.memory_date) s.add(r.memory_date.slice(0, 4))
    return Array.from(s).sort().reverse()
  }, [data])

  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const rows = (data?.rows ?? [])
      .filter((r) => year === 'semua' || r.memory_date?.startsWith(year))
      .filter(
        (r) =>
          !needle ||
          [r.title, r.location_name, r.city, r.story].some((f) => f?.toLowerCase().includes(needle))
      )
      .sort((a, b) =>
        order === 'baru'
          ? (b.memory_date ?? '').localeCompare(a.memory_date ?? '')
          : (a.memory_date ?? '').localeCompare(b.memory_date ?? '')
      )
    const map = new Map<string, MemoryWithPhotos[]>()
    for (const r of rows) {
      const k = r.memory_date ?? ''
      map.set(k, [...(map.get(k) ?? []), r])
    }
    return Array.from(map.entries())
  }, [data, q, year, order])

  return (
    <div>
      <PageHeader
        title="Kenangan"
        subtitle="Hari baik layak diputar ulang."
        action={
          <button onClick={() => setOpen(true)} className="btn-primary shrink-0 px-3.5 py-2.5 text-sm">
            <Plus size={16} /> Baru
          </button>
        }
      />

      <div className="space-y-3 px-5 pb-4">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            className="input pl-11"
            placeholder="Cari judul, lokasi, atau cerita"
            aria-label="Cari kenangan"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          <Chip active={year === 'semua'} onClick={() => setYear('semua')}>Semua</Chip>
          {years.map((y) => (
            <Chip key={y} active={year === y} onClick={() => setYear(y)}>{y}</Chip>
          ))}
          <span className="mx-1 w-px shrink-0 bg-line" aria-hidden />
          <Chip active={order === 'baru'} onClick={() => setOrder('baru')}>Terbaru</Chip>
          <Chip active={order === 'lama'} onClick={() => setOrder('lama')}>Terlama</Chip>
        </div>
      </div>

      {error && <ErrorBox message={error} />}
      {loading && <Spinner />}

      {data && groups.length === 0 && (
        <Empty
          icon={<Images size={26} />}
          title={q || year !== 'semua' ? 'Tidak ada yang cocok' : 'Belum ada kenangan'}
          text={q || year !== 'semua' ? 'Coba kata kunci atau filter lain.' : 'Simpan momen pertama kalian, lengkap dengan foto dan ceritanya.'}
          action={
            !q && year === 'semua' ? (
              <button onClick={() => setOpen(true)} className="btn-primary">
                <Plus size={16} /> Tambah kenangan
              </button>
            ) : undefined
          }
        />
      )}

      <div className="space-y-6 px-5">
        {groups.map(([date, items]) => (
          <section key={date || 'tanpa-tanggal'}>
            <div className="mb-2.5 flex items-baseline justify-between">
              <h2 className="font-display text-lg font-semibold">{date ? groupLabel(date) : 'Tanpa tanggal'}</h2>
              <span className="text-[13px] text-muted">{items.length} kenangan</span>
            </div>
            <div className="space-y-3">
              {items.map((m) => (
                <MemoryCard key={m.id} m={m} url={data?.urls[coverPath(m.memory_photos) ?? '']} by={creatorOf(m.created_by)} />
              ))}
            </div>
          </section>
        ))}
      </div>

      <MemoryFormModal open={open} onClose={() => setOpen(false)} onSaved={(id) => router.push(`/memory/${id}`)} />
    </div>
  )
}
