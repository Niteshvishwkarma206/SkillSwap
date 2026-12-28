import { Link } from 'react-router-dom'
import { ArrowLeftRight, Heart } from 'lucide-react'

const CURRENT_YEAR = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
                <ArrowLeftRight className="h-5 w-5" />
              </div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                SkillSwap
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
              Trade skills directly with curious learners and experienced mentors worldwide.
              No expensive courses—just real conversations and hands-on practice.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              Platform
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to="/explore" className="transition hover:text-teal-700">
                  Explore Skills
                </Link>
              </li>
              <li>
                <Link to="/matches" className="transition hover:text-teal-700">
                  Smart Matches
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="transition hover:text-teal-700">
                  Swap Dashboard
                </Link>
              </li>
              <li>
                <Link to="/messages" className="transition hover:text-teal-700">
                  Messages
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              Popular Categories
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to="/explore?category=Programming" className="transition hover:text-teal-700">
                  Programming
                </Link>
              </li>
              <li>
                <Link to="/explore?category=Design" className="transition hover:text-teal-700">
                  Design
                </Link>
              </li>
              <li>
                <Link to="/explore?category=Languages" className="transition hover:text-teal-700">
                  Languages
                </Link>
              </li>
              <li>
                <Link to="/explore?category=Data%20%26%20AI" className="transition hover:text-teal-700">
                  Data & AI
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {CURRENT_YEAR} SkillSwap. All rights reserved.</p>
          <p className="inline-flex items-center gap-1">
            Built with <Heart className="h-3.5 w-3.5 text-rose-500" /> for peer-to-peer learning
          </p>
        </div>
      </div>
    </footer>
  )
}
