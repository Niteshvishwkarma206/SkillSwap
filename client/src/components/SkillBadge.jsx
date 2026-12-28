import { CATEGORY_STYLES } from '../lib/format'

export default function SkillBadge({ skill, variant = 'offered', showLevel = false }) {
  const name = typeof skill === 'string' ? skill : skill?.name
  const category = typeof skill === 'object' ? skill?.category : null
  const level = typeof skill === 'object' ? skill?.level : null

  if (variant === 'wanted') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
        <span>{name}</span>
        {showLevel && level && (
          <span className="text-[10px] text-slate-400">• {level}</span>
        )}
      </span>
    )
  }

  const colorStyle =
    (category && CATEGORY_STYLES[category]) ||
    'bg-teal-50 text-teal-800 border-teal-200'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${colorStyle}`}
    >
      <span>{name}</span>
      {showLevel && level && (
        <span className="opacity-70 text-[10px]">• {level}</span>
      )}
    </span>
  )
}
