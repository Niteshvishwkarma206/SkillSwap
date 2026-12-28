import { Link } from 'react-router-dom'
import {
  ArrowLeftRight,
  BadgeCheck,
  MapPin,
  Sparkles,
  Star,
} from 'lucide-react'
import Avatar from './Avatar'
import SkillBadge from './SkillBadge'

export default function UserCard({ peer, onRequestSwap, isOnline = false }) {
  const match = peer.match
  const hasMatch = match && match.score > 0

  return (
    <article className="card-surface card-hover flex h-full flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <Link to={`/users/${peer.id}`} className="flex min-w-0 items-center gap-3">
          <Avatar user={peer} size="md" online={isOnline || peer.online} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate text-base font-bold text-slate-900">
                {peer.name}
              </h3>
              {peer.verified && (
                <BadgeCheck className="h-4 w-4 shrink-0 text-teal-600" title="Verified member" />
              )}
            </div>
            <p className="truncate text-xs text-slate-500">{peer.headline}</p>
          </div>
        </Link>

        {hasMatch && (
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
              match.isMutual
                ? 'bg-teal-700 text-white'
                : 'bg-teal-50 text-teal-800 border border-teal-200'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            {match.isMutual ? `${match.score}% Mutual` : `${match.score}% Match`}
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          <strong className="font-semibold text-slate-800">
            {peer.avgRating > 0 ? peer.avgRating.toFixed(1) : 'New'}
          </strong>
          {peer.reviewCount > 0 && <span>({peer.reviewCount})</span>}
        </span>
        <span className="inline-flex items-center gap-1">
          <ArrowLeftRight className="h-3.5 w-3.5 text-slate-400" />
          {peer.completedSwaps} swaps
        </span>
        <span className="inline-flex items-center gap-1 truncate">
          <MapPin className="h-3.5 w-3.5 text-slate-400" />
          {peer.location}
        </span>
      </div>

      <div className="mt-4 space-y-3 flex-1">
        <div>
          <p className="mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Teaches
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(peer.skillsOffered || []).slice(0, 3).map((s) => (
              <SkillBadge key={s.id || s.name} skill={s} variant="offered" />
            ))}
            {(peer.skillsOffered || []).length === 0 && (
              <span className="text-xs text-slate-400">No skills listed yet</span>
            )}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Wants to learn
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(peer.skillsWanted || []).slice(0, 3).map((s) => (
              <SkillBadge key={s.id || s.name} skill={s} variant="wanted" />
            ))}
          </div>
        </div>
      </div>

      {hasMatch && (match.theyTeachYouWant.length > 0 || match.youTeachTheyWant.length > 0) && (
        <div className="mt-4 rounded-xl bg-teal-50/70 px-3 py-2 text-[11px] leading-relaxed text-teal-900">
          {match.theyTeachYouWant.length > 0 && (
            <p>
              Teaches <strong>{match.theyTeachYouWant.join(', ')}</strong> you want
            </p>
          )}
          {match.youTeachTheyWant.length > 0 && (
            <p>
              Wants <strong>{match.youTeachTheyWant.join(', ')}</strong> you teach
            </p>
          )}
        </div>
      )}

      <div className="mt-5 flex items-center gap-2 pt-3 border-t border-slate-100">
        <Link to={`/users/${peer.id}`} className="btn-secondary flex-1 !py-2">
          View Profile
        </Link>
        {onRequestSwap && (
          <button
            type="button"
            onClick={() => onRequestSwap(peer)}
            className="btn-primary flex-1 !py-2"
          >
            Request Swap
          </button>
        )}
      </div>
    </article>
  )
}
