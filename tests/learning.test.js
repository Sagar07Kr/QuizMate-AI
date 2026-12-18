import test from 'node:test'
import assert from 'node:assert/strict'
import { nextLevel, studyPlans, tutor } from '../server/learning.js'
import { sampleQuiz, grade } from '../server/quiz.js'

const day = 86400000
function round(id, start = 0, parent = null) {
  const q = sampleQuiz('javascript')
  return {
    ...q,
    ...grade(
      q,
      q.questions.map((item) => item.answer),
      10
    ),
    _id: id,
    parent,
    createdAt: new Date(start),
    completedAt: new Date(start),
  }
}
test('adaptive levels respect boundaries, scores and fixed samples', () => {
  const q = { ...round('a'), difficulty: 'Medium', sample: null }
  assert.deepEqual(
    [2, 3, 4].map((score) => nextLevel({ ...q, score })),
    ['Easy', 'Medium', 'Hard']
  )
  assert.equal(nextLevel({ ...q, difficulty: 'Hard' }), 'Hard')
  assert.equal(nextLevel(round('b')), 'Easy')
})
test('only completed leaves are scheduled and early practice does not advance', () => {
  const a = round('a')
  assert.equal(studyPlans([a], day - 1)[0].due, false)
  assert.equal(studyPlans([a], day)[0].due, true)
  const b = { ...round('b', day - 1, 'a'), recall: true, scheduledFor: new Date(day) }
  assert.deepEqual(
    studyPlans([a, b]).map((p) => p.days),
    [1]
  )
  assert.deepEqual(studyPlans([a, { ...b, completedAt: null }]), [])
})
test('on-time recall grows to 30 days and mistakes reset the interval', () => {
  const records = [round('a')]
  for (const days of [3, 7, 14, 30, 30]) {
    const [plan] = studyPlans(records)
    records.push({
      ...round(String(records.length), +plan.dueAt, plan.id),
      recall: true,
      scheduledFor: plan.dueAt,
    })
    assert.equal(studyPlans(records)[0].days, days)
  }
  const last = records.at(-1)
  last.answers[0] = (last.answers[0] + 1) % 4
  last.score--
  const [retry] = studyPlans([...records, round('other')], 1000 * day)
  assert.equal(retry.kind, 'retry')
  assert.equal(retry.count, 1)
  assert.equal(studyPlans([...records, round('fixed', 1000 * day, last._id)])[0].days, 1)
})
test('tutor scopes context and rejects invalid citations and requests', async () => {
  const q = round('a')
  const body = { index: 2, question: 'Explain this answer' }
  const reply = await tutor(q, body, async (_, payload) => {
    assert.equal(payload.sources[0].number, 3)
    assert.ok(payload.sources.length <= 3)
    return { answer: 'Explanation', citations: [3, 999] }
  })
  assert.deepEqual(
    reply.sources.map((s) => s.number),
    [3]
  )
  await assert.rejects(tutor({ ...q, completedAt: null }, body), /Submit/)
  await assert.rejects(tutor(q, { ...body, question: 'a'.repeat(501) }), /500/)
  await assert.rejects(
    tutor(q, body, async () => ({})),
    /incomplete/
  )
})
