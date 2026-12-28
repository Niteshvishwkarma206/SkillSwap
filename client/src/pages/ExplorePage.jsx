import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Loader2, Search, SlidersHorizontal, X } from 'lucide-react'
import { api } from '../lib/api'
import { CATEGORIES, SKILL_LEVELS, SWAP_FORMATS } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import UserCard from '../components/UserCard'
import SwapModal from '../components/SwapModal'

export default function ExplorePage() {
  const { user, onlineUsers } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [category, setCategory] = useState(searchParams.get('category') || 'All')
  const [level, setLevel] = useState('All')
  const [format, setFormat] = useState('All')
  const [sort, setSort] = useState(user ? 'match' : 'rating')
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [swapPeer, setSwapPeer] = useState(null)

  useEffect(() => {
    const paramCat = searchParams.get('category')
    if (paramCat) setCategory(paramCat)
  }, [searchParams])

  useEffect(() => {
    let active = true
    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const params = {}
        if (query.trim()) params.q = query.trim()
        if (category !== 'All') params.category = category
        if (level !== 'All') params.level = level
        if (format !== 'All') params.format = format
        params.sort = sort
        const res = await api.get('/users', { params })
        if (active) setUsers(res.data.users || [])
      } catch {
        if (active) setUsers([])
      } finally {
        if (active) setLoading(false)
      }
    }, 180)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [query, category, level, format, sort, user?.id])

  const handleCategoryChange = (next) => {
    setCategory(next)
    if (next === 'All') {
      searchParams.delete('category')
    } else {
      searchParams.set('category', next)
    }
    setSearchParams(searchParams, { replace: true })
  }

  const clearFilters = () => {
    setQuery('')
    setLevel('All')
    setFormat('All')
    handleCategoryChange('All')
  }

  const handleRequestSwap = (peer) => {
    if (!user) {
      navigate('/login', { state: { from: '/explore' } })
      return
    }
    setSwapPeer(peer)
  }

  const hasFilters = query || category !== 'All' || level !== 'All' || format !== 'All'

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Explore Skills & Mentors
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {user
              ? 'Personalized match scores show where your skills overlap.'
              : 'Browse peers across 10 categories. Sign in to unlock mutual match scores.'}
          </p>
        </div>
        {!loading && (
          <p className="text-xs font-semibold text-slate-500">
            {users.length} {users.length === 1 ? 'member' : 'members'} found
          </p>
        )}
      </div>

      {/* Search & Controls */}
      <div className="card-surface mt-6 p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search skills, names, locations (e.g. Figma, Spanish, Python)..."
              className="input-field !pl-10"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="input-field"
              aria-label="Filter by level"
            >
              <option value="All">All levels</option>
              {SKILL_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="input-field"
              aria-label="Filter by format"
            >
              <option value="All">Any format</option>
              {SWAP_FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <SlidersHorizontal className="hidden h-4 w-4 shrink-0 text-slate-400 sm:block" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="input-field"
              aria-label="Sort members"
            >
              {user && <option value="match">Sort: Best match</option>}
              <option value="rating">Sort: Highest rated</option>
              <option value="swaps">Sort: Most swaps</option>
              <option value="newest">Sort: Newest members</option>
            </select>
          </div>
        </div>

        {/* Category Chips */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {['All', ...CATEGORIES].map((cat) => {
            const active = category === cat
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            )
          })}
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
            >
              <X className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-sm text-slate-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-teal-700" />
          Finding skill swappers...
        </div>
      ) : users.length === 0 ? (
        <div className="card-surface mt-8 py-16 text-center">
          <p className="text-lg font-bold text-slate-900">No matching members found</p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing a filter or searching for a broader skill.
          </p>
          <button type="button" onClick={clearFilters} className="btn-secondary mt-5">
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {users.map((peer) => (
            <UserCard
              key={peer.id}
              peer={peer}
              isOnline={onlineUsers.has(peer.id)}
              onRequestSwap={handleRequestSwap}
            />
          ))}
        </div>
      )}

      {swapPeer && <SwapModal peer={swapPeer} onClose={() => setSwapPeer(null)} />}
    </div>
  )
}
