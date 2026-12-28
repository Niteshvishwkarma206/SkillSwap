import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createApp } from '../src/app.js'

function startTestServer({ seedDemo = true } = {}) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'skillswap-test-'))
  const dbPath = path.join(tmpDir, 'db.json')
  const { server } = createApp({ dbPath, seedDemo })
  return new Promise((resolve) => {
    server.listen(0, () => {
      const { port } = server.address()
      resolve({
        baseUrl: `http://127.0.0.1:${port}`,
        close: () =>
          new Promise((r) => {
            server.close(() => {
              fs.rmSync(tmpDir, { recursive: true, force: true })
              r()
            })
          }),
      })
    })
  })
}

async function api(baseUrl, route, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  return { status: res.status, data }
}

test('SkillSwap API full end-to-end lifecycle', async (t) => {
  const srv = await startTestServer()
  t.after(() => srv.close())

  // 1. Health & Stats
  const health = await api(srv.baseUrl, '/api/health')
  assert.equal(health.status, 200)
  assert.equal(health.data.status, 'ok')

  const stats = await api(srv.baseUrl, '/api/stats')
  assert.equal(stats.status, 200)
  assert.ok(stats.data.stats.activeMembers >= 10)
  assert.ok(stats.data.featured.length > 0)

  // 2. Demo login & bad credentials
  const badLogin = await api(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'alex@skillswap.dev', password: 'wrong' },
  })
  assert.equal(badLogin.status, 401)

  const alexLogin = await api(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'alex@skillswap.dev', password: 'SkillSwap123!' },
  })
  assert.equal(alexLogin.status, 200)
  assert.ok(alexLogin.data.token)
  assert.equal(alexLogin.data.user.email, 'alex@skillswap.dev')
  const alexToken = alexLogin.data.token

  // 3. Protected endpoint requires auth
  const noAuth = await api(srv.baseUrl, '/api/swaps')
  assert.equal(noAuth.status, 401)

  // 4. Register new user
  const signup = await api(srv.baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Jordan Lee',
      email: 'jordan@test.dev',
      password: 'Password123!',
      headline: 'Rust & TypeScript Engineer',
      skillsOffered: [{ name: 'TypeScript', category: 'Programming', level: 'Advanced' }],
      skillsWanted: [{ name: 'React', category: 'Programming', level: 'Beginner' }],
    },
  })
  assert.equal(signup.status, 201)
  assert.equal(signup.data.user.credits, 5)
  const jordanToken = signup.data.token
  const jordanId = signup.data.user.id

  // Duplicate email rejected
  const dup = await api(srv.baseUrl, '/api/auth/register', {
    method: 'POST',
    body: { name: 'Dup User', email: 'jordan@test.dev', password: 'Password123!' },
  })
  assert.equal(dup.status, 409)

  // 5. Profile & skills CRUD
  const addOffered = await api(srv.baseUrl, '/api/users/me/skills/offered', {
    method: 'POST',
    token: jordanToken,
    body: { name: 'Spanish', category: 'Languages', level: 'Intermediate', description: 'Conversational practice' },
  })
  assert.equal(addOffered.status, 201)
  const skillId = addOffered.data.skill.id

  const updSkill = await api(srv.baseUrl, `/api/users/me/skills/offered/${skillId}`, {
    method: 'PUT',
    token: jordanToken,
    body: { level: 'Advanced' },
  })
  assert.equal(updSkill.status, 200)
  assert.equal(updSkill.data.skill.level, 'Advanced')

  // 6. Explore search & Smart Matches
  const matches = await api(srv.baseUrl, '/api/matches', { token: jordanToken })
  assert.equal(matches.status, 200)
  assert.ok(matches.data.mutual.some((m) => m.id === 'u-alex'))

  const search = await api(srv.baseUrl, '/api/users?q=figma&category=Design', {
    token: alexToken,
  })
  assert.equal(search.status, 200)
  assert.ok(search.data.users.some((u) => u.id === 'u-maya'))

  // 7. Swap proposal -> accept -> complete -> review -> credits
  const createSwap = await api(srv.baseUrl, '/api/swaps', {
    method: 'POST',
    token: jordanToken,
    body: {
      recipientId: 'u-alex',
      offeredSkill: 'Spanish',
      requestedSkill: 'React',
      format: 'Online',
      durationMinutes: 60,
      note: 'Would love to swap Spanish for React!',
    },
  })
  assert.equal(createSwap.status, 201)
  const swapId = createSwap.data.swap.id
  assert.equal(createSwap.data.swap.status, 'pending')

  // Requester cannot self-accept
  const badAccept = await api(srv.baseUrl, `/api/swaps/${swapId}`, {
    method: 'PATCH',
    token: jordanToken,
    body: { status: 'accepted' },
  })
  assert.equal(badAccept.status, 403)

  const accept = await api(srv.baseUrl, `/api/swaps/${swapId}`, {
    method: 'PATCH',
    token: alexToken,
    body: { status: 'accepted' },
  })
  assert.equal(accept.status, 200)
  assert.equal(accept.data.swap.status, 'accepted')

  const complete = await api(srv.baseUrl, `/api/swaps/${swapId}`, {
    method: 'PATCH',
    token: alexToken,
    body: { status: 'completed' },
  })
  assert.equal(complete.status, 200)
  assert.equal(complete.data.swap.status, 'completed')

  const jordanCredits = await api(srv.baseUrl, '/api/credits', { token: jordanToken })
  assert.equal(jordanCredits.status, 200)
  assert.equal(jordanCredits.data.balance, 6)

  const review = await api(srv.baseUrl, `/api/swaps/${swapId}/review`, {
    method: 'POST',
    token: jordanToken,
    body: { rating: 5, comment: 'Fantastic React mentoring session!' },
  })
  assert.equal(review.status, 201)

  const dupReview = await api(srv.baseUrl, `/api/swaps/${swapId}/review`, {
    method: 'POST',
    token: jordanToken,
    body: { rating: 4, comment: 'Duplicate' },
  })
  assert.equal(dupReview.status, 409)

  // 8. Messaging & Conversations
  const sendMsg = await api(srv.baseUrl, `/api/messages/${jordanId}`, {
    method: 'POST',
    token: alexToken,
    body: { text: 'Great session, Jordan!' },
  })
  assert.equal(sendMsg.status, 201)

  const convos = await api(srv.baseUrl, '/api/conversations', { token: jordanToken })
  assert.equal(convos.status, 200)
  assert.ok(convos.data.conversations.some((c) => c.partner.id === 'u-alex'))

  const thread = await api(srv.baseUrl, '/api/messages/u-alex', { token: jordanToken })
  assert.equal(thread.status, 200)
  assert.ok(thread.data.messages.some((m) => m.text === 'Great session, Jordan!'))

  // 9. Notifications mark all read
  const notifs = await api(srv.baseUrl, '/api/notifications', { token: jordanToken })
  assert.equal(notifs.status, 200)
  assert.ok(notifs.data.unreadCount >= 1)

  const readAll = await api(srv.baseUrl, '/api/notifications/read-all', {
    method: 'POST',
    token: jordanToken,
  })
  assert.equal(readAll.status, 200)

  const afterRead = await api(srv.baseUrl, '/api/notifications', { token: jordanToken })
  assert.equal(afterRead.data.unreadCount, 0)

  // 10. Delete offered skill
  const delSkill = await api(srv.baseUrl, `/api/users/me/skills/offered/${skillId}`, {
    method: 'DELETE',
    token: jordanToken,
  })
  assert.equal(delSkill.status, 200)
  assert.ok(!delSkill.data.user.skillsOffered.some((s) => s.id === skillId))
})

test('Production mode starts with zero demo users', async (t) => {
  const srv = await startTestServer({ seedDemo: false })
  t.after(() => srv.close())

  const stats = await api(srv.baseUrl, '/api/stats')
  assert.equal(stats.status, 200)
  assert.equal(stats.data.stats.activeMembers, 0)
  assert.equal(stats.data.stats.completedSwaps, 0)
  assert.equal(stats.data.stats.avgRating, 0)

  const demoLogin = await api(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'alex@skillswap.dev', password: 'SkillSwap123!' },
  })
  assert.equal(demoLogin.status, 401)

  const firstRealUser = await api(srv.baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Real User',
      email: 'real@example.com',
      password: 'RealPassword123!',
      skillsOffered: [{ name: 'Python', category: 'Programming', level: 'Advanced' }],
      skillsWanted: [{ name: 'Figma', category: 'Design', level: 'Beginner' }],
    },
  })
  assert.equal(firstRealUser.status, 201)
  assert.equal(firstRealUser.data.user.credits, 5)

  const afterStats = await api(srv.baseUrl, '/api/stats')
  assert.equal(afterStats.data.stats.activeMembers, 1)
  assert.equal(afterStats.data.stats.skillsListed, 1)
})
