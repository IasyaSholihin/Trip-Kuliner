'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Camera, Maximize2, MapPin, X } from 'lucide-react'
import { PhotoMap } from '@/components/photo-map-lazy'
import type { MapGroup, MapPoint } from '@/components/photo-map'
import { formatTanggal } from '@/lib/utils'

/** Peta mini di Beranda: memperlihatkan lokasi terakhir yang dikunjungi. */
export function MapTile({
  points,
  label,
  onOpen,
}: {
  points: MapPoint[]
  label: string
  onOpen: () => void
}) {
  if (points.length === 0) {
    return (
      <div className="card flex h-full min-h-[220px] flex-col items-center justify-center gap-2 p-4 text-center">
        <MapPin className="text-terra" size={22} />
        <p className="text-[12px] leading-snug text-muted">
          Isi kolom kota saat menambah kenangan, petanya akan muncul di sini.
        </p>
      </div>
    )
  }
  return (
    <div className="card relative h-full min-h-[220px] overflow-hidden">
      <div className="absolute inset-0 isolate">
        <PhotoMap points={points} focus={{ lat: points[0].lat, lng: points[0].lng }} />
      </div>
      <button
        onClick={onOpen}
        aria-label="Perbesar peta kenangan"
        className="absolute inset-0 z-10 flex items-end bg-gradient-to-t from-black/75 via-transparent to-transparent p-2.5 text-left"
      >
        <span className="flex w-full items-end justify-between gap-1">
          <span className="min-w-0">
            <span className="block text-[10px] text-cream/70">Terakhir di</span>
            <span className="block truncate text-[13px] font-semibold">{label}</span>
          </span>
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-black/50">
            <Maximize2 size={13} />
          </span>
        </span>
      </button>
    </div>
  )
}

/** Peta layar penuh: semua tempat yang pernah dikunjungi, pin berupa foto. */
export function MapFullscreen({ points, onClose }: { points: MapPoint[]; onClose: () => void }) {
  const [sel, setSel] = useState<MapGroup | null>(null)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[70] bg-bg" role="dialog" aria-modal="true" aria-label="Peta kenangan">
      <div className="absolute inset-0 isolate">
        <PhotoMap points={points} interactive onSelect={setSel} />
      </div>

      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent px-4 pb-8 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <div>
          <h2 className="font-display text-xl font-semibold">Peta kenangan</h2>
          <p className="text-[12px] text-cream/70">{points.length} tempat pernah kalian datangi</p>
        </div>
        <button onClick={onClose} aria-label="Tutup peta" className="grid h-10 w-10 place-items-center rounded-full bg-black/60 text-cream">
          <X size={18} />
        </button>
      </div>

      {sel && (
        <div className="absolute inset-x-0 bottom-0 z-10 mx-auto max-w-lg rounded-t-3xl border border-line bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div className="mb-3 flex items-center justify-between">
            <p className="truncate font-display text-lg font-semibold">{sel.items[0].place || sel.items[0].title}</p>
            <button onClick={() => setSel(null)} aria-label="Tutup" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-raised text-muted">
              <X size={15} />
            </button>
          </div>
          <div className="max-h-52 space-y-2 overflow-y-auto">
            {sel.items.map((it) => (
              <Link key={it.id} href={`/memory/${it.id}`} className="flex items-center gap-3 rounded-xl bg-bg p-2">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-cocoa">
                  {it.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={it.photoUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-terra">
                      <Camera size={18} />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium">{it.title}</p>
                  <p className="truncate text-[12px] text-muted">{it.date ? formatTanggal(it.date) : it.place}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
