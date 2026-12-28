import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowLeftRight,
  Loader2,
  MessageSquare,
  Send,
} from 'lucide-react'
import { api, getApiError } from '../lib/api'
import { formatRelativeTime, formatShortTime } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Avatar from '../components/Avatar'
import SwapModal from '../components/SwapModal'

export default function MessagesPage() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { user, socket, onlineUsers, refreshCounts } = useAuth()
  const { showToast } = useToast()

  const [conversations, setConversations] = useState([])
  const [activePartner, setActivePartner] = useState(null)
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [loadingConvos, setLoadingConvos] = useState(true)
  const [loadingThread, setLoadingThread] = useState(false)
  const [sending, setSending] = useState(false)
  const [partnerTyping, setPartnerTyping] = useState(false)
  const [swapOpen, setSwapOpen] = useState(false)

  const bottomRef = useRef(null)
  const typingTimerRef = useRef(null)

  const loadConversations = useCallback(async () => {
    try {
      const res = await api.get('/conversations')
      setConversations(res.data.conversations || [])
    } catch {
      // ignore
    } finally {
      setLoadingConvos(false)
    }
  }, [])

  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  useEffect(() => {
    if (!userId) {
      setActivePartner(null)
      setMessages([])
      return
    }
    let active = true
    setLoadingThread(true)
    setPartnerTyping(false)
    api
      .get(`/messages/${userId}`)
      .then((res) => {
        if (!active) return
        setActivePartner(res.data.partner)
        setMessages(res.data.messages || [])
        setConversations((prev) =>
          prev.map((c) =>
            c.partner.id === userId ? { ...c, unreadCount: 0 } : c,
          ),
        )
        refreshCounts()
      })
      .catch(() => {
        if (active) showToast('Could not open conversation.', 'error')
      })
      .finally(() => {
        if (active) setLoadingThread(false)
      })
    return () => {
      active = false
    }
  }, [userId, refreshCounts, showToast])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, partnerTyping])

  useEffect(() => {
    if (!socket) return
    const onNewMessage = (msg) => {
      const isCurrentThread =
        userId &&
        ((msg.senderId === userId && msg.recipientId === user?.id) ||
          (msg.senderId === user?.id && msg.recipientId === userId))

      if (isCurrentThread) {
        setMessages((prev) =>
          prev.some((m) => m.id === msg.id) ? prev : [...prev, msg],
        )
        setPartnerTyping(false)
        if (msg.senderId === userId) {
          api.get(`/messages/${userId}`).then(() => refreshCounts()).catch(() => {})
        }
      }
      loadConversations()
    }

    const onTyping = ({ fromUserId, isTyping }) => {
      if (fromUserId === userId) {
        setPartnerTyping(Boolean(isTyping))
      }
    }

    socket.on('message:new', onNewMessage)
    socket.on('message:typing', onTyping)
    return () => {
      socket.off('message:new', onNewMessage)
      socket.off('message:typing', onTyping)
    }
  }, [socket, userId, user?.id, loadConversations, refreshCounts])

  const handleDraftChange = (val) => {
    setDraft(val)
    if (socket && userId) {
      socket.emit('message:typing', { toUserId: userId, isTyping: val.length > 0 })
      clearTimeout(typingTimerRef.current)
      typingTimerRef.current = setTimeout(() => {
        socket.emit('message:typing', { toUserId: userId, isTyping: false })
      }, 1500)
    }
  }

  const handleSend = async (e) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text || !userId) return
    setSending(true)
    setDraft('')
    if (socket) {
      socket.emit('message:typing', { toUserId: userId, isTyping: false })
    }
    try {
      const res = await api.post(`/messages/${userId}`, { text })
      setMessages((prev) =>
        prev.some((m) => m.id === res.data.message.id)
          ? prev
          : [...prev, res.data.message],
      )
      loadConversations()
    } catch (err) {
      setDraft(text)
      showToast(getApiError(err), 'error')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="card-surface grid h-[calc(100vh-8.5rem)] min-h-[520px] overflow-hidden md:grid-cols-[320px_1fr]">
        {/* Sidebar */}
        <aside
          className={`flex flex-col border-r border-slate-200 bg-white ${
            userId ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="border-b border-slate-100 px-5 py-4">
            <h1 className="text-lg font-extrabold text-slate-900">Messages</h1>
            <p className="text-xs text-slate-500">Real-time chat with your swap partners</p>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loadingConvos ? (
              <div className="flex items-center justify-center py-12 text-xs text-slate-400">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading chats...
              </div>
            ) : conversations.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <MessageSquare className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm font-semibold text-slate-800">No messages yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Start a conversation from any member&apos;s profile.
                </p>
                <Link to="/explore" className="btn-secondary mt-4 !py-1.5 !text-xs">
                  Explore Members
                </Link>
              </div>
            ) : (
              conversations.map(({ partner, lastMessage, unreadCount }) => {
                const active = partner.id === userId
                const online = onlineUsers.has(partner.id) || partner.online
                return (
                  <button
                    key={partner.id}
                    type="button"
                    onClick={() => navigate(`/messages/${partner.id}`)}
                    className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition ${
                      active ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <Avatar user={partner} size="md" online={online} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {partner.name}
                        </p>
                        {lastMessage && (
                          <span className="shrink-0 text-[11px] text-slate-400">
                            {formatRelativeTime(lastMessage.createdAt)}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p className="truncate text-xs text-slate-500">
                          {lastMessage?.text || 'Say hello!'}
                        </p>
                        {unreadCount > 0 && (
                          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-700 px-1.5 text-[10px] font-bold text-white">
                            {unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </aside>

        {/* Thread Pane */}
        <section className={`flex flex-col bg-slate-50/60 ${!userId ? 'hidden md:flex' : 'flex'}`}>
          {!userId ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                <MessageSquare className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                Select a conversation
              </h2>
              <p className="mt-1 max-w-xs text-sm text-slate-500">
                Coordinate session times, share resources, and get to know your skill swap partner.
              </p>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => navigate('/messages')}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 md:hidden"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  {activePartner && (
                    <Link
                      to={`/users/${activePartner.id}`}
                      className="flex items-center gap-3 min-w-0"
                    >
                      <Avatar
                        user={activePartner}
                        size="sm"
                        online={onlineUsers.has(activePartner.id) || activePartner.online}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {activePartner.name}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {partnerTyping
                            ? 'Typing...'
                            : onlineUsers.has(activePartner.id) || activePartner.online
                              ? 'Online now'
                              : activePartner.headline}
                        </p>
                      </div>
                    </Link>
                  )}
                </div>

                {activePartner && (
                  <button
                    type="button"
                    onClick={() => setSwapOpen(true)}
                    className="btn-secondary !py-1.5 !text-xs"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5 text-teal-700" />
                    Propose Swap
                  </button>
                )}
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
                {loadingThread ? (
                  <div className="flex items-center justify-center py-12 text-xs text-slate-400">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Loading conversation...
                  </div>
                ) : messages.length === 0 ? (
                  <p className="py-12 text-center text-sm text-slate-500">
                    No messages yet—break the ice and say hello to{' '}
                    <strong>{activePartner?.name?.split(' ')[0]}</strong>!
                  </p>
                ) : (
                  <div className="space-y-3">
                    {messages.map((m) => {
                      const mine = m.senderId === user?.id
                      return (
                        <div
                          key={m.id}
                          className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                              mine
                                ? 'rounded-br-md bg-teal-700 text-white'
                                : 'rounded-bl-md border border-slate-200 bg-white text-slate-800'
                            }`}
                          >
                            <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
                            <p
                              className={`mt-1 text-[10px] ${
                                mine ? 'text-teal-100 text-right' : 'text-slate-400'
                              }`}
                            >
                              {formatShortTime(m.createdAt)}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                    {partnerTyping && (
                      <div className="flex justify-start">
                        <div className="rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-2 text-xs text-slate-500">
                          {activePartner?.name?.split(' ')[0]} is typing...
                        </div>
                      </div>
                    )}
                    <div ref={bottomRef} />
                  </div>
                )}
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 border-t border-slate-200 bg-white p-3 sm:px-6"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => handleDraftChange(e.target.value)}
                  placeholder={`Message ${activePartner?.name?.split(' ')[0] || 'your partner'}...`}
                  className="input-field flex-1"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="btn-primary !px-4"
                  aria-label="Send message"
                >
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>

      {swapOpen && activePartner && (
        <SwapModal peer={activePartner} onClose={() => setSwapOpen(false)} />
      )}
    </div>
  )
}
