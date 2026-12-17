import { createHash, randomBytes } from 'node:crypto'
import { OAuth2Client } from 'google-auth-library'
import { fail } from './quiz.js'

const google = new OAuth2Client()
const lifetime = 30 * 86400000
const hash = (value) => createHash('sha256').update(value).digest('hex')

export async function verifyGoogle(credential, audience) {
  const ticket = await google.verifyIdToken({ idToken: credential, audience })
  return ticket.getPayload()
}

export function profileFields(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  const goal = body?.goal
  if (!name || name.length > 24 || !Number.isInteger(goal) || goal < 1 || goal > 50)
    fail(400, 'Enter a name and a weekly goal between 1 and 50.')
  return { name, goal }
}

export function accounts(
  api,
  { profiles, sessions },
  verify = verifyGoogle,
  clientId = process.env.GOOGLE_CLIENT_ID
) {
  api.use(async (req, res, next) => {
    const token = req.headers.cookie?.match(/(?:^|; *)qm2_session=([a-f0-9]{64})(?:;|$)/)?.[1]
    if (token) {
      req.sessionId = hash(token)
      const session = await sessions.findOne({ _id: req.sessionId, expires: { $gt: new Date() } })
      if (session) req.owner = session.owner
      else res.clearCookie('qm2_session')
    }
    next()
  })
  api.get('/profile', async (req, res) => {
    const profile = await profiles.findOne({ _id: req.owner })
    res.json({
      name: profile?.name || 'Learner',
      goal: profile?.goal || 5,
      signedIn: req.owner.startsWith('google:'),
      clientId: clientId || '',
    })
  })
  api.post('/profile', async (req, res) => {
    const values = profileFields(req.body)
    await profiles.updateOne({ _id: req.owner }, { $set: values }, { upsert: true })
    res.json(values)
  })
  api.post('/auth/google', async (req, res) => {
    if (!clientId) fail(503, 'Google sign-in is not configured.')
    if (typeof req.body?.credential !== 'string') fail(400, 'Missing sign-in token.')
    let identity
    try {
      identity = await verify(req.body.credential, clientId)
    } catch {
      fail(401, 'Google could not verify this sign-in. Try again.')
    }
    if (!identity?.sub || !identity.email_verified) fail(401, 'A verified Google account is required.')
    const owner = 'google:' + identity.sub
    await profiles.updateOne(
      { _id: owner },
      { $setOnInsert: { name: identity.given_name?.trim().slice(0, 24) || 'Learner', goal: 5 } },
      { upsert: true }
    )
    const token = randomBytes(32).toString('hex')
    await sessions.insertOne({ _id: hash(token), owner, expires: new Date(Date.now() + lifetime) })
    if (req.sessionId) await sessions.deleteOne({ _id: req.sessionId })
    res.cookie('qm2_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: req.secure,
      maxAge: lifetime,
    })
    res.json({ ok: true })
  })
  api.post('/auth/logout', async (req, res) => {
    if (req.sessionId) await sessions.deleteOne({ _id: req.sessionId })
    res.clearCookie('qm2_session')
    res.json({ ok: true })
  })
}
