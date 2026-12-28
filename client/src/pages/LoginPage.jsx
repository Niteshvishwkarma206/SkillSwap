import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeftRight, Eye, EyeOff, Loader2, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { getApiError } from '../lib/api'

const DEMO_ENABLED = import.meta.env.VITE_DEMO_MODE === 'true'

export default function LoginPage() {
  const { login } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from || '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const doLogin = async (targetEmail, targetPassword) => {
    setLoading(true)
    setError('')
    try {
      const user = await login(targetEmail, targetPassword)
      showToast(`Welcome back, ${user.name.split(' ')[0]}!`)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(getApiError(err, 'Invalid email or password.'))
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    doLogin(email, password)
  }

  const handleDemo = () => {
    setEmail('alex@skillswap.dev')
    setPassword('SkillSwap123!')
    doLogin('alex@skillswap.dev', 'SkillSwap123!')
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-5xl items-center justify-center px-4 py-12 sm:px-6">
      <div className="grid w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 md:grid-cols-2">
        {/* Left brand panel */}
        <div className="hidden flex-col justify-between bg-slate-900 p-10 text-white md:flex">
          <div className="inline-flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight">SkillSwap</span>
          </div>

          <div>
            <h2 className="text-3xl font-extrabold leading-tight tracking-tight">
              Pick up where your last swap left off.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Manage your incoming proposals, chat live with matches, and keep track of your
              earned skill credits—all in one calm workspace.
            </p>
          </div>

          {DEMO_ENABLED ? (
            <div className="rounded-2xl border border-slate-700 bg-slate-800/60 p-4 text-xs text-slate-300">
              <p className="font-semibold text-teal-300">Demo mode enabled</p>
              <p className="mt-1">Use the demo button to explore sample data.</p>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-700 bg-slate-800/60 p-4 text-xs text-slate-300">
              <p className="font-semibold text-teal-300">Zero tuition peer learning</p>
              <p className="mt-1">Teach what you know and swap for skills you want to master.</p>
            </div>
          )}
        </div>

        {/* Form panel */}
        <div className="p-8 sm:p-10">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Log in to SkillSwap
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Don&apos;t have an account?{' '}
            <Link to="/signup" className="font-semibold text-teal-700 hover:underline">
              Sign up free
            </Link>
          </p>

          {DEMO_ENABLED && (
            <>
              <button
                type="button"
                onClick={handleDemo}
                disabled={loading}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-800 transition hover:bg-teal-100"
              >
                <Sparkles className="h-4 w-4" />
                Try Demo Account (Alex Rivera)
              </button>

              <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
                <div className="h-px flex-1 bg-slate-200" />
                <span>or sign in with email</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>
            </>
          )}

          {!DEMO_ENABLED && <div className="mt-6" />}

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPw ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-field !pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full !py-2.5">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Log In
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
