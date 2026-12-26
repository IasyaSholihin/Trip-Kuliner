'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { Check, ChevronLeft, MapPin, Pencil, Plus } from 'lucide-react'
import { useSpace } from '@/components/space-provider'
import { useLive } from '@/lib/hooks'
import { formatTanggal } from '@/lib/utils'
import type { ListRow, Memory } from '@/lib/types'
import { CategoryBadge, Empty, ErrorBox, Spinner } from '@/components/ui'
import { ListFormModal } from '@/components/list-form-modal'
import { MemoryFormModal } from '@/components/memory-form-modal'

export default function ListDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { space } = useSpace()
  const [editOpen, setEditOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)

  const { data, loading, error, reload } = useLive(
    async (sb) => {
      const { data: list, error: e1 } = await sb.from('lists').select('*').eq('id', id).maybeSingle()
      if (e1) throw e1
      if (!list) return { list: null, items: [] as Memory[] }
      const { data: items, error: e2 } = await sb
        .from('memories')
        .select('*')
        .eq('list_id', id)
        .order('created_at', { ascending: false })
      if (e2) throw e2
      return { list: list as ListRow, items: (items ?? []) as Memory[] }
    },
    ['lists', 'memories'],
    space.id,
    id
  )

  const list = data?.list
  const items = data?.items ?? []
  const done = items.filter((m) => m.visited).length
  const pct = items.length ? Math.round((done / items.length) * 100) : 0

  return (
    <div className="px-5 pt-[calc(1.25rem+env(safe-area-inset-top))]">
      <div className="mb-4 flex items-center justify-between">
        <button onClick={() => router.back()} className="flex items-center gap-1 text-sm text-muted hover:text-cream">
          <ChevronLeft size={18} /> Kembali
        </button>
        {list && (
          <button onClick={() => setEditOpen(true)} className="flex items-center gap-1.5 text-sm text-muted hover:text-cream">
            <Pencil size={15} /> Ubah
          </button>
        )}
      </div>

      {error && <ErrorBox message={error} />}
      {loading && <Spinner />}

      {data && !list && (
        <Empty
          icon={<MapPin size={26} />}
          title="List tidak ditemukan"
          text="List ini mungkin sudah dihapus atau bersifat pribadi."
          action={<Link href="/list" className="btn-ghost">Ke daftar list</Link>}
        />
      )}

      {list && (
        <>
          <CategoryBadge category={list.category} />
          <h1 className="mt-2 font-display text-[34px] font-semibold leading-[1.1] tracking-tight">{list.name}</h1>
          {list.description && <p className="mt-2 text-[15px] text-muted">{list.description}</p>}

          <div className="mt-5">
            <div className="h-1.5 overflow-hidden rounded-full bg-raised">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-1.5 text-[13px] text-muted">
              {items.length === 0 ? 'Belum ada tempat di list ini' : `${done} dari ${items.length} sudah didatangi bareng`}
            </p>
          </div>

          <button onClick={() => setAddOpen(true)} className="btn-primary mt-5 w-full">
            <Plus size={18} /> Tambah tempat
          </button>

          <div className="mt-5 space-y-2.5">
            {items.length === 0 && (
              <p className="card px-4 py-8 text-center text-sm text-muted">
                Tambahkan tempat pertama untuk list ini.
              </p>
            )}
            {items.map((m) => (
              <Link key={m.id} href={`/memory/${m.id}`} className="card flex items-center gap-3.5 px-4 py-3.5">
                <span
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border ${
                    m.visited ? 'border-primary bg-primary text-white' : 'border-line text-transparent'
                  }`}
                  aria-label={m.visited ? 'Sudah didatangi' : 'Belum didatangi'}
                >
                  <Check size={14} strokeWidth={3} />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium">{m.title}</p>
                  <p className="truncate text-[13px] text-muted">
                    {m.visited && m.memory_date
                      ? formatTanggal(m.memory_date)
                      : [m.location_name, m.city].filter(Boolean).join(', ') || 'Belum didatangi'}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          <ListFormModal
            open={editOpen}
            onClose={() => setEditOpen(false)}
            list={list}
            onSaved={() => {
              reload()
              router.refresh()
            }}
          />
          <MemoryFormModal
            open={addOpen}
            onClose={() => setAddOpen(false)}
            listId={list.id}
            defaultVisited={false}
            onSaved={reload}
          />
        </>
      )}
    </div>
  )
}
