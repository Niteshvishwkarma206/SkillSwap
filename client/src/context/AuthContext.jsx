import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { io } from 'socket.io-client'
import { api, getStoredToken, setStoredToken } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [socket, setSocket] = useState(null)
  const [onlineUsers, setOnlineUsers] = useState(() => new Set())
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const [unreadMessages, setUnreadMessages] = useState(0)
  const [notifications, setNotifications] = useState([])
  const socketRef = useRef(null)

  const refreshCounts = useCallback(async () => {
    if (!getStoredToken()) return
    try {
      const [notifRes, convRes] = await Promise.all([
        api.get('/notifications'),
        api.get('/conversations'),
      ])
      setNotifications(notifRes.data.notifications || [])
      setUnreadNotifications(notifRes.data.unreadCount || 0)
      const totalUnreadMsgs = (convRes.data.conversations || []).reduce(
        (sum, c) => sum + (c.unreadCount || 0),
        0,
      )
      setUnreadMessages(totalUnreadMsgs)
    } catch {
      // Ignore transient refresh failures
    }
  }, [])

  const refreshUser = useCallback(async () => {
    const token = getStoredToken()
    if (!token) {
      setUser(null)
      setLoading(false)
      return null
    }
    try {
      const res = await api.get('/auth/me')
      setUser(res.data.user)
      await refreshCounts()
      return res.data.user
    } catch {
      setStoredToken(null)
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [refreshCounts])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  const userId = user?.id

  useEffect(() => {
    const token = getStoredToken()
    if (!userId || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
        setSocket(null)
      }
      setOnlineUsers(new Set())
      return
    }

    const socketUrl = import.meta.env.VITE_SOCKET_URL || undefined
    const s = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
    })
    socketRef.current = s
    setSocket(s)

    s.on('presence:update', (ids) => {
      setOnlineUsers(new Set(ids || []))
    })

    s.on('notification:new', (notif) => {
      setNotifications((prev) => [notif, ...prev])
      setUnreadNotifications((c) => c + 1)
    })

    s.on('message:new', (msg) => {
      if (msg.recipientId === userId) {
        setUnreadMessages((c) => c + 1)
      }
    })

    return () => {
      s.disconnect()
      if (socketRef.current === s) socketRef.current = null
      setSocket(null)
    }
  }, [userId])

  const login = useCallback(
    async (email, password) => {
      const res = await api.post('/auth/login', { email, password })
      setStoredToken(res.data.token)
      setUser(res.data.user)
      await refreshCounts()
      return res.data.user
    },
    [refreshCounts],
  )

  const register = useCallback(
    async (payload) => {
      const res = await api.post('/auth/register', payload)
      setStoredToken(res.data.token)
      setUser(res.data.user)
      await refreshCounts()
      return res.data.user
    },
    [refreshCounts],
  )

  const logout = useCallback(() => {
    setStoredToken(null)
    setUser(null)
    setNotifications([])
    setUnreadNotifications(0)
    setUnreadMessages(0)
    if (socketRef.current) {
      socketRef.current.disconnect()
      socketRef.current = null
      setSocket(null)
    }
  }, [])

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await api.post('/notifications/read-all')
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
      setUnreadNotifications(0)
    } catch {
      // ignore
    }
  }, [])

  const markNotificationRead = useCallback(async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`)
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
      )
      setUnreadNotifications((c) => Math.max(0, c - 1))
    } catch {
      // ignore
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        socket,
        onlineUsers,
        notifications,
        unreadNotifications,
        unreadMessages,
        refreshUser,
        refreshCounts,
        login,
        register,
        logout,
        markAllNotificationsRead,
        markNotificationRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
