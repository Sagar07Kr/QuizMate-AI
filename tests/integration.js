// Run with the local QuizMate server running on its default port.
import test from 'node:test'
import assert from 'node:assert/strict'
import { MongoClient } from 'mongodb'
import { randomUUID } from 'node:crypto'

test('MongoDB accounts, admin permissions, profile persistence, bookmarks and grading', async (t) => {
  const client = new MongoClient('mongodb://127.0.0.1:27188/quizmate', {
    serverSelectionTimeoutMS: 3000,
  })
  const quizzes = client.db().collection('quizzes_v2')
  const db = client.db()
  const emails = []
  t.after(async () => {
    try {
      const owners = await db
        .collection('users_v2')
        .find({ email: { $in: emails } })
        .project({ _id: 1 })
        .toArray()
      const ids = owners.map((user) => user._id)
      await quizzes.deleteMany({ owner: { $in: ids } })
      await db.collection('sessions_v2').deleteMany({ owner: { $in: ids } })
      await db.collection('users_v2').deleteMany({ _id: { $in: ids } })
    } finally {
      await client.close()
    }
  })
  async function call(path, body, cookie = '') {
    const r = await fetch('http://127.0.0.1:5173/api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { cookie, 'content-type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    })
    return { status: r.status, data: await r.json(), cookie: r.headers.get('set-cookie')?.split(';')[0] }
  }
  async function register() {
    const values = {
      name: 'QA',
      email: randomUUID() + '@example.invalid',
      password: randomUUID(),
      role: 'admin',
    }
    emails.push(values.email)
    const result = await call('auth/register', values)
    assert.equal(result.data.role, 'consumer')
    const user = await db.collection('users_v2').findOne({ email: values.email })
    assert.equal(user.role, 'consumer')
    assert.ok(user.passwordHash && !JSON.stringify(user).includes(values.password))
    return { ...result, values, owner: user._id }
  }
  assert.equal((await call('quizzes')).status, 401)
  const first = await register()
  const second = await register()
  const owner = first.owner
  assert.equal((await call('auth/register', first.values)).status, 409)
  assert.equal((await call('admin/overview', null, first.cookie)).status, 403)
  assert.equal((await call('auth/login', first.values)).status, 401)
  await call('profile', { name: 'Tester', goal: 7, role: 'admin' }, first.cookie)
  await call('auth/logout', {}, first.cookie)
  assert.equal((await call('quizzes', null, first.cookie)).status, 401)
  const login = await call('auth/login', { ...first.values, role: 'consumer' })
  const profile = (await call('profile', null, login.cookie)).data
  assert.equal(profile.goal, 7)
  assert.equal(profile.role, 'consumer')
  assert.equal(profile.passwordHash, undefined)
  const { execFileSync } = await import('node:child_process')
  execFileSync(process.execPath, ['server/admin.js', second.values.email], {
    env: { ...process.env, MONGODB_URI: 'mongodb://127.0.0.1:27188/quizmate' },
  })
  assert.equal((await call('quizzes', null, second.cookie)).status, 401)
  const admin = await call('auth/login', second.values)
  assert.equal(admin.data.role, 'admin')
  assert.equal((await call('admin/overview', null, admin.cookie)).status, 200)
  second.cookie = admin.cookie
  const request = (path, body, cookie = login.cookie) => call('quizzes' + path, body, cookie)
  const { data: q, status } = await request('', { sample: 'javascript' })
  assert.equal(status, 201)
  const path = '/' + q.id
  assert.equal((await request(path, undefined, second.cookie)).status, 404)
  assert.equal((await request(path + '/bookmark', { bookmarked: true }, second.cookie)).status, 404)
  assert.equal((await request(path + '/bookmark', { bookmarked: true })).data.bookmarked, true)
  assert.equal((await request('')).data[0].bookmarked, true)
  assert.equal((await request(path + '/bookmark', { bookmarked: false })).data.bookmarked, false)
  const ask = { index: 0, question: 'Why?' }
  assert.equal((await request(path + '/tutor', ask)).status, 400)
  assert.equal((await request(path + '/tutor', ask, second.cookie)).status, 404)
  const plans = async () => (await call('study', null, login.cookie)).data
  const saved = await quizzes.findOne({ owner, _id: q.id })
  assert.ok(saved)
  assert.equal((await request(path + '/submit', { answers: [] })).status, 400)
  const answers = saved.questions.map((item) => item.answer)
  const wrong = [...answers]
  wrong[0] = (wrong[0] + 1) % 4
  assert.equal((await request(path + '/submit', { answers: wrong })).data.score, 4)
  assert.equal((await request(path + '/submit', { answers })).data.score, 4)
  assert.equal((await plans())[0].kind, 'retry')
  assert.deepEqual((await call('study', null, second.cookie)).data, [])
  assert.equal((await request(path + '/tutor', { ...ask, index: 99 })).status, 400)
  assert.equal((await request(path + '/recall', {})).status, 400)
  const [roundA, roundB] = await Promise.all([
    request(path + '/revise', {}),
    request(path + '/revise', {}),
  ])
  assert.equal(roundA.data.count, 1)
  assert.equal(roundA.data.id, roundB.data.id)
  assert.equal((await request('')).data.length, 2)
  const next = await quizzes.findOne({ owner, _id: roundA.data.id })
  const result = await request('/' + next._id + '/submit', { answers: [next.questions[0].answer] })
  assert.equal(result.data.score, 1)
  assert.equal((await request('/' + next._id + '/revise', {})).status, 400)
  const [plan] = await plans()
  assert.equal(plan.days, 1)
  assert.equal(plan.count, 5)
  const recall = '/' + next._id + '/recall'
  assert.equal((await request(recall, {}, second.cookie)).status, 404)
  const practice = (await request(recall, {})).data
  assert.equal(practice.recall, true)
  assert.equal(practice.count, 5)
  assert.equal((await request(recall, {})).data.id, practice.id)
  assert.deepEqual(await plans(), [])
})
