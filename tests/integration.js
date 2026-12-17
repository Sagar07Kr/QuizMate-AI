// Run with the local QuizMate server running on its default port.
import test from 'node:test'
import assert from 'node:assert/strict'
import { MongoClient } from 'mongodb'
import { randomUUID } from 'node:crypto'

test('practice quiz and revision stay private, scored once and resumable', async (t) => {
  const client = new MongoClient('mongodb://127.0.0.1:27188/quizmate', {
    serverSelectionTimeoutMS: 3000,
  })
  const quizzes = client.db().collection('quizzes_v2')
  const owner = randomUUID()
  t.after(async () => {
    try {
      await quizzes.deleteMany({ owner })
    } finally {
      await client.close()
    }
  })
  async function request(path, body, who = owner) {
    const r = await fetch('http://127.0.0.1:5173/api/quizzes' + path, {
      headers: { cookie: 'qm2_guest=' + who, 'content-type': 'application/json' },
      method: body ? 'POST' : 'GET',
      body: body ? JSON.stringify(body) : undefined,
    })
    return { status: r.status, data: await r.json() }
  }
  const { data: q, status } = await request('', { sample: 'javascript' })
  assert.equal(status, 201)
  const path = '/' + q.id
  assert.equal((await request(path, undefined, randomUUID())).status, 404)
  assert.equal((await request(path + '/bookmark', { bookmarked: true }, randomUUID())).status, 404)
  assert.equal((await request(path + '/bookmark', { bookmarked: true })).data.bookmarked, true)
  assert.equal((await request('')).data[0].bookmarked, true)
  assert.equal((await request(path + '/bookmark', { bookmarked: false })).data.bookmarked, false)
  const saved = await quizzes.findOne({ owner, _id: q.id })
  assert.ok(saved)
  assert.equal((await request(path + '/submit', { answers: [] })).status, 400)
  const answers = saved.questions.map((item) => item.answer)
  const wrong = [...answers]
  wrong[0] = (wrong[0] + 1) % 4
  assert.equal((await request(path + '/submit', { answers: wrong })).data.score, 4)
  assert.equal((await request(path + '/submit', { answers })).data.score, 4)
  const [first, second] = await Promise.all([
    request(path + '/revise', {}),
    request(path + '/revise', {}),
  ])
  assert.equal(first.data.count, 1)
  assert.equal(first.data.id, second.data.id)
  assert.equal((await request('')).data.length, 2)
  const next = await quizzes.findOne({ owner, _id: first.data.id })
  const result = await request('/' + next._id + '/submit', { answers: [next.questions[0].answer] })
  assert.equal(result.data.score, 1)
  assert.equal((await request('/' + next._id + '/revise', {})).status, 400)
})

test('Google profile sync, session revocation and guest separation using a stub token verifier', async (t) => {
  const { createApp } = await import('../server/app.js')
  const mongo = new MongoClient('mongodb://127.0.0.1:27188/quizmate')
  const profiles = mongo.db().collection('profiles_v2')
  const sessions = mongo.db().collection('sessions_v2')
  const id = randomUUID()
  const guest = randomUUID()
  const owner = 'google:' + id
  const app = createApp(
    { profiles, sessions },
    async (token, audience) => {
      if (token !== 'valid' || audience !== 'test-client') throw new Error('Invalid')
      return { sub: id, email_verified: true, given_name: 'Test' }
    },
    'test-client'
  )
  const server = app.listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  t.after(async () => {
    server.close()
    try {
      await profiles.deleteMany({ _id: { $in: [guest, owner] } })
      await sessions.deleteMany({ owner })
    } finally {
      await mongo.close()
    }
  })
  const request = (path, body, cookie = '') =>
    fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
      method: body ? 'POST' : 'GET',
      body: body ? JSON.stringify(body) : undefined,
      headers: { cookie: 'qm2_guest=' + guest + '; ' + cookie, 'content-type': 'application/json' },
    })
  const login = async () => {
    const r = await request('auth/google', { credential: 'valid' })
    assert.equal(r.status, 200)
    assert.match(r.headers.get('set-cookie'), /HttpOnly/)
    return r.headers.get('set-cookie').split(';')[0]
  }
  assert.equal((await request('auth/google', { credential: 'invalid' })).status, 401)
  assert.equal((await request('profile', { name: 'guest', goal: 0 })).status, 400)
  await request('profile', { name: 'guest', goal: 2 })
  const first = await login()
  await request('profile', { name: 'Returning', goal: 7 }, first)
  const second = await login()
  assert.equal((await (await request('profile', null, second)).json()).name, 'Returning')
  await request('auth/logout', {}, first)
  assert.equal((await (await request('profile', null, first)).json()).name, 'guest')
  assert.equal((await (await request('profile', null, second)).json()).goal, 7)
})
