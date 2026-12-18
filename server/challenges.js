import { randomBytes, randomUUID } from 'node:crypto'
import { detail, fail, shuffle } from './quiz.js'

export function challengeCopy(source, owner) {
  return {
    _id: randomUUID(),
    owner,
    challenge: source._id,
    createdAt: new Date(),
    round: 0,
    title: source.title,
    difficulty: source.difficulty,
    sample: source.sample,
    questions: source.questions.map(({ concept, prompt, options, answer, explanation }) =>
      shuffle({ concept, prompt, options, answer, explanation })
    ),
  }
}

export function standings(players, owner) {
  let rank = 0
  return players
    .map((p, i) => ({ ...p, number: i + 1 }))
    .filter((p) => p.completedAt)
    .sort((a, b) => b.score - a.score)
    .map((p, i, sorted) => {
      if (!i || p.score !== sorted[i - 1].score) rank = i + 1
      return { rank, number: p.number, score: p.score, me: p.owner === owner }
    })
}

export function challenges(api, quizzes) {
  api.post('/challenges', async (req, res) => {
    const id = req.body?.id
    if (typeof id !== 'string') fail(400, 'Choose a completed quiz.')
    const source = await quizzes.findOneAndUpdate(
      {
        _id: id,
        owner: req.owner,
        round: 0,
        completedAt: { $exists: true },
        challenge: { $exists: false },
        invite: { $exists: false },
      },
      { $set: { invite: randomBytes(6).toString('hex').toUpperCase(), hostedAt: new Date() } },
      { returnDocument: 'after', projection: { invite: 1 } }
    )
    if (!source) fail(409, 'Choose a completed original quiz you have not shared yet.')
    res.status(201).json({ code: source.invite })
  })
  api.post('/challenges/close', async (req, res) => {
    const id = req.body?.id
    if (typeof id !== 'string') fail(400, 'Choose a challenge.')
    const result = await quizzes.updateOne(
      { _id: id, owner: req.owner, invite: { $type: 'string' } },
      { $set: { invite: null } }
    )
    if (!result.matchedCount) fail(404, 'Open challenge not found.')
    res.json({ closed: true })
  })
  api.post('/challenges/join', async (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : ''
    if (!/^[A-F0-9]{12}$/.test(code)) fail(400, 'Enter the 12-character invite code.')
    const source = await quizzes.findOne({ invite: code })
    if (!source) fail(404, 'This code is invalid or the host closed invites.')
    if (source.owner === req.owner) fail(400, 'Hosts cannot compete in their own challenge.')
    const attempt = await quizzes.findOneAndUpdate(
      { owner: req.owner, challenge: source._id },
      { $setOnInsert: challengeCopy(source, req.owner) },
      { upsert: true, returnDocument: 'after' }
    )
    res.json(detail(attempt))
  })
  api.get('/challenges', async (req, res) => {
    const mine = await quizzes
      .find(
        { owner: req.owner, $or: [{ hostedAt: { $exists: true } }, { challenge: { $type: 'string' } }] },
        {
          projection: {
            challenge: 1,
            title: 1,
            createdAt: 1,
            hostedAt: 1,
            invite: 1,
            completedAt: 1,
            count: { $size: '$questions' },
          },
        }
      )
      .toArray()
    const players = await quizzes
      .find(
        { challenge: { $in: mine.map((q) => q.challenge || q._id) } },
        { projection: { challenge: 1, owner: 1, completedAt: 1, score: 1 } }
      )
      .sort({ createdAt: 1, _id: 1 })
      .toArray()
    res.json(
      mine
        .sort((a, b) => (b.hostedAt || b.createdAt) - (a.hostedAt || a.createdAt))
        .map((q) => {
          const group = players.filter((p) => p.challenge === (q.challenge || q._id))
          return {
            id: q._id,
            title: q.title,
            host: !!q.hostedAt,
            code: q.invite,
            count: q.count,
            completed: !!q.completedAt,
            joined: group.length,
            results: standings(group, req.owner),
          }
        })
    )
  })
}
