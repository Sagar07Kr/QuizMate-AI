// Run with the local QuizMate server running on its default port.
import test from 'node:test'
import assert from 'node:assert/strict'
import { MongoClient } from 'mongodb'
import { randomUUID } from 'node:crypto'

test('practice quiz and revision stay private, scored once and resumable', async (t) => {
  const client = new MongoClient('mongodb://127.0.0.1:27188/quizmate', {
    serverSelectionTimeoutMS: 3000,
  })
  const quizzes = client.db().collection('quizzes')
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
      headers: { cookie: 'qm_id=' + who, 'content-type': 'application/json' },
      method: body ? 'POST' : 'GET',
      body: JSON.stringify(body),
    })
    return { status: r.status, data: await r.json() }
  }
  const { data: q, status } = await request('', { sample: 'javascript' })
  assert.equal(status, 201)
  const path = '/' + q.id
  assert.equal((await request(path, undefined, randomUUID())).status, 404)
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
