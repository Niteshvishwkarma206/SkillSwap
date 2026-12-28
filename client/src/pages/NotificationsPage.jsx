import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { formatRelativeTime } from '../lib/format'

export default function NotificationsPage() {
  const {
    notifications,
    unreadNotifications,
    markAllNotificationsRead,
    markNotificationRead,
  } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {unreadNotifications > 0
              ? `You have ${unreadNotifications} unread alert${unreadNotifications === 1 ? '' : 's'}.`
              : 'You are completely caught up.'}
          </p>
        </div>
        {unreadNotifications > 0 && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="btn-secondary"
          >
            <CheckCheck className="h-4 w-4 text-teal-700" />
            Mark all read
          </button>
        )}
      </div>

      <div className="card-surface mt-6 overflow-hidden divide-y divide-slate-100">
        {notifications.length === 0 ? (
          <div className="py-16 text-center">
            <Bell className="mx-auto h-9 w-9 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">No notifications yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Swap requests, messages, and reviews will appear here.
            </p>
          </div>
        ) : (
          notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                if (!n.read) markNotificationRead(n.id)
                if (n.link) navigate(n.link)
              }}
              className={`flex w-full items-start gap-3 px-5 py-4 text-left transition hover:bg-slate-50 ${
                !n.read ? 'bg-teal-50/40' : ''
              }`}
            >
              <span
                className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                  !n.read ? 'bg-teal-600' : 'bg-transparent'
                }`}
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900">{n.title}</p>
                <p className="mt-0.5 text-sm text-slate-600">{n.body}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {formatRelativeTime(n.createdAt)}
                </p>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  )
}
