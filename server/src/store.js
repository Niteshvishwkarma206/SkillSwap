import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { createSeedData, CATEGORIES } from './seed.js'

const { Pool } = pg
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DEFAULT_DB_PATH = path.resolve(__dirname, '../data/db.json')
const PG_ROW_ID = 'main'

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
    this.databaseUrl = options.databaseUrl ?? (options.dbPath ? '' : process.env.DATABASE_URL || '')
    this.seedDemo =
      options.seedDemo !== undefined
        ? Boolean(options.seedDemo)
        : process.env.SEED_DEMO === 'true' ||
          (process.env.NODE_ENV !== 'production' && process.env.SEED_DEMO !== 'false')
    this.mode = this.databaseUrl ? 'postgres' : 'json'
    this.pool = null
    this._writeQueue = Promise.resolve()
    this.data = this.databaseUrl ? createEmptyData() : this._loadFile()
  }

  async init() {
    if (!this.databaseUrl) {
      return this
    }
    const isLocal =
      this.databaseUrl.includes('localhost') || this.databaseUrl.includes('127.0.0.1')
    this.pool = new Pool({
      connectionString: this.databaseUrl,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    })
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS skillswap_state (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `)
    const result = await this.pool.query(
      'SELECT data FROM skillswap_state WHERE id = $1',
      [PG_ROW_ID],
    )
    if (result.rows.length > 0 && result.rows[0].data && Array.isArray(result.rows[0].data.users)) {
      this.data = result.rows[0].data
    } else {
      this.data = this.seedDemo ? createSeedData() : createEmptyData()
      await this._writePostgres(this.data)
    }
    return this
  }

  async _writePostgres(data) {
    if (!this.pool) return
    await this.pool.query(
      `INSERT INTO skillswap_state (id, data, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (id)
       DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
      [PG_ROW_ID, JSON.stringify(data)],
    )
  }

  async close() {
    await this._writeQueue.catch(() => {})
    if (this.pool) {
      await this.pool.end()
      this.pool = null
    }
  }

  _loadFile() {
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
    this._saveFile(initial)
    return initial
  }

  _saveFile(data = this.data) {
    const dir = path.dirname(this.dbPath)
    fs.mkdirSync(dir, { recursive: true })
    const tmp = `${this.dbPath}.tmp`
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8')
    fs.renameSync(tmp, this.dbPath)
  }

  save() {
    if (this.mode === 'postgres') {
      const snapshot = structuredClone(this.data)
      this._writeQueue = this._writeQueue
        .then(() => this._writePostgres(snapshot))
        .catch((err) => {
          console.error('Failed to persist SkillSwap state to PostgreSQL:', err.message)
        })
      return
    }
    this._saveFile(this.data)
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
