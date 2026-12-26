'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ListChecks, Lock, Plus, Users } from 'lucide-react'
import { useSpace } from '@/components/space-provider'
import { useLive } from '@/lib/hooks'
import type { ListRow, ListWithMemories } from '@/lib/types'
import { CATEGORIES, type Category } from '@/lib/types'
import { Badge, CategoryBadge, Chip, Empty, ErrorBox, PageHeader, Spinner } from '@/components/ui'
import { ListFormModal } from '@/components/list-form-modal'

export default function ListPage() {
  const { space, creatorOf } = useSpace()
  const [filter, setFilter] = useState<Category | 'Semua'>('Semua')
  const [editing, setEditing] = useState<ListRow | null>(null)
  const [open, setOpen] = useState(false)

  const { data, loading, error, reload } = useLive(
    async (sb) => {
      const { data, error } = await sb
        .from('lists')
        .select('*, memories(id,visited)')
        .eq('space_id', space.id)
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as ListWithMemories[]
    },
    ['lists', 'memories'],
    space.id,
    'lists'
  )

  const shown = (data ?? []).filter((l) => filter === 'Semua' || l.category === filter)

  function openNew() {
    setEditing(null)
    setOpen(true)
  }

  return (
    <div>
      <PageHeader
        title="List"
        subtitle="Tempat dan rencana yang ingin kalian wujudkan."
        action={
          <button onClick={openNew} className="btn-primary shrink-0 px-3.5 py-2.5 text-sm">
            <Plus size={16} /> List baru
          </button>
        }
      />

      <div className="px-5">
        <h2 className="mb-3 font-display text-xl font-semibold">Koleksi kamu</h2>
        <div className="no-scrollbar -mx-5 mb-4 flex gap-2 overflow-x-auto px-5">
          {(['Semua', ...CATEGORIES] as const).map((c) => (
            <Chip key={c} active={filter === c} onClick={() => setFilter(c)}>
              {c}
            </Chip>
          ))}
        </div>
      </div>

      {error && <ErrorBox message={error} />}
      {loading && <Spinner />}

      {data && shown.length === 0 && (
        <Empty
          icon={<ListChecks size={26} />}
          title={filter === 'Semua' ? 'Belum ada list' : `Belum ada list ${filter}`}
          text="Kumpulkan kafe, destinasi, atau ide kencan yang ingin kalian coba bareng."
          action={
            <button onClick={openNew} className="btn-primary">
              <Plus size={16} /> Buat list pertama
            </button>
          }
        />
      )}

      <div className="space-y-3 px-5">
        {shown.map((l) => {
          const total = l.memories.length
          const done = l.memories.filter((m) => m.visited).length
          const pct = total ? Math.round((done / total) * 100) : 0
          return (
            <article key={l.id} className="card p-4">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <CategoryBadge category={l.category} />
                {l.visibility === 'bersama' ? (
                  <Badge className="bg-primary/15 text-[#F28B7B]">
                    <Users size={11} /> Bersama
                  </Badge>
                ) : (
                  <Badge>
                    <Lock size={11} /> Pribadi
                  </Badge>
                )}
              </div>
              <h3 className="font-display text-[21px] font-semibold leading-snug">{l.name}</h3>
              {l.description && <p className="mt-1 line-clamp-2 text-sm text-muted">{l.description}</p>}
              <p className="mt-1 text-xs text-muted">Dibuat oleh {creatorOf(l.created_by)}</p>

              <div className="mt-4">
                <div
                  className="h-1.5 overflow-hidden rounded-full bg-raised"
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-1.5 text-[13px] text-muted">
                  {total === 0 ? 'Belum ada tempat di list ini' : `${done} dari ${total} sudah didatangi bareng`}
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <Link href={`/list/${l.id}`} className="btn-primary py-2.5 text-sm">
                  Buka
                </Link>
                <button
                  onClick={() => {
                    setEditing(l)
                    setOpen(true)
                  }}
                  className="btn-ghost py-2.5 text-sm"
                >
                  Ubah
                </button>
              </div>
            </article>
          )
        })}
      </div>

      <ListFormModal open={open} onClose={() => setOpen(false)} list={editing} onSaved={reload} />
    </div>
  )
}
