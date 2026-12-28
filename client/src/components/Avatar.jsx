import { getInitials } from '../lib/format'

const SIZES = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-2xl',
}

export default function Avatar({
  user,
  name,
  color = '#0f766e',
  url = '',
  size = 'md',
  online = false,
  className = '',
}) {
  const displayName = user?.name || name || 'SkillSwap User'
  const bg = user?.avatarColor || color
  const src = user?.avatarUrl || url
  const sizeClass = SIZES[size] || SIZES.md

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      {src ? (
        <img
          src={src}
          alt={displayName}
          className={`${sizeClass} rounded-full object-cover ring-2 ring-white`}
        />
      ) : (
        <div
          className={`${sizeClass} flex items-center justify-center rounded-full font-bold text-white ring-2 ring-white`}
          style={{ backgroundColor: bg }}
          aria-label={displayName}
        >
          {getInitials(displayName)}
        </div>
      )}
      {online && (
        <span
          className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white"
          title="Online now"
        />
      )}
    </div>
  )
}
