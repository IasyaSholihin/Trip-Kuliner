export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

export function todayISO() {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

function parse(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** "15 Desember 2026" */
export function formatTanggal(iso: string) {
  return parse(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function groupLabel(iso: string) {
  const diff = Math.round((parse(todayISO()).getTime() - parse(iso).getTime()) / 86400000)
  if (diff === 0) return 'Hari ini'
  if (diff === 1) return 'Kemarin'
  return formatTanggal(iso)
}

export function daysSince(iso: string) {
  return Math.max(0, Math.round((parse(todayISO()).getTime() - parse(iso).getTime()) / 86400000))
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name
}

export function mapsUrl(...parts: (string | null | undefined)[]) {
  const q = parts.filter(Boolean).join(', ')
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
}

export function pesanError(msg: string) {
  const m = msg.toLowerCase()
  if (m.includes('invalid login credentials')) return 'Email atau kata sandi salah.'
  if (m.includes('already registered')) return 'Email ini sudah terdaftar. Coba masuk saja.'
  if (m.includes('email not confirmed')) return 'Email belum dikonfirmasi. Cek kotak masuk kamu.'
  if (m.includes('at least 6')) return 'Kata sandi minimal 6 karakter.'
  if (m.includes('valid email') || m.includes('invalid email')) return 'Format email belum benar.'
  if (m.includes('rate limit')) return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'
  if (m.includes('kode_tidak_ditemukan')) return 'Kode tidak ditemukan. Periksa lagi ya.'
  if (m.includes('ruang_penuh')) return 'Ruang ini sudah berisi dua orang.'
  if (m.includes('sudah_di_ruang_ini')) return 'Kamu sudah berada di ruang ini.'
  if (m.includes('sudah_punya_ruang')) return 'Kamu sudah punya ruang bersama.'
  if (m.includes('batas_foto')) return 'Satu kenangan maksimal 50 foto.'
  if (m.includes('row-level security')) return 'Kamu tidak punya izin untuk melakukan ini.'
  return `Terjadi kesalahan: ${msg}`
}

export function errMessage(e: unknown) {
  if (e instanceof Error) return e.message
  const m = (e as { message?: string } | null)?.message
  return m ?? 'Gagal memuat data.'
}

function loadImage(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Format foto tidak didukung'))
    }
    img.src = url
  })
}

/** Kompres di browser: lebar maks 1200px, JPEG kualitas 80%. */
export async function compressImage(file: File, maxWidth = 1200, quality = 0.8): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => null)
  let source: CanvasImageSource
  let w: number
  let h: number
  if (bitmap) {
    source = bitmap
    w = bitmap.width
    h = bitmap.height
  } else {
    const img = await loadImage(file)
    source = img
    w = img.naturalWidth
    h = img.naturalHeight
  }
  const scale = Math.min(1, maxWidth / w)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Browser tidak mendukung kompresi foto')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
  if (bitmap) bitmap.close()
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Gagal mengompres foto'))), 'image/jpeg', quality)
  )
}
