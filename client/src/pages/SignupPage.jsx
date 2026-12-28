import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeftRight, Loader2, Plus, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { getApiError } from '../lib/api'
import { CATEGORIES, SKILL_LEVELS } from '../lib/format'

export default function SignupPage() {
  const { register } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [headline, setHeadline] = useState('')
  const [location, setLocation] = useState('')

  const [offerDraft, setOfferDraft] = useState({ name: '', category: 'Programming', level: 'Intermediate' })
  const [offered, setOffered] = useState([])
  const [wantDraft, setWantDraft] = useState({ name: '', category: 'Design', level: 'Beginner' })
  const [wanted, setWanted] = useState([])

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const addOffered = () => {
    const clean = offerDraft.name.trim()
    if (!clean) return
    setOffered((prev) => [...prev, { ...offerDraft, name: clean }])
    setOfferDraft((d) => ({ ...d, name: '' }))
  }

  const addWanted = () => {
    const clean = wantDraft.name.trim()
    if (!clean) return
    setWanted((prev) => [...prev, { ...wantDraft, name: clean }])
    setWantDraft((d) => ({ ...d, name: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const finalOffered = offerDraft.name.trim()
        ? [...offered, { ...offerDraft, name: offerDraft.name.trim() }]
        : offered
      const finalWanted = wantDraft.name.trim()
        ? [...wanted, { ...wantDraft, name: wantDraft.name.trim() }]
        : wanted
      const user = await register({
        name,
        email,
        password,
        headline,
        location: location || 'Remote',
        skillsOffered: finalOffered,
        skillsWanted: finalWanted,
      })
      showToast(`Welcome to SkillSwap, ${user.name.split(' ')[0]}! You got 5 starter credits.`)
      navigate('/matches')
    } catch (err) {
      setError(getApiError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="card-surface p-7 sm:p-10">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
            <ArrowLeftRight className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Create your SkillSwap account
            </h1>
            <p className="text-xs text-slate-500">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-teal-700 hover:underline">
                Log in
              </Link>
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="signup-name" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Full name *
              </label>
              <input
                id="signup-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Lee"
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="signup-email" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Email address *
              </label>
              <input
                id="signup-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jordan@example.com"
                className="input-field"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="signup-password" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Password * (min 6 chars)
              </label>
              <input
                id="signup-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a secure password"
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="signup-location" className="mb-1.5 block text-xs font-semibold text-slate-700">
                City / Country
              </label>
              <input
                id="signup-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Seattle, USA"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-headline" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Short headline
            </label>
            <input
              id="signup-headline"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Frontend Developer & Amateur Photographer"
              className="input-field"
            />
          </div>

          {/* Skills I Teach */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
            <p className="text-xs font-bold text-slate-800">Skills you can teach (optional)</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <input
                value={offerDraft.name}
                onChange={(e) => setOfferDraft((d) => ({ ...d, name: e.target.value }))}
                placeholder="e.g. Python, Guitar, Figma"
                className="input-field flex-1 min-w-[140px]"
              />
              <select
                value={offerDraft.category}
                onChange={(e) => setOfferDraft((d) => ({ ...d, category: e.target.value }))}
                className="input-field w-auto"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={offerDraft.level}
                onChange={(e) => setOfferDraft((d) => ({ ...d, level: e.target.value }))}
                className="input-field w-auto"
              >
                {SKILL_LEVELS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
              <button type="button" onClick={addOffered} className="btn-secondary !px-3">
                <Plus className="h-4 w-4" />
              </button>
            </div>
            {offered.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {offered.map((s, idx) => (
                  <span
                    key={`${s.name}-${idx}`}
                    className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-800"
                  >
                    {s.name} ({s.level})
                    <button
                      type="button"
                      onClick={() => setOffered((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove ${s.name}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Skills I Want */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
            <p className="text-xs font-bold text-slate-800">Skills you want to learn (optional)</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <input
                value={wantDraft.name}
                onChange={(e) => setWantDraft((d) => ({ ...d, name: e.target.value }))}
                placeholder="e.g. Spanish, UI/UX Design"
                className="input-field flex-1 min-w-[140px]"
              />
              <select
                value={wantDraft.category}
                onChange={(e) => setWantDraft((d) => ({ ...d, category: e.target.value }))}
                className="input-field w-auto"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <button type="button" onClick={addWanted} className="btn-secondary !px-3">
                <Plus className="h-4 w-4" />
              </button>
            </div>
            {wanted.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {wanted.map((s, idx) => (
                  <span
                    key={`${s.name}-${idx}`}
                    className="inline-flex items-center gap-1 rounded-full border border-dashed border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700"
                  >
                    {s.name}
                    <button
                      type="button"
                      onClick={() => setWanted((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove ${s.name}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full !py-3 !text-base">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Create Account & Get 5 Credits
          </button>
        </form>
      </div>
    </div>
  )
}
