import Link from 'next/link'
import { Camera, Lock, MapPin } from 'lucide-react'
import { Badge, CategoryBadge } from '@/components/ui'
import { formatTanggal } from '@/lib/utils'
import type { MemoryWithPhotos } from '@/lib/types'

export function MemoryCard({ m, url, by }: { m: MemoryWithPhotos; url?: string; by?: string }) {
  const place = [m.location_name, m.city].filter(Boolean).join(', ')
  return (
    <Link href={`/memory/${m.id}`} className="card flex gap-3 p-2.5 transition active:scale-[.99]">
      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-cocoa">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center text-terra">
            <Camera size={24} />
          </div>
        )}
        {m.memory_photos.length > 1 && (
          <span className="absolute bottom-1 right-1 rounded-md bg-black/60 px-1.5 text-[11px] font-medium">
            {m.memory_photos.length}
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1 py-1">
        <h3 className="line-clamp-2 font-display text-[18px] font-semibold leading-snug">{m.title}</h3>
        {place && (
          <p className="mt-1 flex items-center gap-1 text-[13px] text-muted">
            <MapPin size={13} className="shrink-0" />
            <span className="truncate">{place}</span>
          </p>
        )}
        {m.memory_date && <p className="mt-0.5 text-[13px] text-muted">{formatTanggal(m.memory_date)}</p>}
        <div className="mt-2 flex flex-wrap gap-1.5">
          <CategoryBadge category={m.category} />
          {m.lists?.name && <Badge>{m.lists.name}</Badge>}
          {m.visibility === 'pribadi' && (
            <Badge>
              <Lock size={10} /> Pribadi
            </Badge>
          )}
        </div>
        {by && (
          <p className="mt-2 flex items-center gap-1.5 text-[12px] text-muted">
            <span className="grid h-4 w-4 place-items-center rounded-full bg-cocoa text-[9px] font-semibold text-terra">
              {by.charAt(0).toUpperCase()}
            </span>
            Ditambahkan oleh {by}
          </p>
        )}
      </div>
    </Link>
  )
}
