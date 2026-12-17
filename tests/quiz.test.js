import test from 'node:test'
import assert from 'node:assert/strict'
import { settings, grade, detail, sampleQuiz, missedQuestions, summary } from '../server/quiz.js'
import { validateQuiz } from '../server/gemini.js'

const quiz = sampleQuiz('space')
const correct = quiz.questions.map((q) => q.answer)
const wrong = correct.map((a) => (a + 1) % 4)

test('the server enforces mode, size, difficulty and length limits', () => {
  const body = { mode: 'topic', difficulty: 'Medium', count: 10, input: '  Space ' }
  assert.equal(settings(body).input, 'Space')
  for (const values of [
    { mode: 'notes' },
    { mode: 'url' },
    { count: 500 },
    { difficulty: 'Very Easy' },
    { input: ' ' },
  ])
    assert.throws(() => settings({ ...body, ...values }), { status: 400 })
})
test('unfinished quizzes hide answers and explanations', () => {
  assert.deepEqual(Object.keys(detail(quiz).questions[0]), ['prompt', 'options'])
  assert.deepEqual(summary(quiz).missed, [])
})
test('reject incomplete answers and invalid indexes', () => {
  for (const answers of [[1], [-1, 0, 1, 2, 3], [0, 4, 1, 2, 1], [null, 1, 1, 1, 2]])
    assert.throws(() => grade(quiz, answers, 0), { status: 400 })
})
test('grade perfect and zero scores and expose the review after submission', () => {
  const done = { ...quiz, ...grade(quiz, correct, 18) }
  assert.equal(done.score, 5)
  assert.deepEqual(missedQuestions(done), [])
  assert.equal(detail(done).questions[0].answer, correct[0])
  assert.equal(grade(quiz, wrong, 1).score, 0)
})
test('each practice set targets only mistakes, preserving the answer after shuffling', () => {
  for (const name of ['space', 'javascript', 'geography']) {
    const original = sampleQuiz(name)
    const answers = original.questions.map((q, i) => (q.answer + (i % 2)) % 4)
    const done = { ...original, ...grade(original, answers, 30) }
    const missed = missedQuestions(done)
    const revision = sampleQuiz(name, missed, 1)
    assert.equal(done.score, 3)
    assert.equal(revision.questions.length, 2)
    revision.questions.forEach((q, i) => {
      assert.equal(q.concept, missed[i].concept)
      assert.notEqual(q.prompt, missed[i].prompt)
    })
    const retry = sampleQuiz(name, missed, 2)
    for (const [i, q] of retry.questions.entries())
      assert.equal(q.options[q.answer], missed[i].options[missed[i].answer])
  }
})
test('malformed AI output cannot be graded', () => {
  const q = quiz.questions[0]
  assert.throws(() => validateQuiz(null, 1), { status: 502 })
  assert.throws(() => validateQuiz(quiz, 4), { status: 502 })
  for (const patch of [
    { answer: 4 },
    { options: ['A', 'a', 'b', 'c'] },
    { prompt: '' },
    { explanation: undefined },
  ])
    assert.throws(() => validateQuiz({ title: 'Test', questions: [{ ...q, ...patch }] }, 1), {
      status: 502,
    })
  const output = validateQuiz(quiz, 5)
  assert.equal(output.questions[0].options[output.questions[0].answer], 'Mercury')
})
test('revision rejects repeated prompts and unexpected concepts', () => {
  const q = quiz.questions[0]
  const value = { title: 'Test', questions: [q] }
  assert.throws(() => validateQuiz(value, 1, [q]), { status: 502 })
  assert.throws(() => validateQuiz(value, 1, [quiz.questions[1]]), { status: 502 })
  assert.equal(validateQuiz(value, 1, [{ ...q, prompt: 'Other prompt' }]).questions.length, 1)
})

test('only display excerpts found in the supplied notes, and only after submitting', () => {
  const notes = 'Mercury is the closest planet to the Sun.'
  const value = { title: 'Space', questions: [{ ...quiz.questions[0], excerpt: notes }] }
  const result = validateQuiz(value, 1, undefined, notes)
  assert.equal(result.questions[0].source, notes)
  assert.equal(detail(result).questions[0].source, undefined)
  assert.equal(validateQuiz(value, 1, undefined, 'Unrelated notes').questions[0].source, undefined)
  assert.equal(validateQuiz(value, 1).questions[0].source, undefined)
})

test('PDF selection validates filename, page count and matching text', () => {
  const body = {
    mode: 'notes',
    difficulty: 'Easy',
    count: 5,
    pages: ['First page with selectable text', 'Second page with new text'],
    fileName: 'week1.pdf',
    startPage: 4,
  }
  body.input = body.pages.join('\n')
  assert.deepEqual(settings(body), body)
  for (const patch of [
    { pages: [] },
    { pages: ['tampered'] },
    { startPage: -1 },
    { fileName: 'x.exe' },
    { pages: Array(31).fill('hello') },
  ]) {
    assert.throws(() => settings({ ...body, ...patch }), { status: 400 })
  }
})
