import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Coins,
  ExternalLink,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react'
import { api, getApiError } from '../lib/api'
import {
  CATEGORIES,
  SKILL_LEVELS,
  SWAP_FORMATS,
  formatRelativeTime,
} from '../lib/format'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Avatar from '../components/Avatar'
import SkillBadge from '../components/SkillBadge'

const COLOR_SWATCHES = [
  '#0f766e',
  '#0369a1',
  '#1d4ed8',
  '#7c3aed',
  '#be123c',
  '#c2410c',
  '#b45309',
  '#047857',
]

export default function ProfilePage() {
  const { user, setUser } = useAuth()
  const { showToast } = useToast()

  const [form, setForm] = useState({
    name: user?.name || '',
    headline: user?.headline || '',
    bio: user?.bio || '',
    location: user?.location || '',
    timezone: user?.timezone || '',
    format: user?.format || 'Online',
    availability: (user?.availability || []).join(', '),
    avatarColor: user?.avatarColor || '#0f766e',
  })
  const [saving, setSaving] = useState(false)

  const [offerForm, setOfferForm] = useState({
    name: '',
    category: 'Programming',
    level: 'Intermediate',
    description: '',
  })
  const [wantForm, setWantForm] = useState({
    name: '',
    category: 'Design',
    level: 'Beginner',
  })
  const [creditsData, setCreditsData] = useState({ balance: user?.credits ?? 0, transactions: [] })

  useEffect(() => {
    api
      .get('/credits')
      .then((res) => setCreditsData(res.data))
      .catch(() => {})
  }, [user?.credits])

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await api.patch('/users/me', {
        ...form,
        availability: form.availability
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      })
      setUser(res.data.user)
      showToast('Profile saved successfully!')
    } catch (err) {
      showToast(getApiError(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleAddOffered = async (e) => {
    e.preventDefault()
    if (!offerForm.name.trim()) return
    try {
      const res = await api.post('/users/me/skills/offered', offerForm)
      setUser(res.data.user)
      setOfferForm({ name: '', category: 'Programming', level: 'Intermediate', description: '' })
      showToast('Skill added to your teaching list!')
    } catch (err) {
      showToast(getApiError(err), 'error')
    }
  }

  const handleDeleteOffered = async (skillId) => {
    try {
      const res = await api.delete(`/users/me/skills/offered/${skillId}`)
      setUser(res.data.user)
      showToast('Removed skill.', 'info')
    } catch (err) {
      showToast(getApiError(err), 'error')
    }
  }

  const handleAddWanted = async (e) => {
    e.preventDefault()
    if (!wantForm.name.trim()) return
    try {
      const res = await api.post('/users/me/skills/wanted', wantForm)
      setUser(res.data.user)
      setWantForm({ name: '', category: 'Design', level: 'Beginner' })
      showToast('Added to your learning wishlist!')
    } catch (err) {
      showToast(getApiError(err), 'error')
    }
  }

  const handleDeleteWanted = async (skillId) => {
    try {
      const res = await api.delete(`/users/me/skills/wanted/${skillId}`)
      setUser(res.data.user)
      showToast('Removed learning goal.', 'info')
    } catch (err) {
      showToast(getApiError(err), 'error')
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Profile & Skills
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Keep your skills updated so our matcher surfaces the best peers for you.
          </p>
        </div>
        <Link to={`/users/${user?.id}`} className="btn-secondary">
          <ExternalLink className="h-4 w-4" />
          View Public Profile
        </Link>
      </div>

      {/* General Details */}
      <form onSubmit={handleSaveProfile} className="card-surface mt-7 p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-4 pb-6 border-b border-slate-100">
          <Avatar name={form.name} color={form.avatarColor} size="xl" />
          <div>
            <p className="text-sm font-bold text-slate-900">Avatar Color</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, avatarColor: hex }))}
                  className={`h-7 w-7 rounded-full transition ${
                    form.avatarColor === hex ? 'ring-2 ring-slate-900 ring-offset-2' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Select color ${hex}`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Full Name
            </label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Headline
            </label>
            <input
              value={form.headline}
              onChange={(e) => setForm((f) => ({ ...f, headline: e.target.value }))}
              placeholder="e.g. Full-Stack Developer & Guitar Enthusiast"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Location
            </label>
            <input
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              placeholder="City, Country"
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Timezone
              </label>
              <input
                value={form.timezone}
                onChange={(e) => setForm((f) => ({ ...f, timezone: e.target.value }))}
                placeholder="IST (UTC+5:30)"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Preferred Format
              </label>
              <select
                value={form.format}
                onChange={(e) => setForm((f) => ({ ...f, format: e.target.value }))}
                className="input-field"
              >
                {SWAP_FORMATS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Bio
          </label>
          <textarea
            rows={3}
            value={form.bio}
            onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
            placeholder="Tell peers about your background, teaching style, and learning goals..."
            className="input-field resize-none"
          />
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Availability (comma separated)
          </label>
          <input
            value={form.availability}
            onChange={(e) => setForm((f) => ({ ...f, availability: e.target.value }))}
            placeholder="Weekday evenings, Saturday mornings"
            className="input-field"
          />
        </div>

        <div className="mt-6 flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Changes
          </button>
        </div>
      </form>

      {/* Skills CRUD */}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {/* Offered */}
        <div className="card-surface p-6">
          <h2 className="text-lg font-bold text-slate-900">Skills I Can Teach</h2>
          <div className="mt-4 space-y-2.5">
            {(user?.skillsOffered || []).length === 0 ? (
              <p className="text-xs text-slate-500">Add your first skill below!</p>
            ) : (
              user.skillsOffered.map((s) => (
                <div
                  key={s.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                >
                  <div>
                    <SkillBadge skill={s} variant="offered" showLevel />
                    {s.description && (
                      <p className="mt-1.5 text-xs text-slate-600">{s.description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteOffered(s.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Delete ${s.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddOffered} className="mt-5 space-y-2.5 border-t border-slate-100 pt-4">
            <input
              required
              value={offerForm.name}
              onChange={(e) => setOfferForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Skill name (e.g. React, Guitar)"
              className="input-field"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={offerForm.category}
                onChange={(e) => setOfferForm((f) => ({ ...f, category: e.target.value }))}
                className="input-field"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select
                value={offerForm.level}
                onChange={(e) => setOfferForm((f) => ({ ...f, level: e.target.value }))}
                className="input-field"
              >
                {SKILL_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <input
              value={offerForm.description}
              onChange={(e) => setOfferForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Short note on what you can cover"
              className="input-field"
            />
            <button type="submit" className="btn-primary w-full">
              <Plus className="h-4 w-4" />
              Add Teaching Skill
            </button>
          </form>
        </div>

        {/* Wanted */}
        <div className="card-surface p-6">
          <h2 className="text-lg font-bold text-slate-900">Skills I Want to Learn</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {(user?.skillsWanted || []).length === 0 ? (
              <p className="text-xs text-slate-500">Add topics you want to learn below!</p>
            ) : (
              user.skillsWanted.map((s) => (
                <div
                  key={s.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-slate-300 bg-slate-50 pl-3 pr-1.5 py-1 text-xs font-medium text-slate-700"
                >
                  <span>{s.name}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteWanted(s.id)}
                    className="rounded-full p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Delete ${s.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddWanted} className="mt-5 space-y-2.5 border-t border-slate-100 pt-4">
            <input
              required
              value={wantForm.name}
              onChange={(e) => setWantForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Skill you want (e.g. Spanish, Figma)"
              className="input-field"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={wantForm.category}
                onChange={(e) => setWantForm((f) => ({ ...f, category: e.target.value }))}
                className="input-field"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select
                value={wantForm.level}
                onChange={(e) => setWantForm((f) => ({ ...f, level: e.target.value }))}
                className="input-field"
              >
                {SKILL_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <button type="submit" className="btn-secondary w-full">
              <Plus className="h-4 w-4" />
              Add Learning Goal
            </button>
          </form>
        </div>
      </div>

      {/* Credits Ledger */}
      <div className="card-surface mt-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Coins className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Skill Credits</h2>
              <p className="text-xs text-slate-500">Earned every time you complete a swap</p>
            </div>
          </div>
          <span className="rounded-full bg-amber-50 border border-amber-200 px-4 py-1.5 text-sm font-extrabold text-amber-800">
            Balance: {creditsData.balance} credits
          </span>
        </div>

        <div className="mt-4 divide-y divide-slate-100">
          {creditsData.transactions.length === 0 ? (
            <p className="py-4 text-xs text-slate-500">No credit activity yet.</p>
          ) : (
            creditsData.transactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-medium text-slate-800">{tx.description}</p>
                  <p className="text-xs text-slate-400">{formatRelativeTime(tx.createdAt)}</p>
                </div>
                <span className="font-bold text-emerald-700">
                  +{tx.amount}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
