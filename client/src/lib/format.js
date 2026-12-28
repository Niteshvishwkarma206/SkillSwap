export const CATEGORIES = [
  'Programming',
  'Design',
  'Languages',
  'Music',
  'Data & AI',
  'Marketing',
  'Photography',
  'Writing',
  'Productivity',
  'Finance',
]

export const SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced']
export const SWAP_FORMATS = ['Online', 'In-Person', 'Hybrid']

export const CATEGORY_STYLES = {
  Programming: 'bg-teal-50 text-teal-800 border-teal-200',
  Design: 'bg-rose-50 text-rose-800 border-rose-200',
  Languages: 'bg-amber-50 text-amber-800 border-amber-200',
  Music: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Data & AI': 'bg-blue-50 text-blue-800 border-blue-200',
  Marketing: 'bg-violet-50 text-violet-800 border-violet-200',
  Photography: 'bg-slate-100 text-slate-800 border-slate-200',
  Writing: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Productivity: 'bg-sky-50 text-sky-800 border-sky-200',
  Finance: 'bg-orange-50 text-orange-800 border-orange-200',
}

export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'SS'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function formatRelativeTime(iso) {
  if (!iso) return ''
  const diffMs = Date.now() - new Date(iso).getTime()
  const sec = Math.round(diffMs / 1000)
  if (sec < 60) return 'just now'
  const min = Math.round(sec / 60)
  if (min < 60) return `${min}m ago`
  const hr = Math.round(min / 60)
  if (hr < 24) return `${hr}h ago`
  const day = Math.round(hr / 24)
  if (day < 30) return `${day}d ago`
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export function formatDateTime(iso) {
  if (!iso) return 'TBD'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'TBD'
  return d.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatShortTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

export function formatMemberSince(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
}

export function toLocalDateTimeInput(iso) {
  const d = iso ? new Date(iso) : new Date(Date.now() + 2 * 86400000)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
