import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { createSeedData, CATEGORIES } from './seed.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DEFAULT_DB_PATH = path.resolve(__dirname, '../data/db.json')

export { CATEGORIES }

export function genId(prefix = 'id') {
  return `${prefix}-${crypto.randomBytes(6).toString('hex')}`
}

export function createEmptyData() {
  return {
    users: [],
    swaps: [],
    reviews: [],
    messages: [],
    notifications: [],
    creditTransactions: [],
  }
}

export class Store {
  constructor(dbPath = process.env.DB_PATH || DEFAULT_DB_PATH, options = {}) {
    this.dbPath = dbPath
    this.seedDemo =
      options.seedDemo !== undefined
        ? Boolean(options.seedDemo)
        : process.env.SEED_DEMO === 'true' ||
          (process.env.NODE_ENV !== 'production' && process.env.SEED_DEMO !== 'false')
    this.data = this._load()
  }

  _load() {
    if (fs.existsSync(this.dbPath)) {
      try {
        const raw = fs.readFileSync(this.dbPath, 'utf8')
        const parsed = JSON.parse(raw)
        if (parsed && Array.isArray(parsed.users)) return parsed
      } catch {
        // Fall through to initialize fresh store if file is unreadable
      }
    }
    const initial = this.seedDemo ? createSeedData() : createEmptyData()
    this._save(initial)
    return initial
  }

  _save(data = this.data) {
    const dir = path.dirname(this.dbPath)
    fs.mkdirSync(dir, { recursive: true })
    const tmp = `${this.dbPath}.tmp`
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8')
    fs.renameSync(tmp, this.dbPath)
  }

  save() {
    this._save(this.data)
  }

  getUserById(id) {
    return this.data.users.find((u) => u.id === id) || null
  }

  getUserByEmail(email) {
    const normalized = String(email || '').trim().toLowerCase()
    return this.data.users.find((u) => u.email.toLowerCase() === normalized) || null
  }

  computeRating(userId) {
    const revs = this.data.reviews.filter((r) => r.revieweeId === userId)
    if (revs.length === 0) return { avgRating: 0, reviewCount: 0 }
    const sum = revs.reduce((acc, r) => acc + r.rating, 0)
    return {
      avgRating: Number((sum / revs.length).toFixed(1)),
      reviewCount: revs.length,
    }
  }

  computeCompletedSwaps(userId) {
    return this.data.swaps.filter(
      (s) =>
        s.status === 'completed' &&
        (s.requesterId === userId || s.recipientId === userId),
    ).length
  }

  computeMatch(viewer, target) {
    if (!viewer || !target || viewer.id === target.id) {
      return { score: 0, isMutual: false, theyTeachYouWant: [], youTeachTheyWant: [] }
    }
    const norm = (s) => s.trim().toLowerCase()
    const viewerWants = new Set((viewer.skillsWanted || []).map((s) => norm(s.name)))
    const viewerOffers = new Set((viewer.skillsOffered || []).map((s) => norm(s.name)))

    const theyTeachYouWant = (target.skillsOffered || [])
      .filter((s) => viewerWants.has(norm(s.name)))
      .map((s) => s.name)
    const youTeachTheyWant = (target.skillsWanted || [])
      .filter((s) => viewerOffers.has(norm(s.name)))
      .map((s) => s.name)

    const isMutual = theyTeachYouWant.length > 0 && youTeachTheyWant.length > 0
    let score = theyTeachYouWant.length * 32 + youTeachTheyWant.length * 30
    if (isMutual) score += 26
    if (viewer.format && target.format && viewer.format === target.format) score += 8
    score = Math.min(99, score)

    return { score, isMutual, theyTeachYouWant, youTeachTheyWant }
  }

  formatUser(user, viewer = null, includePrivate = false) {
    if (!user) return null
    const { avgRating, reviewCount } = this.computeRating(user.id)
    const completedSwaps = this.computeCompletedSwaps(user.id)
    const base = {
      id: user.id,
      name: user.name,
      headline: user.headline || '',
      bio: user.bio || '',
      location: user.location || 'Remote',
      timezone: user.timezone || 'UTC',
      format: user.format || 'Online',
      availability: Array.isArray(user.availability) ? user.availability : [],
      avatarColor: user.avatarColor || '#0f766e',
      avatarUrl: user.avatarUrl || '',
      verified: Boolean(user.verified),
      joinedAt: user.joinedAt,
      skillsOffered: Array.isArray(user.skillsOffered) ? user.skillsOffered : [],
      skillsWanted: Array.isArray(user.skillsWanted) ? user.skillsWanted : [],
      avgRating,
      reviewCount,
      completedSwaps,
    }
    if (includePrivate) {
      base.email = user.email
      base.credits = user.credits ?? 0
    }
    if (viewer && viewer.id !== user.id) {
      base.match = this.computeMatch(viewer, user)
    }
    return base
  }

  addNotification({ userId, type, title, body, link = '/dashboard' }) {
    const notif = {
      id: genId('notif'),
      userId,
      type,
      title,
      body,
      link,
      read: false,
      createdAt: new Date().toISOString(),
    }
    this.data.notifications.unshift(notif)
    this.save()
    return notif
  }

  addCreditTransaction({ userId, amount, type, description }) {
    const user = this.getUserById(userId)
    if (user) {
      user.credits = Math.max(0, (user.credits ?? 0) + amount)
    }
    const tx = {
      id: genId('cr'),
      userId,
      amount,
      type,
      description,
      createdAt: new Date().toISOString(),
    }
    this.data.creditTransactions.unshift(tx)
    return tx
  }
}
