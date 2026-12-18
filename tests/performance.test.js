import test from 'node:test'
import assert from 'node:assert/strict'
import { performanceReport } from '../src/performance.js'
import { sampleQuiz, summary, grade } from '../server/quiz.js'

const now = new Date('2026-12-18T10:00:00')
const round = (id, date, answers, extra = {}) => ({
  id,
  completedAt: date,
  outcomes: answers.map((correct) => ({ concept: 'Arrays', correct })),
  ...extra,
})
test('first attempts, revision and recall use question-weighted accuracy', () => {
  const report = performanceReport(
    [
      round('a', now, [true, false, true]),
      round('b', now, [false], { round: 1 }),
      round('c', now, [true, true], { round: 2, recall: true }),
      {},
    ],
    0,
    now
  )
  assert.equal(report.count, 3)
  assert.equal(report.correct, 4)
  assert.equal(report.total, 6)
  assert.deepEqual(
    report.types.map((t) => [t.correct, t.total]),
    [
      [2, 3],
      [0, 1],
      [2, 2],
    ]
  )
})
test('week includes today and six previous local dates, with weakest concepts first', () => {
  const older = round('a', '2026-12-11T23:59', [true])
  const current = round('b', '2026-12-12T00:01', [true])
  const latest = round('c', now, [false])
  latest.outcomes[0].concept = ' arrays '
  latest.outcomes.push({ concept: 'Loops', correct: false })
  const report = performanceReport([older, current, latest], 7, now)
  assert.equal(report.count, 2)
  assert.equal(report.concepts.length, 2)
  assert.equal(report.concepts[0].label, 'Loops')
  assert.equal(report.concepts[0].history[0].number, 2)
  assert.equal(report.concepts[1].history[0].id, 'c')
  assert.equal(report.concepts[1].total, 2)
  assert.equal(performanceReport([older], 30, now).count, 1)
})
test('only submitted summaries include concept outcomes without answer keys', () => {
  const q = sampleQuiz('space')
  assert.deepEqual(summary(q).outcomes, [])
  const result = summary({
    ...q,
    ...grade(
      q,
      q.questions.map((item) => item.answer),
      15
    ),
  })
  assert.deepEqual(
    result.outcomes,
    q.questions.map((item) => ({ concept: item.concept, correct: true }))
  )
})
