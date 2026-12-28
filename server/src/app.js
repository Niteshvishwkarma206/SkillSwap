import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import { Server as SocketIOServer } from 'socket.io'
import { Store, genId, CATEGORIES } from './store.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist')
import {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  authRequired,
  authOptional,
} from './auth.js'

const AVATAR_COLORS = [
  '#0f766e',
  '#0369a1',
  '#1d4ed8',
  '#be123c',
  '#b45309',
  '#047857',
  '#7c3aed',
  '#c2410c',
]

export function createApp({ dbPath, seedDemo, databaseUrl } = {}) {
  const store = new Store(dbPath, {
    seedDemo,
    databaseUrl,
    dbPath: Boolean(dbPath),
  })
  const app = express()
  const server = http.createServer(app)

  const allowedOrigins = process.env.CLIENT_ORIGIN
    ? process.env.CLIENT_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
    : null
  const corsOrigin = allowedOrigins?.length ? allowedOrigins : true

  const io = new SocketIOServer(server, {
    cors: {
      origin: corsOrigin,
      credentials: true,
    },
  })

  // userId -> Set<socketId>
  const onlineUsers = new Map()

  const broadcastPresence = () => {
    io.emit('presence:update', Array.from(onlineUsers.keys()))
  }

  const emitToUser = (userId, event, payload) => {
    const sockets = onlineUsers.get(userId)
    if (!sockets) return
    for (const sid of sockets) {
      io.to(sid).emit(event, payload)
    }
  }

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token
    const payload = verifyToken(token)
    if (payload?.sub && store.getUserById(payload.sub)) {
      socket.userId = payload.sub
      return next()
    }
    return next(new Error('Unauthorized'))
  })

  io.on('connection', (socket) => {
    const uid = socket.userId
    if (!onlineUsers.has(uid)) onlineUsers.set(uid, new Set())
    onlineUsers.get(uid).add(socket.id)
    broadcastPresence()

    socket.on('message:typing', ({ toUserId, isTyping }) => {
      if (toUserId) {
        emitToUser(toUserId, 'message:typing', {
          fromUserId: uid,
          isTyping: Boolean(isTyping),
        })
      }
    })

    socket.on('disconnect', () => {
      const set = onlineUsers.get(uid)
      if (set) {
        set.delete(socket.id)
        if (set.size === 0) onlineUsers.delete(uid)
      }
      broadcastPresence()
    })
  })

  app.use(cors({ origin: corsOrigin, credentials: true }))
  app.use(express.json({ limit: '1mb' }))

  // --- Health & Meta ---
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      mode: process.env.NODE_ENV || 'development',
      storage: store.mode,
      usersCount: store.data.users.length,
      timestamp: new Date().toISOString(),
    })
  })

  app.get('/api/categories', (_req, res) => {
    res.json({ categories: CATEGORIES })
  })

  app.get('/api/stats', authOptional, (req, res) => {
    const viewer = req.userId ? store.getUserById(req.userId) : null
    const categoryCounts = {}
    for (const c of CATEGORIES) categoryCounts[c] = 0
    let totalSkills = 0
    for (const u of store.data.users) {
      for (const s of u.skillsOffered || []) {
        totalSkills += 1
        if (categoryCounts[s.category] !== undefined) {
          categoryCounts[s.category] += 1
        }
      }
    }
    const totalReviews = store.data.reviews.length
    const avgRating =
      totalReviews > 0
        ? Number(
            (
              store.data.reviews.reduce((a, r) => a + r.rating, 0) / totalReviews
            ).toFixed(1),
          )
        : 0

    const completedSwaps = store.data.swaps.filter((s) => s.status === 'completed').length

    const featured = store.data.users
      .map((u) => store.formatUser(u, viewer))
      .sort((a, b) => b.avgRating - a.avgRating || b.completedSwaps - a.completedSwaps)
      .slice(0, 6)

    const testimonials = store.data.reviews
      .filter((r) => r.rating === 5 && r.comment)
      .slice(0, 3)
      .map((r) => {
        const reviewer = store.getUserById(r.reviewerId)
        const reviewee = store.getUserById(r.revieweeId)
        const swap = store.data.swaps.find((s) => s.id === r.swapId)
        return {
          id: r.id,
          rating: r.rating,
          comment: r.comment,
          reviewerName: reviewer?.name || 'SkillSwap Member',
          reviewerHeadline: reviewer?.headline || '',
          reviewerColor: reviewer?.avatarColor || '#0f766e',
          revieweeName: reviewee?.name || 'Peer',
          swapSummary: swap ? `${swap.offeredSkill} ↔ ${swap.requestedSkill}` : '',
        }
      })

    res.json({
      stats: {
        activeMembers: store.data.users.length,
        skillsListed: totalSkills,
        completedSwaps,
        avgRating,
      },
      categoryCounts,
      featured,
      testimonials,
    })
  })

  // --- Auth ---
  app.post('/api/auth/register', (req, res) => {
    const {
      name,
      email,
      password,
      headline = '',
      location = 'Remote',
      format = 'Online',
      skillsOffered = [],
      skillsWanted = [],
    } = req.body || {}

    const cleanName = String(name || '').trim()
    const cleanEmail = String(email || '').trim().toLowerCase()
    const cleanPassword = String(password || '')

    if (cleanName.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' })
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' })
    }
    if (cleanPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' })
    }
    if (store.getUserByEmail(cleanEmail)) {
      return res.status(409).json({ error: 'An account with this email already exists.' })
    }

    const userId = genId('u')
    const color = AVATAR_COLORS[store.data.users.length % AVATAR_COLORS.length]

    const normOffered = Array.isArray(skillsOffered)
      ? skillsOffered
          .filter((s) => s && String(s.name || '').trim())
          .map((s) => ({
            id: genId('so'),
            name: String(s.name).trim(),
            category: CATEGORIES.includes(s.category) ? s.category : 'Programming',
            level: ['Beginner', 'Intermediate', 'Advanced'].includes(s.level)
              ? s.level
              : 'Intermediate',
            description: String(s.description || '').trim(),
          }))
      : []

    const normWanted = Array.isArray(skillsWanted)
      ? skillsWanted
          .filter((s) => s && String(s.name || '').trim())
          .map((s) => ({
            id: genId('sw'),
            name: String(s.name).trim(),
            category: CATEGORIES.includes(s.category) ? s.category : 'Design',
            level: ['Beginner', 'Intermediate', 'Advanced'].includes(s.level)
              ? s.level
              : 'Beginner',
          }))
      : []

    const newUser = {
      id: userId,
      name: cleanName,
      email: cleanEmail,
      passwordHash: hashPassword(cleanPassword),
      headline: String(headline).trim() || 'SkillSwap Learner & Mentor',
      bio: '',
      location: String(location).trim() || 'Remote',
      timezone: 'UTC',
      format: ['Online', 'In-Person', 'Hybrid'].includes(format) ? format : 'Online',
      availability: ['Flexible evenings'],
      avatarColor: color,
      avatarUrl: '',
      credits: 0,
      verified: false,
      joinedAt: new Date().toISOString(),
      skillsOffered: normOffered,
      skillsWanted: normWanted,
    }

    store.data.users.push(newUser)
    store.addCreditTransaction({
      userId: newUser.id,
      amount: 5,
      type: 'bonus',
      description: 'Welcome starter credits for joining SkillSwap',
    })
    store.addNotification({
      userId: newUser.id,
      type: 'system',
      title: 'Welcome to SkillSwap!',
      body: 'You received 5 starter credits. Browse matches to propose your first skill swap.',
      link: '/matches',
    })
    store.save()

    const token = signToken({ sub: newUser.id })
    res.status(201).json({
      token,
      user: store.formatUser(newUser, null, true),
    })
  })

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body || {}
    const user = store.getUserByEmail(email)
    if (!user || !verifyPassword(String(password || ''), user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' })
    }
    const token = signToken({ sub: user.id })
    res.json({
      token,
      user: store.formatUser(user, null, true),
    })
  })

  app.get('/api/auth/me', authRequired, (req, res) => {
    const user = store.getUserById(req.userId)
    if (!user) return res.status(404).json({ error: 'User not found.' })
    res.json({ user: store.formatUser(user, null, true) })
  })

  // --- Profile & Skills CRUD ---
  app.patch('/api/users/me', authRequired, (req, res) => {
    const user = store.getUserById(req.userId)
    if (!user) return res.status(404).json({ error: 'User not found.' })

    const allowed = [
      'name',
      'headline',
      'bio',
      'location',
      'timezone',
      'format',
      'availability',
      'avatarColor',
      'avatarUrl',
    ]
    for (const key of allowed) {
      if (req.body[key] === undefined) continue
      if (key === 'name') {
        const clean = String(req.body.name).trim()
        if (clean.length < 2) {
          return res.status(400).json({ error: 'Name must be at least 2 characters.' })
        }
        user.name = clean
      } else if (key === 'format') {
        if (['Online', 'In-Person', 'Hybrid'].includes(req.body.format)) {
          user.format = req.body.format
        }
      } else if (key === 'availability') {
        user.availability = Array.isArray(req.body.availability)
          ? req.body.availability.map((v) => String(v).trim()).filter(Boolean)
          : String(req.body.availability)
              .split(',')
              .map((v) => v.trim())
              .filter(Boolean)
      } else {
        user[key] = String(req.body[key]).trim()
      }
    }

    store.save()
    res.json({ user: store.formatUser(user, null, true) })
  })

  app.post('/api/users/me/skills/offered', authRequired, (req, res) => {
    const user = store.getUserById(req.userId)
    if (!user) return res.status(404).json({ error: 'User not found.' })
    const name = String(req.body?.name || '').trim()
    if (!name) return res.status(400).json({ error: 'Skill name is required.' })

    const skill = {
      id: genId('so'),
      name,
      category: CATEGORIES.includes(req.body.category) ? req.body.category : 'Programming',
      level: ['Beginner', 'Intermediate', 'Advanced'].includes(req.body.level)
        ? req.body.level
        : 'Intermediate',
      description: String(req.body.description || '').trim(),
    }
    user.skillsOffered.push(skill)
    store.save()
    res.status(201).json({ skill, user: store.formatUser(user, null, true) })
  })

  app.put('/api/users/me/skills/offered/:skillId', authRequired, (req, res) => {
    const user = store.getUserById(req.userId)
    if (!user) return res.status(404).json({ error: 'User not found.' })
    const skill = user.skillsOffered.find((s) => s.id === req.params.skillId)
    if (!skill) return res.status(404).json({ error: 'Skill not found.' })

    if (req.body.name !== undefined) {
      const clean = String(req.body.name).trim()
      if (!clean) return res.status(400).json({ error: 'Skill name is required.' })
      skill.name = clean
    }
    if (CATEGORIES.includes(req.body.category)) skill.category = req.body.category
    if (['Beginner', 'Intermediate', 'Advanced'].includes(req.body.level)) {
      skill.level = req.body.level
    }
    if (req.body.description !== undefined) {
      skill.description = String(req.body.description).trim()
    }
    store.save()
    res.json({ skill, user: store.formatUser(user, null, true) })
  })

  app.delete('/api/users/me/skills/offered/:skillId', authRequired, (req, res) => {
    const user = store.getUserById(req.userId)
    if (!user) return res.status(404).json({ error: 'User not found.' })
    const before = user.skillsOffered.length
    user.skillsOffered = user.skillsOffered.filter((s) => s.id !== req.params.skillId)
    if (user.skillsOffered.length === before) {
      return res.status(404).json({ error: 'Skill not found.' })
    }
    store.save()
    res.json({ user: store.formatUser(user, null, true) })
  })

  app.post('/api/users/me/skills/wanted', authRequired, (req, res) => {
    const user = store.getUserById(req.userId)
    if (!user) return res.status(404).json({ error: 'User not found.' })
    const name = String(req.body?.name || '').trim()
    if (!name) return res.status(400).json({ error: 'Skill name is required.' })

    const skill = {
      id: genId('sw'),
      name,
      category: CATEGORIES.includes(req.body.category) ? req.body.category : 'Design',
      level: ['Beginner', 'Intermediate', 'Advanced'].includes(req.body.level)
        ? req.body.level
        : 'Beginner',
    }
    user.skillsWanted.push(skill)
    store.save()
    res.status(201).json({ skill, user: store.formatUser(user, null, true) })
  })

  app.delete('/api/users/me/skills/wanted/:skillId', authRequired, (req, res) => {
    const user = store.getUserById(req.userId)
    if (!user) return res.status(404).json({ error: 'User not found.' })
    const before = user.skillsWanted.length
    user.skillsWanted = user.skillsWanted.filter((s) => s.id !== req.params.skillId)
    if (user.skillsWanted.length === before) {
      return res.status(404).json({ error: 'Skill not found.' })
    }
    store.save()
    res.json({ user: store.formatUser(user, null, true) })
  })

  // --- Explore & Matches ---
  app.get('/api/users', authOptional, (req, res) => {
    const viewer = req.userId ? store.getUserById(req.userId) : null
    const q = String(req.query.q || '').trim().toLowerCase()
    const category = String(req.query.category || '').trim()
    const level = String(req.query.level || '').trim()
    const format = String(req.query.format || '').trim()
    const sort = String(req.query.sort || (viewer ? 'match' : 'rating')).trim()

    let results = store.data.users
      .filter((u) => !viewer || u.id !== viewer.id)
      .filter((u) => {
        if (q) {
          const hay = [
            u.name,
            u.headline,
            u.bio,
            u.location,
            ...(u.skillsOffered || []).map((s) => `${s.name} ${s.category} ${s.description || ''}`),
            ...(u.skillsWanted || []).map((s) => `${s.name} ${s.category}`),
          ]
            .join(' ')
            .toLowerCase()
          if (!hay.includes(q)) return false
        }
        if (category && category !== 'All') {
          const hasCategory = (u.skillsOffered || []).some((s) => s.category === category)
          if (!hasCategory) return false
        }
        if (level && level !== 'All') {
          const hasLevel = (u.skillsOffered || []).some((s) => s.level === level)
          if (!hasLevel) return false
        }
        if (format && format !== 'All') {
          if (u.format !== format && u.format !== 'Hybrid') return false
        }
        return true
      })
      .map((u) => ({
        ...store.formatUser(u, viewer),
        online: onlineUsers.has(u.id),
      }))

    if (sort === 'match' && viewer) {
      results.sort(
        (a, b) =>
          (b.match?.score || 0) - (a.match?.score || 0) ||
          b.avgRating - a.avgRating,
      )
    } else if (sort === 'swaps') {
      results.sort((a, b) => b.completedSwaps - a.completedSwaps || b.avgRating - a.avgRating)
    } else if (sort === 'newest') {
      results.sort((a, b) => new Date(b.joinedAt) - new Date(a.joinedAt))
    } else {
      results.sort((a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount)
    }

    res.json({ users: results, total: results.length })
  })

  app.get('/api/matches', authRequired, (req, res) => {
    const viewer = store.getUserById(req.userId)
    if (!viewer) return res.status(404).json({ error: 'User not found.' })

    const matches = store.data.users
      .filter((u) => u.id !== viewer.id)
      .map((u) => ({
        ...store.formatUser(u, viewer),
        online: onlineUsers.has(u.id),
      }))
      .filter((u) => (u.match?.score || 0) > 0)
      .sort((a, b) => b.match.score - a.match.score || b.avgRating - a.avgRating)

    res.json({
      mutual: matches.filter((m) => m.match.isMutual),
      partial: matches.filter((m) => !m.match.isMutual),
      total: matches.length,
    })
  })

  app.get('/api/users/:id', authOptional, (req, res) => {
    const target = store.getUserById(req.params.id)
    if (!target) return res.status(404).json({ error: 'User not found.' })
    const viewer = req.userId ? store.getUserById(req.userId) : null
    const reviews = store.data.reviews
      .filter((r) => r.revieweeId === target.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((r) => {
        const reviewer = store.getUserById(r.reviewerId)
        const swap = store.data.swaps.find((s) => s.id === r.swapId)
        return {
          ...r,
          reviewer: reviewer
            ? {
                id: reviewer.id,
                name: reviewer.name,
                avatarColor: reviewer.avatarColor,
                avatarUrl: reviewer.avatarUrl,
                headline: reviewer.headline,
              }
            : null,
          swapSummary: swap ? `${swap.offeredSkill} ↔ ${swap.requestedSkill}` : '',
        }
      })

    res.json({
      user: {
        ...store.formatUser(target, viewer, viewer?.id === target.id),
        online: onlineUsers.has(target.id),
      },
      reviews,
    })
  })

  // --- Swaps ---
  const enrichSwap = (swap, viewerId) => {
    const requester = store.getUserById(swap.requesterId)
    const recipient = store.getUserById(swap.recipientId)
    const partnerId = swap.requesterId === viewerId ? swap.recipientId : swap.requesterId
    const partner = store.getUserById(partnerId)
    const myReview = store.data.reviews.find(
      (r) => r.swapId === swap.id && r.reviewerId === viewerId,
    )
    const partnerReview = store.data.reviews.find(
      (r) => r.swapId === swap.id && r.reviewerId === partnerId,
    )
    return {
      ...swap,
      role: swap.requesterId === viewerId ? 'requester' : 'recipient',
      requester: requester ? store.formatUser(requester) : null,
      recipient: recipient ? store.formatUser(recipient) : null,
      partner: partner ? store.formatUser(partner) : null,
      myReview: myReview || null,
      partnerReview: partnerReview || null,
    }
  }

  app.get('/api/swaps', authRequired, (req, res) => {
    const uid = req.userId
    const swaps = store.data.swaps
      .filter((s) => s.requesterId === uid || s.recipientId === uid)
      .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))
      .map((s) => enrichSwap(s, uid))
    res.json({ swaps })
  })

  app.post('/api/swaps', authRequired, (req, res) => {
    const requester = store.getUserById(req.userId)
    const {
      recipientId,
      offeredSkill,
      requestedSkill,
      format = 'Online',
      durationMinutes = 60,
      scheduledFor = '',
      note = '',
    } = req.body || {}

    if (!recipientId || recipientId === req.userId) {
      return res.status(400).json({ error: 'Please select a valid swap partner.' })
    }
    const recipient = store.getUserById(recipientId)
    if (!recipient) return res.status(404).json({ error: 'Recipient not found.' })
    if (!String(offeredSkill || '').trim() || !String(requestedSkill || '').trim()) {
      return res.status(400).json({ error: 'Both offered and requested skills are required.' })
    }

    const now = new Date().toISOString()
    const swap = {
      id: genId('swap'),
      requesterId: requester.id,
      recipientId: recipient.id,
      offeredSkill: String(offeredSkill).trim(),
      requestedSkill: String(requestedSkill).trim(),
      format: ['Online', 'In-Person', 'Hybrid'].includes(format) ? format : 'Online',
      durationMinutes: [30, 45, 60, 90, 120].includes(Number(durationMinutes))
        ? Number(durationMinutes)
        : 60,
      scheduledFor: scheduledFor || new Date(Date.now() + 3 * 86400000).toISOString(),
      note: String(note).trim(),
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    }
    store.data.swaps.unshift(swap)

    const notif = store.addNotification({
      userId: recipient.id,
      type: 'swap_request',
      title: `New swap request from ${requester.name}`,
      body: `${requester.name} offered ${swap.offeredSkill} in exchange for ${swap.requestedSkill}.`,
      link: '/dashboard',
    })

    if (swap.note) {
      const msg = {
        id: genId('msg'),
        senderId: requester.id,
        recipientId: recipient.id,
        text: `Swap proposal (${swap.offeredSkill} ↔ ${swap.requestedSkill}): ${swap.note}`,
        read: false,
        createdAt: now,
      }
      store.data.messages.push(msg)
      emitToUser(recipient.id, 'message:new', msg)
    }

    store.save()
    emitToUser(recipient.id, 'notification:new', notif)
    emitToUser(recipient.id, 'swap:updated', enrichSwap(swap, recipient.id))

    res.status(201).json({ swap: enrichSwap(swap, requester.id) })
  })

  app.patch('/api/swaps/:id', authRequired, (req, res) => {
    const swap = store.data.swaps.find((s) => s.id === req.params.id)
    if (!swap) return res.status(404).json({ error: 'Swap not found.' })
    const uid = req.userId
    if (swap.requesterId !== uid && swap.recipientId !== uid) {
      return res.status(403).json({ error: 'Not authorized to update this swap.' })
    }

    const { status, scheduledFor, note } = req.body || {}
    const actor = store.getUserById(uid)
    const partnerId = swap.requesterId === uid ? swap.recipientId : swap.requesterId

    if (scheduledFor) {
      swap.scheduledFor = String(scheduledFor)
    }
    if (note !== undefined) {
      swap.note = String(note).trim()
    }

    if (status && status !== swap.status) {
      const allowedTransitions = {
        pending: ['accepted', 'declined', 'cancelled'],
        accepted: ['completed', 'cancelled'],
        declined: [],
        cancelled: [],
        completed: [],
      }
      if (!allowedTransitions[swap.status]?.includes(status)) {
        return res.status(400).json({ error: `Cannot change swap from ${swap.status} to ${status}.` })
      }
      if (status === 'accepted' || status === 'declined') {
        if (swap.recipientId !== uid) {
          return res.status(403).json({ error: 'Only the recipient can accept or decline this request.' })
        }
      }
      swap.status = status
      if (status === 'completed') {
        swap.completedAt = new Date().toISOString()
        store.addCreditTransaction({
          userId: swap.requesterId,
          amount: 1,
          type: 'earned',
          description: `Completed swap: taught ${swap.offeredSkill}`,
        })
        store.addCreditTransaction({
          userId: swap.recipientId,
          amount: 1,
          type: 'earned',
          description: `Completed swap: taught ${swap.requestedSkill}`,
        })
      }

      const titleMap = {
        accepted: `${actor.name} accepted your swap`,
        declined: `${actor.name} declined your swap`,
        cancelled: `${actor.name} cancelled the swap`,
        completed: `${actor.name} marked your swap complete`,
      }
      const notif = store.addNotification({
        userId: partnerId,
        type: `swap_${status}`,
        title: titleMap[status] || `Swap updated by ${actor.name}`,
        body:
          status === 'completed'
            ? `You earned +1 skill credit! Leave a review for ${actor.name}.`
            : `${swap.offeredSkill} ↔ ${swap.requestedSkill}`,
        link: '/dashboard',
      })
      emitToUser(partnerId, 'notification:new', notif)
    }

    swap.updatedAt = new Date().toISOString()
    store.save()

    emitToUser(partnerId, 'swap:updated', enrichSwap(swap, partnerId))
    res.json({ swap: enrichSwap(swap, uid) })
  })

  app.post('/api/swaps/:id/review', authRequired, (req, res) => {
    const swap = store.data.swaps.find((s) => s.id === req.params.id)
    if (!swap) return res.status(404).json({ error: 'Swap not found.' })
    if (swap.status !== 'completed') {
      return res.status(400).json({ error: 'You can only review a completed swap.' })
    }
    const uid = req.userId
    if (swap.requesterId !== uid && swap.recipientId !== uid) {
      return res.status(403).json({ error: 'Not authorized to review this swap.' })
    }
    const existing = store.data.reviews.find(
      (r) => r.swapId === swap.id && r.reviewerId === uid,
    )
    if (existing) {
      return res.status(409).json({ error: 'You already reviewed this swap.' })
    }

    const rating = Number(req.body?.rating)
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' })
    }
    const comment = String(req.body?.comment || '').trim()
    const revieweeId = swap.requesterId === uid ? swap.recipientId : swap.requesterId
    const reviewer = store.getUserById(uid)

    const review = {
      id: genId('rev'),
      swapId: swap.id,
      reviewerId: uid,
      revieweeId,
      rating,
      comment,
      createdAt: new Date().toISOString(),
    }
    store.data.reviews.unshift(review)

    const notif = store.addNotification({
      userId: revieweeId,
      type: 'review',
      title: `${reviewer.name} left you a ${rating}-star review`,
      body: comment || 'Thanks for a great skill swap!',
      link: `/users/${revieweeId}`,
    })
    store.save()
    emitToUser(revieweeId, 'notification:new', notif)

    res.status(201).json({ review, swap: enrichSwap(swap, uid) })
  })

  // --- Messaging ---
  app.get('/api/conversations', authRequired, (req, res) => {
    const uid = req.userId
    const partnerIds = new Set()
    for (const m of store.data.messages) {
      if (m.senderId === uid) partnerIds.add(m.recipientId)
      else if (m.recipientId === uid) partnerIds.add(m.senderId)
    }

    const conversations = Array.from(partnerIds)
      .map((pid) => {
        const partner = store.getUserById(pid)
        if (!partner) return null
        const thread = store.data.messages
          .filter(
            (m) =>
              (m.senderId === uid && m.recipientId === pid) ||
              (m.senderId === pid && m.recipientId === uid),
          )
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        const unreadCount = thread.filter(
          (m) => m.recipientId === uid && !m.read,
        ).length
        return {
          partner: {
            ...store.formatUser(partner),
            online: onlineUsers.has(partner.id),
          },
          lastMessage: thread[0] || null,
          unreadCount,
        }
      })
      .filter(Boolean)
      .sort(
        (a, b) =>
          new Date(b.lastMessage?.createdAt || 0) -
          new Date(a.lastMessage?.createdAt || 0),
      )

    res.json({ conversations })
  })

  app.get('/api/messages/:partnerId', authRequired, (req, res) => {
    const uid = req.userId
    const pid = req.params.partnerId
    const partner = store.getUserById(pid)
    if (!partner) return res.status(404).json({ error: 'User not found.' })

    let changed = false
    const messages = store.data.messages
      .filter(
        (m) =>
          (m.senderId === uid && m.recipientId === pid) ||
          (m.senderId === pid && m.recipientId === uid),
      )
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))

    for (const m of messages) {
      if (m.recipientId === uid && !m.read) {
        m.read = true
        changed = true
      }
    }
    if (changed) store.save()

    res.json({
      partner: {
        ...store.formatUser(partner),
        online: onlineUsers.has(partner.id),
      },
      messages,
    })
  })

  app.post('/api/messages/:partnerId', authRequired, (req, res) => {
    const uid = req.userId
    const pid = req.params.partnerId
    const partner = store.getUserById(pid)
    if (!partner) return res.status(404).json({ error: 'Recipient not found.' })
    if (pid === uid) return res.status(400).json({ error: 'Cannot message yourself.' })
    const text = String(req.body?.text || '').trim()
    if (!text) return res.status(400).json({ error: 'Message text cannot be empty.' })

    const sender = store.getUserById(uid)
    const msg = {
      id: genId('msg'),
      senderId: uid,
      recipientId: pid,
      text,
      read: false,
      createdAt: new Date().toISOString(),
    }
    store.data.messages.push(msg)

    const notif = store.addNotification({
      userId: pid,
      type: 'message',
      title: `${sender.name} sent you a message`,
      body: text.length > 90 ? `${text.slice(0, 87)}...` : text,
      link: `/messages/${uid}`,
    })
    store.save()

    emitToUser(pid, 'message:new', msg)
    emitToUser(uid, 'message:new', msg)
    emitToUser(pid, 'notification:new', notif)

    res.status(201).json({ message: msg })
  })

  // --- Notifications & Credits ---
  app.get('/api/notifications', authRequired, (req, res) => {
    const notifications = store.data.notifications
      .filter((n) => n.userId === req.userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    const unreadCount = notifications.filter((n) => !n.read).length
    res.json({ notifications, unreadCount })
  })

  app.patch('/api/notifications/:id/read', authRequired, (req, res) => {
    const notif = store.data.notifications.find(
      (n) => n.id === req.params.id && n.userId === req.userId,
    )
    if (!notif) return res.status(404).json({ error: 'Notification not found.' })
    notif.read = true
    store.save()
    res.json({ notification: notif })
  })

  app.post('/api/notifications/read-all', authRequired, (req, res) => {
    for (const n of store.data.notifications) {
      if (n.userId === req.userId) n.read = true
    }
    store.save()
    res.json({ ok: true })
  })

  app.get('/api/credits', authRequired, (req, res) => {
    const user = store.getUserById(req.userId)
    const transactions = store.data.creditTransactions
      .filter((t) => t.userId === req.userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    res.json({
      balance: user?.credits ?? 0,
      transactions,
    })
  })

  // Error fallback for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' })
  })

  // Serve built React frontend in production (single-service deploy)
  if (fs.existsSync(CLIENT_DIST)) {
    app.use(express.static(CLIENT_DIST))
    app.use((req, res, next) => {
      if (
        req.method === 'GET' &&
        !req.path.startsWith('/api') &&
        !req.path.startsWith('/socket.io')
      ) {
        return res.sendFile(path.join(CLIENT_DIST, 'index.html'))
      }
      return next()
    })
  }

  return { app, server, io, store }
}
