import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Briefcase,
  Camera,
  CheckCircle2,
  Code2,
  Globe,
  Megaphone,
  Music,
  Palette,
  PenTool,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import UserCard from '../components/UserCard'
import Avatar from '../components/Avatar'
import SwapModal from '../components/SwapModal'

const CATEGORY_META = [
  { name: 'Programming', icon: Code2, color: 'bg-teal-50 text-teal-700' },
  { name: 'Design', icon: Palette, color: 'bg-rose-50 text-rose-700' },
  { name: 'Languages', icon: Globe, color: 'bg-amber-50 text-amber-700' },
  { name: 'Music', icon: Music, color: 'bg-emerald-50 text-emerald-700' },
  { name: 'Data & AI', icon: BarChart3, color: 'bg-blue-50 text-blue-700' },
  { name: 'Marketing', icon: Megaphone, color: 'bg-violet-50 text-violet-700' },
  { name: 'Photography', icon: Camera, color: 'bg-slate-100 text-slate-700' },
  { name: 'Writing', icon: PenTool, color: 'bg-indigo-50 text-indigo-700' },
  { name: 'Productivity', icon: Zap, color: 'bg-sky-50 text-sky-700' },
  { name: 'Finance', icon: Briefcase, color: 'bg-orange-50 text-orange-700' },
]

export default function LandingPage() {
  const { user, onlineUsers } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [swapPeer, setSwapPeer] = useState(null)

  useEffect(() => {
    api
      .get('/stats')
      .then((res) => setData(res.data))
      .catch(() => {})
  }, [])

  const stats = data?.stats || {
    activeMembers: 0,
    skillsListed: 0,
    completedSwaps: 0,
    avgRating: 0,
  }
  const categoryCounts = data?.categoryCounts || {}
  const featured = data?.featured || []
  const testimonials = data?.testimonials || []

  const handleRequestSwap = (peer) => {
    if (!user) {
      navigate('/login', { state: { from: '/explore' } })
      return
    }
    setSwapPeer(peer)
  }

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-teal-50/70 via-white to-slate-50">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-800">
              <Sparkles className="h-3.5 w-3.5" />
              Peer-to-peer skill exchange • Zero tuition
            </span>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              Teach what you know.{' '}
              <span className="text-teal-700">Learn what you love.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Match with designers, developers, musicians, and language tutors who want
              the skills you already have—and trade live 1-on-1 sessions with zero fees.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to={user ? '/matches' : '/signup'} className="btn-primary !px-6 !py-3 !text-base">
                {user ? 'View My Matches' : 'Start Swapping Free'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/explore" className="btn-secondary !px-6 !py-3 !text-base">
                Explore Skills
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-600" />
                5 starter credits on signup
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-600" />
                Real-time chat built in
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-600" />
                Verified peer reviews
              </span>
            </div>
          </div>

          {/* Interactive Match Preview Card */}
          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-md">
              <div className="card-surface p-6 shadow-xl shadow-slate-900/8">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-3 py-1 text-xs font-bold text-white">
                    <Sparkles className="h-3.5 w-3.5" />
                    96% Mutual Match
                  </span>
                  <span className="text-xs font-medium text-emerald-700">● Online now</span>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name="Alex Rivera" color="#0f766e" size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">You</p>
                      <p className="truncate text-xs text-slate-500">Teaches React</p>
                    </div>
                  </div>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
                    <ArrowLeftRight className="h-4 w-4" />
                  </div>
                  <div className="flex items-center gap-3 min-w-0 text-right">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">Maya P.</p>
                      <p className="truncate text-xs text-slate-500">Teaches UI/UX</p>
                    </div>
                    <Avatar name="Maya Patel" color="#be123c" size="md" />
                  </div>
                </div>

                <div className="mt-4 space-y-2.5 text-sm text-slate-600">
                  <div className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5">
                    <span className="text-xs font-medium text-slate-500">Session format</span>
                    <span className="text-xs font-semibold text-slate-900">Online • 60 min</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5">
                    <span className="text-xs font-medium text-slate-500">Cost</span>
                    <span className="text-xs font-semibold text-teal-700">$0 (Skill-for-Skill)</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5">
                    <span className="text-xs font-medium text-slate-500">Rating</span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      5.0 verified review
                    </span>
                  </div>
                </div>

                <Link to="/explore" className="btn-primary mt-5 w-full">
                  Find Your Match
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 md:grid-cols-4 lg:px-8">
          {[
            { label: 'Active Learners', value: stats.activeMembers },
            { label: 'Skills Available', value: stats.skillsListed },
            { label: 'Swaps Completed', value: stats.completedSwaps },
            { label: 'Average Rating', value: stats.avgRating > 0 ? `${stats.avgRating} / 5` : 'New' },
          ].map((item) => (
            <div key={item.label} className="text-center md:text-left">
              <p className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {item.value}
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Browse by category
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Jump directly into the skills our community trades most.
            </p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            View all members <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {CATEGORY_META.map(({ name, icon: Icon, color }) => (
            <Link
              key={name}
              to={`/explore?category=${encodeURIComponent(name)}`}
              className="card-surface card-hover flex items-center gap-3 p-4"
            >
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">{name}</p>
                <p className="text-xs text-slate-500">
                  {categoryCounts[name] ?? 0} mentors
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Peers */}
      {featured.length > 0 && (
        <section className="border-y border-slate-200 bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  Top-rated skill swappers
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Connect with experienced peers ready to share their craft.
                </p>
              </div>
              <Link
                to="/explore"
                className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800"
              >
                Explore everyone <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((peer) => (
                <UserCard
                  key={peer.id}
                  peer={peer}
                  isOnline={onlineUsers.has(peer.id)}
                  onRequestSwap={user?.id === peer.id ? null : handleRequestSwap}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            How SkillSwap works
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Start trading knowledge in under two minutes—no subscriptions or awkward cold DMs.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'List what you teach & want',
              desc: 'Add skills you know well and topics you are excited to learn. Include your preferred format and availability.',
            },
            {
              step: '02',
              title: 'Match & propose a swap',
              desc: 'Our smart matcher highlights mutual fits where both sides benefit. Send a proposal and coordinate in real-time chat.',
            },
            {
              step: '03',
              title: 'Learn, earn credits & review',
              desc: 'Complete your session to earn skill credits and leave verified feedback that helps the whole community grow.',
            },
          ].map((item) => (
            <div key={item.step} className="card-surface p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-sm font-extrabold text-teal-700">
                {item.step}
              </span>
              <h3 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <section className="border-t border-slate-200 bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-center text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Loved by peer learners
            </h2>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {testimonials.map((t) => (
                <div key={t.id} className="card-surface flex flex-col p-6">
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: t.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-700">
                    “{t.comment}”
                  </p>
                  <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
                    <Avatar name={t.reviewerName} color={t.reviewerColor} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {t.reviewerName}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {t.swapSummary || t.reviewerHeadline}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl bg-slate-900 px-6 py-12 text-center text-white sm:px-12">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Ready to trade your first skill?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
            Join the community today and get 5 free starter credits to kick off your learning journey.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/signup" className="btn-primary !bg-teal-600 hover:!bg-teal-500 !px-6 !py-3">
              Create Free Account
            </Link>
            <Link
              to="/explore"
              className="inline-flex items-center justify-center rounded-xl border border-slate-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Explore Skills
            </Link>
          </div>
        </div>
      </section>

      {swapPeer && <SwapModal peer={swapPeer} onClose={() => setSwapPeer(null)} />}
    </div>
  )
}
