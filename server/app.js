import { challenges } from './challenges.js'
import { nextLevel, studyPlans, tutor } from './learning.js'
import { accounts } from './accounts.js'
import express from 'express'
import { randomUUID } from 'node:crypto'
import { generate } from './gemini.js'
import { settings, sampleQuiz, grade, missedQuestions, detail, summary, fail } from './quiz.js'

export function createApp(db) {
  const { quizzes } = db
  const app = express()
  const api = express.Router()
  app.disable('x-powered-by')
  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      'Content-Security-Policy': "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
    })
    next()
  })
  app.use('/api', api)
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (req.method === 'POST' && req.get('Sec-Fetch-Site') === 'cross-site')
      fail(403, 'Open QuizMate directly to make changes.')
    next()
  })
  api.use(express.json({ limit: '64kb' }))
  accounts(api, db)
  challenges(api, quizzes)
  async function generateFor(req, res, options) {
    // Reserve a slot atomically across tabs and sessions before calling Gemini.
    const now = Date.now()
    const expired = { $lte: [{ $ifNull: ['$generationUntil', 0] }, now] }
    const usage = await db.users.findOneAndUpdate(
      { _id: req.owner },
      [
        {
          $set: {
            generationUntil: { $cond: [expired, now + 60000, '$generationUntil'] },
            generationCount: { $cond: [expired, 1, { $add: ['$generationCount', 1] }] },
          },
        },
      ],
      { returnDocument: 'after', projection: { generationUntil: 1, generationCount: 1 } }
    )
    if (!usage) fail(401, 'Please sign in again.')
    if (usage.generationCount > 6) {
      res.set('Retry-After', String(Math.ceil((usage.generationUntil - now) / 1000)))
      fail(429, 'AI quiz limit reached. Try again in a minute or use Quick practice.')
    }
    return generate(options)
  }
  api.post('/quizzes/:id/bookmark', async (req, res) => {
    const { bookmarked } = req.body || {}
    if (typeof bookmarked !== 'boolean') fail(400, 'Choose a valid bookmark state.')
    const quiz = await quizzes.findOneAndUpdate(
      { _id: req.params.id, owner: req.owner },
      { $set: { bookmarked } },
      { returnDocument: 'after' }
    )
    if (!quiz) fail(404, 'Quiz not found.')
    res.json(summary(quiz))
  })
  async function get(req) {
    const quiz = await quizzes.findOne({ _id: req.params.id, owner: req.owner })
    if (!quiz) fail(404, 'Quiz not found in this account.')
    return quiz
  }
  async function save(req, res, data, round = 0, parent) {
    const quiz = { ...data, _id: randomUUID(), owner: req.owner, createdAt: new Date(), round, parent }
    if (parent) {
      const revision = await quizzes.findOneAndUpdate(
        { owner: req.owner, parent },
        { $setOnInsert: quiz },
        { upsert: true, returnDocument: 'after' }
      )
      return res.status(201).json(detail(revision))
    }
    await quizzes.insertOne(quiz)
    res.status(201).json(detail(quiz))
  }

  async function history(owner) {
    return quizzes.find({ owner }).sort({ createdAt: -1 }).toArray()
  }
  api.get('/study', async (req, res) => res.json(studyPlans(await history(req.owner))))
  api.post('/quizzes/:id/tutor', async (req, res) => {
    const quiz = await get(req)
    if (!quiz.completedAt) fail(400, 'Submit the quiz first.')
    const minute = Math.floor(Date.now() / 60000)
    const usage = await db.sessions.findOneAndUpdate(
      { _id: req.sessionId },
      [
        {
          $set: {
            tutorMinute: minute,
            tutorCount: { $cond: [{ $eq: ['$tutorMinute', minute] }, { $add: ['$tutorCount', 1] }, 1] },
          },
        },
      ],
      { returnDocument: 'after' }
    )
    if (!usage || usage.tutorCount > 6) fail(429, 'Tutor limit reached. Try again in a minute.')
    res.json(await tutor(quiz, req.body))
  })
  api.post('/quizzes/:id/recall', async (req, res) => {
    const quiz = await get(req)
    const records = await history(req.owner)
    const existing = records.find((q) => q.parent === quiz._id)
    if (existing?.recall) return res.json(detail(existing))
    const plan = studyPlans(records).find((p) => p.id === quiz._id)
    if (plan?.kind !== 'recall') fail(400, 'Finish your outstanding revision first.')
    const original = records.find((q) => q._id === plan.rootId)
    const round = quiz.round + 1
    const data = quiz.sample
      ? sampleQuiz(quiz.sample, null, round)
      : await generateFor(req, res, {
          title: quiz.title,
          missed: original.questions,
          count: plan.count,
          difficulty: plan.difficulty,
          recall: true,
        })
    await save(
      req,
      res,
      { ...data, title: quiz.title, document: quiz.document, recall: true, scheduledFor: plan.dueAt },
      round,
      quiz._id
    )
  })
  api.get('/quizzes', async (req, res) => {
    const list = await history(req.owner)
    res.json(list.map(summary))
  })
  api.get('/quizzes/:id', async (req, res) => res.json(detail(await get(req))))
  api.post('/quizzes', async (req, res) => {
    const data = req.body?.sample
      ? sampleQuiz(req.body.sample)
      : await generateFor(req, res, settings(req.body || {}))
    await save(req, res, data)
  })
  api.post('/quizzes/:id/submit', async (req, res) => {
    const quiz = await get(req)
    if (quiz.completedAt) return res.json(detail(quiz))
    const result = grade(quiz, req.body?.answers, req.body?.seconds)
    await quizzes.updateOne({ _id: quiz._id, completedAt: { $exists: false } }, { $set: result })
    res.json(detail(await get(req)))
  })
  api.post('/quizzes/:id/revise', async (req, res) => {
    const quiz = await get(req)
    if (!quiz.completedAt || quiz.score === quiz.questions.length)
      fail(400, 'There are no mistakes to revise.')
    const existing = await quizzes.findOne({ owner: req.owner, parent: quiz._id })
    if (existing) return res.json(detail(existing))
    const missed = missedQuestions(quiz)
    const round = quiz.round + 1
    const data = quiz.sample
      ? sampleQuiz(quiz.sample, missed, round)
      : await generateFor(req, res, {
          difficulty: nextLevel(quiz),
          title: quiz.title,
          missed,
          count: missed.length,
        })
    await save(req, res, { ...data, title: quiz.title, document: quiz.document }, round, quiz._id)
  })
  api.use((req, res) => res.status(404).json({ error: 'Unknown operation.' }))
  api.use((err, req, res, next) => {
    const status = err.status || 500
    if (status === 500) console.error('Database operation failed:', err.name)
    res.status(status).json({
      error:
        status === 500
          ? 'Unable to save or load your quiz. Try again.'
          : err.type
            ? 'Invalid request. Check the size and format of your input.'
            : err.message,
    })
  })
  return app
}
