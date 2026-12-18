import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { fail } from './quiz.js'

const derive = promisify(scrypt)
const lifetime = 7 * 86400000
const hash = (token) => createHash('sha256').update(token).digest('hex')
const passwordHash = (password, salt) =>
  derive(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 })

function profileFields(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  const goal = body?.goal
  if (!name || name.length > 24 || !Number.isInteger(goal) || goal < 1 || goal > 50)
    fail(400, 'Enter a name and a weekly goal between 1 and 50.')
  return { name, goal }
}

function credentials(body) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (email.length > 254 || !/^\S+@[^\s@]+\.[^\s@]+$/.test(email) || email.split('@').length !== 2)
    fail(400, 'Enter a valid email address.')
  if (typeof body.password !== 'string' || body.password.length < 12 || body.password.length > 128)
    fail(400, 'Use a password with 12 to 128 characters.')
  return { email, password: body.password }
}

export function accounts(api, { users, sessions, quizzes }) {
  const attempts = new Map()
  let running = 0
  api.use('/auth', async (req, res, next) => {
    if (req.method !== 'POST' || !/^\/(login|register)\/?$/i.test(req.path)) return next()
    const now = Date.now()
    for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key)
    const bucket = attempts.get(req.ip) || { count: 0, until: now + 60000 }
    attempts.set(req.ip, bucket)
    if (++bucket.count > 15 || running >= 3) fail(429, 'Please wait a minute before trying again.')
    running++
    res.once('close', () => running--)
    next()
  })
  const cookie = 'qm2_login'
  api.use(async (req, res, next) => {
    if (req.method === 'POST' && !req.is('application/json'))
      return res.status(415).json({ error: 'Expected JSON.' })
    const token = req.headers.cookie?.match(/(?:^|; *)qm2_login=([a-f0-9]{64})(?:;|$)/)?.[1]
    if (token) {
      req.sessionId = hash(token)
      const session = await sessions.findOne({ _id: req.sessionId, expires: { $gt: new Date() } })
      if (session)
        req.user = await users.findOne(
          { _id: session.owner, role: session.role },
          { projection: { name: 1, email: 1, role: 1, goal: 1 } }
        )
      if (!req.user) res.clearCookie(cookie)
    }
    next()
  })
  async function signIn(req, res, user) {
    const token = randomBytes(32).toString('hex')
    await sessions.insertOne({
      _id: hash(token),
      owner: user._id,
      role: user.role,
      expires: new Date(Date.now() + lifetime),
    })
    if (req.sessionId) await sessions.deleteOne({ _id: req.sessionId })
    res.cookie(cookie, token, {
      maxAge: lifetime,
      sameSite: 'lax',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production' || req.secure,
    })
    res.json({ role: user.role })
  }
  api.post('/auth/register', async (req, res) => {
    const { email, password } = credentials(req.body)
    const fields = profileFields({ name: req.body.name, goal: 5 })
    const salt = randomBytes(16).toString('hex')
    const user = {
      _id: randomUUID(),
      ...fields,
      email,
      role: 'consumer',
      createdAt: new Date(),
      salt,
      passwordHash: (await passwordHash(password, salt)).toString('hex'),
    }
    try {
      await users.insertOne(user)
    } catch (error) {
      if (error.code === 11000) fail(409, 'This email is already registered. Sign in instead.')
      throw error
    }
    await signIn(req, res, user)
  })
  api.post('/auth/login', async (req, res) => {
    const { email, password } = credentials(req.body)
    const user = await users.findOne({ email })
    const candidate = await passwordHash(password, user?.salt || '0'.repeat(32))
    if (
      !user ||
      !timingSafeEqual(candidate, Buffer.from(user.passwordHash, 'hex')) ||
      user.role !== (req.body.role ?? 'consumer')
    )
      fail(401, 'Check the account type, email and password.')
    await signIn(req, res, user)
  })
  api.post('/auth/logout', async (req, res) => {
    if (req.sessionId) await sessions.deleteOne({ _id: req.sessionId })
    res.clearCookie(cookie)
    res.json({ ok: true })
  })
  api.get('/profile', (req, res) => {
    if (!req.user) return res.json({ signedIn: false })
    const { name, email, goal, role } = req.user
    res.json({ signedIn: true, name, email, goal, role })
  })
  api.use((req, res, next) => {
    if (!req.user) fail(401, 'Please sign in to continue.')
    req.owner = req.user._id
    next()
  })
  api.post('/profile', async (req, res) => {
    const fields = profileFields(req.body)
    await users.updateOne({ _id: req.owner }, { $set: fields })
    res.json(fields)
  })
  api.get('/admin/overview', async (req, res) => {
    if (req.user.role !== 'admin') fail(403, 'Admin access required.')
    const [consumers, completed, bookmarked, revisions] = await Promise.all([
      users.countDocuments({ role: 'consumer' }),
      quizzes.countDocuments({ completedAt: { $exists: true } }),
      quizzes.countDocuments({ bookmarked: true }),
      quizzes.countDocuments({ round: { $gt: 0 } }),
    ])
    res.json({ consumers, completed, bookmarked, revisions })
  })
}
