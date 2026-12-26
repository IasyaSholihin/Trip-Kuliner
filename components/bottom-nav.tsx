'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Images, ListChecks, MapPin, User } from 'lucide-react'
import { cn } from '@/lib/utils'

const items = [
  { href: '/', label: 'Beranda', Icon: Home },
  { href: '/list', label: 'List', Icon: ListChecks },
  { href: '/spots', label: 'Spots', Icon: MapPin },
  { href: '/kenangan', label: 'Kenangan', Icon: Images },
  { href: '/profil', label: 'Profil', Icon: User },
]

export function BottomNav() {
  const path = usePathname()
  const isActive = (href: string) =>
    href === '/'
      ? path === '/'
      : path.startsWith(href) || (href === '/kenangan' && path.startsWith('/memory'))

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {items.map(({ href, label, Icon }) => {
          const active = isActive(href)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition',
                  active ? 'text-primary' : 'text-muted hover:text-cream'
                )}
              >
                <Icon size={22} strokeWidth={active ? 2.4 : 1.8} />
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
