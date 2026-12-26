'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

export function CopyCode({ code }: { code: string }) {
  const [done, setDone] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setDone(true)
      setTimeout(() => setDone(false), 1800)
    } catch {
      window.prompt('Salin kode ini:', code)
    }
  }

  return (
    <button
      onClick={copy}
      className="flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-bg px-4 py-3 transition hover:border-muted/40"
      aria-label={`Salin kode undangan ${code}`}
    >
      <span className="font-display text-3xl font-semibold tracking-[0.3em] text-cream">{code}</span>
      <span className="flex items-center gap-1.5 text-sm text-muted">
        {done ? <Check size={16} className="text-primary" /> : <Copy size={16} />}
        {done ? 'Tersalin' : 'Salin'}
      </span>
    </button>
  )
}
