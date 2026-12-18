import test from 'node:test'
import assert from 'node:assert/strict'
import { challengeCopy, standings } from '../server/challenges.js'
import { sampleQuiz } from '../server/quiz.js'

test('challenge copies exclude private material and preserve correct choices', () => {
  const quiz = {
    ...sampleQuiz('space'),
    _id: 'source',
    owner: 'host',
    document: { name: 'private.pdf' },
    invite: 'private',
    answers: [1],
  }
  const item = quiz.questions[0]
  item.source = 'private'
  item.page = 12
  const copy = challengeCopy(quiz, 'learner')
  assert.equal(copy.owner, 'learner')
  assert.equal(JSON.stringify(copy).includes('private'), false)
  assert.equal(copy.answers, undefined)
  assert.equal(copy.questions[0].page, undefined)
  assert.equal(copy.questions[0].options[copy.questions[0].answer], item.options[item.answer])
})
test('leaderboards share ranks for ties and omit unsubmitted players', () => {
  const players = [3, 5, null, 5].map((score, owner) => ({
    score,
    owner,
    completedAt: score ? new Date() : null,
  }))
  assert.deepEqual(standings(players, 0), [
    { rank: 1, number: 2, score: 5, me: false },
    { rank: 1, number: 4, score: 5, me: false },
    { rank: 3, number: 1, score: 3, me: true },
  ])
})
