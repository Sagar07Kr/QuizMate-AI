import { accounts } from './accounts.js'
import express from 'express'
import { randomUUID } from 'node:crypto'
import { generate } from './gemini.js'
import { settings, sampleQuiz, grade, missedQuestions, detail, summary, fail } from './quiz.js'

export function createApp(db, verify, clientId) {
  const { quizzes } = db
  const app = express()
  const api = express.Router()
  app.disable('x-powered-by')
  app.use('/api', api)
  api.use(express.json({ limit: '64kb' }))
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (req.method === 'POST' && !req.is('application/json')) return res.sendStatus(415)
    const id = req.headers.cookie?.match(/(?:^|; *)qm2_guest=([0-9a-f-]{36})(?:;|$)/)?.[1]
    req.owner = id || randomUUID()
    if (!id)
      res.cookie('qm2_guest', req.owner, {
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 31536000000,
        secure: req.secure,
      })
    next()
  })
  accounts(api, db, verify, clientId)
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
    if (!quiz) fail(404, 'Quiz not found in this browser.')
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

  api.get('/quizzes', async (req, res) => {
    const list = await quizzes.find({ owner: req.owner }).sort({ createdAt: -1 }).toArray()
    res.json(list.map(summary))
  })
  api.get('/quizzes/:id', async (req, res) => res.json(detail(await get(req))))
  api.post('/quizzes', async (req, res) => {
    const data = req.body?.sample
      ? sampleQuiz(req.body.sample)
      : await generate(settings(req.body || {}))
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
      : await generate({ difficulty: quiz.difficulty, title: quiz.title, missed, count: missed.length })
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
