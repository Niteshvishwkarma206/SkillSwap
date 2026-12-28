import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeftRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Loader2,
  MessageSquare,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import { api, getApiError } from '../lib/api'
import { formatDateTime } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Avatar from '../components/Avatar'
import ReviewModal from '../components/ReviewModal'

const STATUS_BADGE = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  accepted: 'bg-teal-50 text-teal-800 border-teal-200',
  completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  declined: 'bg-slate-100 text-slate-600 border-slate-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
}

export default function DashboardPage() {
  const { user, socket, refreshUser, onlineUsers } = useAuth()
  const { showToast } = useToast()

  const [swaps, setSwaps] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('all')
  const [busyId, setBusyId] = useState(null)
  const [reviewSwap, setReviewSwap] = useState(null)

  const loadSwaps = useCallback(async () => {
    try {
      const res = await api.get('/swaps')
      setSwaps(res.data.swaps || [])
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadSwaps()
  }, [loadSwaps])

  useEffect(() => {
    if (!socket) return
    const onSwapUpdated = () => {
      loadSwaps()
    }
    socket.on('swap:updated', onSwapUpdated)
    return () => socket.off('swap:updated', onSwapUpdated)
  }, [socket, loadSwaps])

  const updateStatus = async (swapId, status, label) => {
    setBusyId(swapId)
    try {
      const res = await api.patch(`/swaps/${swapId}`, { status })
      setSwaps((prev) => prev.map((s) => (s.id === swapId ? res.data.swap : s)))
      showToast(label)
      if (status === 'completed') refreshUser()
    } catch (err) {
      showToast(getApiError(err), 'error')
    } finally {
      setBusyId(null)
    }
  }

  const incoming = swaps.filter((s) => s.status === 'pending' && s.role === 'recipient')
  const outgoing = swaps.filter((s) => s.status === 'pending' && s.role === 'requester')
  const active = swaps.filter((s) => s.status === 'accepted')
  const completed = swaps.filter((s) => s.status === 'completed')

  const filteredSwaps =
    tab === 'incoming'
      ? incoming
      : tab === 'active'
        ? active
        : tab === 'outgoing'
          ? outgoing
          : tab === 'completed'
            ? completed
            : swaps

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track swap requests, coordinate upcoming sessions, and earn credits by teaching.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/matches" className="btn-secondary">
            <Sparkles className="h-4 w-4 text-teal-700" />
            Smart Matches
          </Link>
          <Link to="/explore" className="btn-primary">
            Find a Swap
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: 'Skill Credits',
            value: user?.credits ?? 0,
            icon: Coins,
            tint: 'bg-amber-50 text-amber-700',
          },
          {
            label: 'Pending Requests',
            value: incoming.length + outgoing.length,
            icon: Clock,
            tint: 'bg-slate-100 text-slate-700',
          },
          {
            label: 'Active Swaps',
            value: active.length,
            icon: ArrowLeftRight,
            tint: 'bg-teal-50 text-teal-700',
          },
          {
            label: 'Completed Swaps',
            value: completed.length,
            icon: CheckCircle2,
            tint: 'bg-emerald-50 text-emerald-700',
          },
        ].map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="card-surface flex items-center gap-4 p-5">
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${stat.tint}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-slate-900">{stat.value}</p>
                <p className="text-xs font-medium text-slate-500">{stat.label}</p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'all', label: `All (${swaps.length})` },
          { id: 'incoming', label: `Incoming (${incoming.length})` },
          { id: 'active', label: `Active (${active.length})` },
          { id: 'outgoing', label: `Sent (${outgoing.length})` },
          { id: 'completed', label: `Completed (${completed.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              tab === t.id
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Swap List */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-sm text-slate-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-teal-700" />
          Loading your swaps...
        </div>
      ) : filteredSwaps.length === 0 ? (
        <div className="card-surface mt-6 py-16 text-center">
          <ArrowLeftRight className="mx-auto h-9 w-9 text-slate-300" />
          <p className="mt-3 text-base font-bold text-slate-900">No swaps in this view</p>
          <p className="mt-1 text-sm text-slate-500">
            Browse mentors or check your smart matches to start a new skill exchange.
          </p>
          <Link to="/explore" className="btn-primary mt-5">
            Explore Skills
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {filteredSwaps.map((s) => {
            const partner = s.partner
            const isBusy = busyId === s.id
            const youTeach = s.role === 'requester' ? s.offeredSkill : s.requestedSkill
            const youLearn = s.role === 'requester' ? s.requestedSkill : s.offeredSkill

            return (
              <div key={s.id} className="card-surface p-5 sm:p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-start gap-4 min-w-0">
                    <Link to={`/users/${partner?.id}`}>
                      <Avatar
                        user={partner}
                        size="md"
                        online={partner && onlineUsers.has(partner.id)}
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/users/${partner?.id}`}
                          className="text-base font-bold text-slate-900 hover:text-teal-700"
                        >
                          {partner?.name || 'SkillSwap Partner'}
                        </Link>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                            STATUS_BADGE[s.status] || STATUS_BADGE.pending
                          }`}
                        >
                          {s.status}
                        </span>
                        <span className="text-xs font-medium text-slate-400">
                          {s.role === 'recipient' ? '• Incoming request' : '• You proposed'}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
                        <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-teal-800">
                          You teach: {youTeach}
                        </span>
                        <ArrowLeftRight className="h-3.5 w-3.5 text-slate-400" />
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-800">
                          You learn: {youLearn}
                        </span>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {formatDateTime(s.scheduledFor)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {s.durationMinutes} min • {s.format}
                        </span>
                      </div>

                      {s.note && (
                        <p className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">
                          “{s.note}”
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {partner && (
                      <Link
                        to={`/messages/${partner.id}`}
                        className="btn-secondary !py-2"
                      >
                        <MessageSquare className="h-4 w-4" />
                        Chat
                      </Link>
                    )}

                    {s.status === 'pending' && s.role === 'recipient' && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => updateStatus(s.id, 'declined', 'Swap request declined.')}
                          className="btn-secondary !py-2 !text-rose-600 hover:!bg-rose-50"
                        >
                          <X className="h-4 w-4" />
                          Decline
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            updateStatus(s.id, 'accepted', `Swap with ${partner?.name} accepted!`)
                          }
                          className="btn-primary !py-2"
                        >
                          <Check className="h-4 w-4" />
                          Accept
                        </button>
                      </>
                    )}

                    {s.status === 'pending' && s.role === 'requester' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => updateStatus(s.id, 'cancelled', 'Swap request cancelled.')}
                        className="btn-secondary !py-2 !text-rose-600 hover:!bg-rose-50"
                      >
                        Cancel
                      </button>
                    )}

                    {s.status === 'accepted' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          updateStatus(
                            s.id,
                            'completed',
                            'Swap marked complete! You earned +1 skill credit.',
                          )
                        }
                        className="btn-primary !py-2"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Mark Complete
                      </button>
                    )}

                    {s.status === 'completed' && !s.myReview && (
                      <button
                        type="button"
                        onClick={() => setReviewSwap(s)}
                        className="btn-primary !bg-amber-600 hover:!bg-amber-700 !py-2"
                      >
                        <Star className="h-4 w-4" />
                        Leave Review
                      </button>
                    )}

                    {s.status === 'completed' && s.myReview && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        Reviewed ({s.myReview.rating}/5)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {reviewSwap && (
        <ReviewModal
          swap={reviewSwap}
          onClose={() => setReviewSwap(null)}
          onSubmitted={(updated) =>
            setSwaps((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
          }
        />
      )}
    </div>
  )
}
