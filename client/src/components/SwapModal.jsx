import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeftRight, Calendar, Clock, Loader2, X } from 'lucide-react'
import { api, getApiError } from '../lib/api'
import { SWAP_FORMATS, toLocalDateTimeInput } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Avatar from './Avatar'

export default function SwapModal({ peer, onClose, onCreated }) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const myOffered = user?.skillsOffered || []
  const theirOffered = peer?.skillsOffered || []

  const [offeredSkill, setOfferedSkill] = useState(
    peer?.match?.youTeachTheyWant?.[0] || myOffered[0]?.name || '',
  )
  const [requestedSkill, setRequestedSkill] = useState(
    peer?.match?.theyTeachYouWant?.[0] || theirOffered[0]?.name || '',
  )
  const [format, setFormat] = useState(peer?.format || 'Online')
  const [durationMinutes, setDurationMinutes] = useState(60)
  const [scheduledFor, setScheduledFor] = useState(() => toLocalDateTimeInput())
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!user) {
      navigate('/login')
      return
    }
    if (!offeredSkill.trim() || !requestedSkill.trim()) {
      setError('Please specify both the skill you will teach and the skill you want to learn.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const isoDate = scheduledFor ? new Date(scheduledFor).toISOString() : ''
      const res = await api.post('/swaps', {
        recipientId: peer.id,
        offeredSkill: offeredSkill.trim(),
        requestedSkill: requestedSkill.trim(),
        format,
        durationMinutes: Number(durationMinutes),
        scheduledFor: isoDate,
        note: note.trim(),
      })
      showToast(`Swap proposal sent to ${peer.name}!`)
      onCreated?.(res.data.swap)
      onClose()
    } catch (err) {
      setError(getApiError(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="swap-modal-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <Avatar user={peer} size="sm" />
            <div>
              <h2 id="swap-modal-title" className="text-base font-bold text-slate-900">
                Propose a swap with {peer.name}
              </h2>
              <p className="text-xs text-slate-500">{peer.headline}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Skill you will teach
              </label>
              {myOffered.length > 0 ? (
                <select
                  value={offeredSkill}
                  onChange={(e) => setOfferedSkill(e.target.value)}
                  className="input-field"
                >
                  {myOffered.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={offeredSkill}
                  onChange={(e) => setOfferedSkill(e.target.value)}
                  placeholder="e.g. React"
                  className="input-field"
                  required
                />
              )}
            </div>

            <div className="hidden h-10 w-8 items-center justify-center text-teal-700 sm:flex">
              <ArrowLeftRight className="h-4 w-4" />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Skill you want to learn
              </label>
              {theirOffered.length > 0 ? (
                <select
                  value={requestedSkill}
                  onChange={(e) => setRequestedSkill(e.target.value)}
                  className="input-field"
                >
                  {theirOffered.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={requestedSkill}
                  onChange={(e) => setRequestedSkill(e.target.value)}
                  placeholder="e.g. UI/UX Design"
                  className="input-field"
                  required
                />
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Preferred date & time
              </label>
              <input
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className="input-field"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Format
                </label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  className="input-field"
                >
                  {SWAP_FORMATS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-700">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  Length
                </label>
                <select
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="input-field"
                >
                  <option value={30}>30 min</option>
                  <option value={45}>45 min</option>
                  <option value={60}>60 min</option>
                  <option value={90}>90 min</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Intro message
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={`Share what you'd like to learn from ${peer.name.split(' ')[0]} and how you can help them!`}
              className="input-field resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Send Swap Proposal
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
