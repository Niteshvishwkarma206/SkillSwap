import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowLeftRight,
  BadgeCheck,
  Calendar,
  Clock,
  Globe,
  Loader2,
  MapPin,
  MessageSquare,
  Pencil,
  Sparkles,
  Star,
} from 'lucide-react'
import { api } from '../lib/api'
import { formatMemberSince, formatRelativeTime } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/Avatar'
import SkillBadge from '../components/SkillBadge'
import SwapModal from '../components/SwapModal'

export default function UserProfilePage() {
  const { id } = useParams()
  const { user, onlineUsers } = useAuth()
  const navigate = useNavigate()

  const [peer, setPeer] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [swapOpen, setSwapOpen] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    api
      .get(`/users/${id}`)
      .then((res) => {
        if (!active) return
        setPeer(res.data.user)
        setReviews(res.data.reviews || [])
      })
      .catch(() => {
        if (active) setError('We could not find that member profile.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-teal-700" />
        Loading profile...
      </div>
    )
  }

  if (error || !peer) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Profile not found</h1>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
        <Link to="/explore" className="btn-primary mt-6">
          Back to Explore
        </Link>
      </div>
    )
  }

  const isMe = user?.id === peer.id
  const isOnline = onlineUsers.has(peer.id) || peer.online

  const handleAction = (type) => {
    if (!user) {
      navigate('/login', { state: { from: `/users/${peer.id}` } })
      return
    }
    if (type === 'swap') setSwapOpen(true)
    else navigate(`/messages/${peer.id}`)
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/explore"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Explore
      </Link>

      {/* Header Card */}
      <div className="card-surface p-6 sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Avatar user={peer} size="xl" online={isOnline} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  {peer.name}
                </h1>
                {peer.verified && (
                  <BadgeCheck className="h-5 w-5 text-teal-600" title="Verified member" />
                )}
                {peer.match?.isMutual && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-2.5 py-1 text-xs font-bold text-white">
                    <Sparkles className="h-3 w-3" />
                    {peer.match.score}% Mutual Match
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm font-medium text-slate-600">{peer.headline}</p>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <strong className="font-semibold text-slate-900">
                    {peer.avgRating > 0 ? peer.avgRating.toFixed(1) : 'New'}
                  </strong>
                  <span>({peer.reviewCount} reviews)</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <ArrowLeftRight className="h-3.5 w-3.5 text-slate-400" />
                  {peer.completedSwaps} completed swaps
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {peer.location}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Globe className="h-3.5 w-3.5 text-slate-400" />
                  {peer.timezone}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {isMe ? (
              <Link to="/profile" className="btn-primary">
                <Pencil className="h-4 w-4" />
                Edit Profile
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleAction('message')}
                  className="btn-secondary"
                >
                  <MessageSquare className="h-4 w-4" />
                  Message
                </button>
                <button
                  type="button"
                  onClick={() => handleAction('swap')}
                  className="btn-primary"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                  Propose Swap
                </button>
              </>
            )}
          </div>
        </div>

        {peer.bio && (
          <p className="mt-6 border-t border-slate-100 pt-5 text-sm leading-relaxed text-slate-700">
            {peer.bio}
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 font-medium text-slate-700">
            <Calendar className="h-3.5 w-3.5 text-slate-500" />
            Joined {formatMemberSince(peer.joinedAt)}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 font-medium text-slate-700">
            <Clock className="h-3.5 w-3.5 text-slate-500" />
            Format: {peer.format}
          </span>
          {(peer.availability || []).map((slot) => (
            <span
              key={slot}
              className="inline-flex items-center rounded-lg bg-teal-50 px-3 py-1.5 font-medium text-teal-800"
            >
              {slot}
            </span>
          ))}
        </div>
      </div>

      {/* Skills Grid */}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="card-surface p-6">
          <h2 className="text-lg font-bold text-slate-900">Skills I Can Teach</h2>
          <div className="mt-4 space-y-3">
            {(peer.skillsOffered || []).length === 0 ? (
              <p className="text-sm text-slate-500">No offered skills listed yet.</p>
            ) : (
              peer.skillsOffered.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <SkillBadge skill={s} variant="offered" />
                    <span className="text-xs font-semibold text-slate-500">{s.level}</span>
                  </div>
                  {s.description && (
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {s.description}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card-surface p-6">
          <h2 className="text-lg font-bold text-slate-900">Skills I Want to Learn</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {(peer.skillsWanted || []).length === 0 ? (
              <p className="text-sm text-slate-500">No learning goals listed yet.</p>
            ) : (
              peer.skillsWanted.map((s) => (
                <SkillBadge key={s.id} skill={s} variant="wanted" showLevel />
              ))
            )}
          </div>

          {peer.match && peer.match.score > 0 && (
            <div className="mt-6 rounded-xl border border-teal-200 bg-teal-50/70 p-4 text-xs text-teal-900">
              <p className="font-bold">Why you are a {peer.match.score}% match</p>
              {peer.match.theyTeachYouWant.length > 0 && (
                <p className="mt-1">
                  • They teach <strong>{peer.match.theyTeachYouWant.join(', ')}</strong> which is on your wishlist.
                </p>
              )}
              {peer.match.youTeachTheyWant.length > 0 && (
                <p className="mt-1">
                  • You teach <strong>{peer.match.youTeachTheyWant.join(', ')}</strong> which they want to learn.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      <div className="card-surface mt-6 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Peer Reviews ({reviews.length})
          </h2>
          {peer.avgRating > 0 && (
            <span className="inline-flex items-center gap-1 text-sm font-bold text-slate-900">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {peer.avgRating.toFixed(1)} average
            </span>
          )}
        </div>

        {reviews.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No reviews yet. Complete a skill swap with {peer.name.split(' ')[0]} to leave the first review!
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {reviews.map((r) => (
              <div key={r.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Avatar user={r.reviewer} size="sm" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {r.reviewer?.name || 'SkillSwap Member'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {r.swapSummary ? `${r.swapSummary} • ` : ''}
                        {formatRelativeTime(r.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: r.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-amber-400" />
                    ))}
                  </div>
                </div>
                {r.comment && (
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-700">{r.comment}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {swapOpen && <SwapModal peer={peer} onClose={() => setSwapOpen(false)} />}
    </div>
  )
}
