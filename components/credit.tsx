import { Heart } from 'lucide-react'

export function Credit({ className = '' }: { className?: string }) {
  return (
    <p className={`flex items-center justify-end gap-1.5 text-[12px] text-muted ${className}`}>
      <Heart size={11} className="fill-primary text-primary" aria-hidden />
      Dibuat oleh Iasya Sholihin
    </p>
  )
}
