'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Camera, ChevronLeft, ChevronRight } from 'lucide-react'
import { Modal } from '@/components/modal'
import { cn, formatTanggal, todayISO } from '@/lib/utils'

export interface CalItem {
  id: string
  title: string
  date: string
  place: string
  url?: string
}

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
const INISIAL = ['S', 'S', 'R', 'K', 'J', 'S', 'M']
const MIRING = [-4, 3, -2, 4, -3, 2, -5]

/** Kalender dimulai hari Senin. */
function cellsOf(y: number, m: number): (number | null)[] {
  const offset = (new Date(y, m, 1).getDay() + 6) % 7
  const days = new Date(y, m + 1, 0).getDate()
  const cells: (number | null)[] = [...Array<null>(offset).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]
  while (cells.length % 7) cells.push(null)
  return cells
}

function iso(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

function groupByDate(items: CalItem[]) {
  const map = new Map<string, CalItem[]>()
  for (const it of items) map.set(it.date, [...(map.get(it.date) ?? []), it])
  return map
}

/** Kalender 1 bulan penuh (bulan berjalan, sesuai tanggal perangkat). Ketuk untuk memperbesar. */
export function CalendarTile({ items, onOpen }: { items: CalItem[]; onOpen: () => void }) {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth()
  const today = todayISO()
  const byDate = useMemo(() => groupByDate(items), [items])
  const cells = cellsOf(y, m)

  return (
    <button
      onClick={onOpen}
      aria-label={`Buka kalender ${BULAN[m]} ${y}`}
      className="card flex h-full w-full flex-col p-3 text-left transition active:scale-[.99]"
    >
      <div className="mb-2 flex items-baseline justify-between">
        <span className="font-display text-[16px] font-semibold">{BULAN[m]}</span>
        <span className="text-[11px] text-muted">{y}</span>
      </div>
      <div className="grid grid-cols-7 gap-[3px] text-center text-[9px] text-muted">
        {INISIAL.map((h, i) => (
          <span key={i} className={i === 6 ? 'text-primary/80' : ''}>
            {h}
          </span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-[3px]">
        {cells.map((d, i) => {
          if (d === null) return <span key={i} />
          const key = iso(y, m, d)
          const list = byDate.get(key)
          const photo = list?.find((x) => x.url)?.url
          const isToday = key === today
          return (
            <span
              key={i}
              className={cn(
                'relative grid aspect-square place-items-center overflow-hidden rounded-[5px] text-[10px] leading-none',
                isToday && 'ring-1 ring-primary',
                list && !photo && 'bg-primary/20',
                !photo && i % 7 === 6 && 'text-primary/80'
              )}
            >
              {photo && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                  <span className="absolute inset-0 bg-black/35" />
                </>
              )}
              <span className={cn('relative', photo && 'font-semibold text-white', isToday && !photo && 'font-bold text-primary')}>{d}</span>
            </span>
          )
        })}
      </div>
    </button>
  )
}

/** Kalender besar: pindah bulan, foto kenangan di tanggalnya, ketuk tanggal untuk melihat daftar. */
export function CalendarModal({ open, onClose, items }: { open: boolean; onClose: () => void; items: CalItem[] }) {
  const [cur, setCur] = useState(() => {
    const n = new Date()
    return { y: n.getFullYear(), m: n.getMonth() }
  })
  const [sel, setSel] = useState(todayISO())
  const byDate = useMemo(() => groupByDate(items), [items])
  const today = todayISO()
  const cells = cellsOf(cur.y, cur.m)
  const list = byDate.get(sel) ?? []
  const now = new Date()
  const isCurrentMonth = cur.y === now.getFullYear() && cur.m === now.getMonth()

  function move(delta: number) {
    setCur((c) => {
      const d = new Date(c.y, c.m + delta, 1)
      return { y: d.getFullYear(), m: d.getMonth() }
    })
  }

  function toToday() {
    const n = new Date()
    setCur({ y: n.getFullYear(), m: n.getMonth() })
    setSel(todayISO())
  }

  return (
    <Modal open={open} onClose={onClose} title="Kalender kenangan">
      <div className="mb-3 flex items-center justify-between">
        <button onClick={() => move(-1)} aria-label="Bulan sebelumnya" className="grid h-9 w-9 place-items-center rounded-full bg-raised">
          <ChevronLeft size={18} />
        </button>
        <div className="text-center">
          <p className="font-display text-xl font-semibold">
            {BULAN[cur.m]} {cur.y}
          </p>
          {!isCurrentMonth && (
            <button onClick={toToday} className="text-[12px] text-primary">
              Kembali ke hari ini
            </button>
          )}
        </div>
        <button onClick={() => move(1)} aria-label="Bulan berikutnya" className="grid h-9 w-9 place-items-center rounded-full bg-raised">
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 pb-1 text-center text-[11px]">
        {HARI.map((h, i) => (
          <span key={h} className={i === 6 ? 'text-primary' : 'text-muted'}>
            {h}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (d === null) return <span key={i} />
          const key = iso(cur.y, cur.m, d)
          const entries = byDate.get(key)
          const photo = entries?.find((x) => x.url)?.url
          const isToday = key === today
          const isSel = key === sel
          return (
            <button
              key={i}
              onClick={() => setSel(key)}
              aria-label={`${d} ${BULAN[cur.m]}${entries ? `, ${entries.length} kenangan` : ''}`}
              aria-pressed={isSel}
              className={cn('relative aspect-square rounded-lg text-left', isSel && 'bg-raised ring-1 ring-primary')}
            >
              <span
                className={cn(
                  'absolute left-1 top-0.5 z-10 rounded-full px-1 text-[10px] font-medium leading-4',
                  isToday ? 'bg-primary text-white' : i % 7 === 6 ? 'text-primary' : 'text-cream/80'
                )}
              >
                {d}
              </span>
              {photo ? (
                <span
                  className="absolute bottom-[3px] left-[3px] right-[3px] top-[13px] bg-white p-[2px] pb-[5px] shadow-md"
                  style={{ transform: `rotate(${MIRING[d % 7]}deg)` }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo} alt="" loading="lazy" className="h-full w-full object-cover" />
                </span>
              ) : (
                entries && <span className="absolute bottom-2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-primary" />
              )}
              {entries && entries.length > 1 && (
                <span className="absolute right-0.5 top-0.5 z-10 min-w-4 rounded-full bg-primary px-1 text-center text-[9px] font-semibold leading-4 text-white">
                  {entries.length}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="mt-4 border-t border-line pt-4">
        <p className="mb-2 font-display text-lg font-semibold">{sel === today ? 'Hari ini' : formatTanggal(sel)}</p>
        {list.length === 0 ? (
          <p className="text-sm text-muted">Belum ada kenangan di tanggal ini.</p>
        ) : (
          <div className="space-y-2">
            {list.map((it) => (
              <Link key={it.id} href={`/memory/${it.id}`} className="flex items-center gap-3 rounded-xl bg-bg p-2.5">
                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-cocoa">
                  {it.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={it.url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-terra">
                      <Camera size={16} />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium">{it.title}</p>
                  {it.place && <p className="truncate text-[12px] text-muted">{it.place}</p>}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}
