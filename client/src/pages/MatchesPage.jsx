import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Sparkles, UserPlus } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import UserCard from '../components/UserCard'
import SwapModal from '../components/SwapModal'

export default function MatchesPage() {
  const { user, onlineUsers } = useAuth()
  const [mutual, setMutual] = useState([])
  const [partial, setPartial] = useState([])
  const [loading, setLoading] = useState(true)
  const [swapPeer, setSwapPeer] = useState(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    api
      .get('/matches')
      .then((res) => {
        if (!active) return
        setMutual(res.data.mutual || [])
        setPartial(res.data.partial || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [user?.id])

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            <Sparkles className="h-3.5 w-3.5" />
            Smart Matching
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            Your Best Skill Matches
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ranked automatically from the skills you teach and the ones on your learning wishlist.
          </p>
        </div>
        <Link to="/profile" className="btn-secondary">
          <UserPlus className="h-4 w-4" />
          Update my skills
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-sm text-slate-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-teal-700" />
          Calculating skill overlap...
        </div>
      ) : mutual.length === 0 && partial.length === 0 ? (
        <div className="card-surface mt-8 py-16 text-center">
          <Sparkles className="mx-auto h-10 w-10 text-teal-600" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">No matches yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Add at least one skill you can teach and one you want to learn so we can find
            mutual peers for you.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/profile" className="btn-primary">
              Add Skills to Profile
            </Link>
            <Link to="/explore" className="btn-secondary">
              Browse Everyone
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {mutual.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-slate-900">
                Mutual Matches ({mutual.length})
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                They teach something you want AND want something you teach.
              </p>
              <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {mutual.map((peer) => (
                  <UserCard
                    key={peer.id}
                    peer={peer}
                    isOnline={onlineUsers.has(peer.id)}
                    onRequestSwap={setSwapPeer}
                  />
                ))}
              </div>
            </section>
          )}

          {partial.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-slate-900">
                Strong One-Way Matches ({partial.length})
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Great fits where one side matches directly—reach out to see what else you can trade!
              </p>
              <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {partial.map((peer) => (
                  <UserCard
                    key={peer.id}
                    peer={peer}
                    isOnline={onlineUsers.has(peer.id)}
                    onRequestSwap={setSwapPeer}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {swapPeer && <SwapModal peer={swapPeer} onClose={() => setSwapPeer(null)} />}
    </div>
  )
}
