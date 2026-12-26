'use client'

import dynamic from 'next/dynamic'

// Leaflet butuh `window`, jadi hanya dimuat di browser.
export const PhotoMap = dynamic(() => import('./photo-map'), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-surface" />,
})
