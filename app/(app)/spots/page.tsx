'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { MapPin, Navigation, Search } from 'lucide-react'
import { useSpace } from '@/components/space-provider'
import { useLive } from '@/lib/hooks'
import { cn, mapsUrl } from '@/lib/utils'
import type { Memory } from '@/lib/types'
import { CategoryBadge, Chip, Empty, ErrorBox, PageHeader, Spinner } from '@/components/ui'

export default function SpotsPage() {
  const { space, creatorOf } = useSpace()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<'semua' | 'belum' | 'sudah'>('semua')

  const { data, loading, error } = useLive(
    async (sb) => {
      const { data, error } = await sb
        .from('memories')
        .select('*')
        .eq('space_id', space.id)
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as Memory[]
    },
    ['memories'],
    space.id,
    'spots'
  )

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return (data ?? [])
      .filter((m) => status === 'semua' || (status === 'sudah' ? m.visited : !m.visited))
      .filter((m) => !needle || [m.title, m.location_name, m.city].some((f) => f?.toLowerCase().includes(needle)))
  }, [data, q, status])

  return (
    <div>
      <PageHeader title="Spots" subtitle="Semua tempat yang pernah kalian simpan." />

      <div className="space-y-3 px-5 pb-4">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input pl-11" placeholder="Cari nama tempat atau kota" aria-label="Cari spot" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex gap-2">
          <Chip active={status === 'semua'} onClick={() => setStatus('semua')}>Semua</Chip>
          <Chip active={status === 'belum'} onClick={() => setStatus('belum')}>Belum didatangi</Chip>
          <Chip active={status === 'sudah'} onClick={() => setStatus('sudah')}>Sudah didatangi</Chip>
        </div>
      </div>

      {error && <ErrorBox message={error} />}
      {loading && <Spinner />}

      {data && rows.length === 0 && (
        <Empty
          icon={<MapPin size={26} />}
          title="Belum ada spot"
          text="Tempat yang kamu tambahkan lewat List atau Kenangan akan muncul di sini."
        />
      )}

      <div className="space-y-2.5 px-5">
        {rows.map((m) => {
          const place = [m.location_name, m.city].filter(Boolean).join(', ')
          return (
            <div key={m.id} className="card flex items-center gap-3 p-3.5">
              <Link href={`/memory/${m.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <div className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full', m.visited ? 'bg-primary/15 text-primary' : 'bg-cocoa text-terra')}>
                  <MapPin size={20} />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium">{m.title}</p>
                  <p className="truncate text-[13px] text-muted">{place || 'Lokasi belum diisi'}</p>
                  <p className="truncate text-[12px] text-muted">Ditambahkan oleh {creatorOf(m.created_by)}</p>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <CategoryBadge category={m.category} />
                    <span className="text-[12px] text-muted">{m.visited ? 'Sudah didatangi' : 'Belum didatangi'}</span>
                  </div>
                </div>
              </Link>
              <a
                href={mapsUrl(m.location_name || m.title, m.city)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Lihat rute ke ${m.title}`}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-raised text-cream hover:text-primary"
              >
                <Navigation size={18} />
              </a>
            </div>
          )
        })}
      </div>
    </div>
  )
}
