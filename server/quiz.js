import { samples } from './samples.js'

export function fail(status, message) {
  throw Object.assign(new Error(message), { status })
}

export function settings(body) {
  const { mode, difficulty, count } = body
  const input = typeof body.input === 'string' ? body.input.trim() : ''
  if (
    !['topic', 'notes'].includes(mode) ||
    !['Easy', 'Medium', 'Hard'].includes(difficulty) ||
    ![5, 10, 15, 20].includes(count)
  )
    fail(400, 'Choose a valid quiz format, difficulty and length.')
  if (mode === 'topic' && (input.length < 2 || input.length > 120))
    fail(400, 'Enter a topic between 2 and 120 characters.')
  if (mode === 'notes' && (input.length < 40 || input.length > 12000))
    fail(400, 'Paste between 40 and 12,000 characters of study notes.')
  if (mode === 'notes' && body.pages !== undefined) {
    const { pages, startPage, fileName } = body
    if (
      !Array.isArray(pages) ||
      !pages.length ||
      pages.length > 30 ||
      !pages.every((p) => typeof p === 'string') ||
      pages.join('\n').trim() !== input ||
      !Number.isInteger(startPage) ||
      startPage < 1 ||
      startPage > 100000 ||
      typeof fileName !== 'string' ||
      fileName.length > 200 ||
      !fileName.toLowerCase().endsWith('.pdf')
    )
      fail(400, 'Invalid PDF selection.')
    return { mode, difficulty, count, input, pages, startPage, fileName }
  }
  return { mode, difficulty, count, input }
}

export function shuffle(question) {
  const choices = question.options.map((text, index) => ({ text, index }))
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[choices[i], choices[j]] = [choices[j], choices[i]]
  }
  return {
    ...question,
    options: choices.map((c) => c.text),
    answer: choices.findIndex((c) => c.index === question.answer),
  }
}

export function sampleQuiz(sample, missed, round = 0) {
  if (!Object.hasOwn(samples, sample)) fail(400, 'Unknown practice quiz.')
  const { title, pairs } = samples[sample]
  const selected = missed ? pairs.filter(([q]) => missed.some((m) => m.concept === q.concept)) : pairs
  return {
    title,
    sample,
    difficulty: 'Easy',
    questions: selected.map((pair) => shuffle(pair[round % 2])),
  }
}

export function grade(quiz, answers, seconds) {
  if (
    !Array.isArray(answers) ||
    answers.length !== quiz.questions.length ||
    answers.some((a) => !Number.isInteger(a) || a < 0 || a > 3)
  )
    fail(400, 'Answer every question before submitting.')
  const score = quiz.questions.filter((q, i) => q.answer === answers[i]).length
  return {
    answers,
    score,
    seconds: Number.isSafeInteger(seconds) && seconds >= 0 ? seconds : 0,
    completedAt: new Date(),
  }
}

export function missedQuestions(quiz) {
  return quiz.questions.flatMap((q, i) => {
    const choice = quiz.answers[i]
    return choice === q.answer ? [] : [{ ...q, chosen: q.options[choice] }]
  })
}

export function summary(quiz) {
  const { _id, title, difficulty, round, createdAt, completedAt, score, seconds, sample, parent } = quiz
  const missed = completedAt ? missedQuestions(quiz).map((q) => q.concept) : []
  return {
    id: _id,
    challenge: !!quiz.challenge,
    recall: !!quiz.recall,
    bookmarked: !!quiz.bookmarked,
    document: quiz.document,
    title,
    difficulty,
    round,
    createdAt,
    completedAt,
    score,
    seconds,
    sample,
    parent,
    count: quiz.questions.length,
    outcomes: completedAt
      ? quiz.questions.map((q, i) => ({ concept: q.concept, correct: q.answer === quiz.answers[i] }))
      : [],
    missed,
  }
}

export function detail(quiz) {
  return {
    ...summary(quiz),
    answers: quiz.answers,
    questions: quiz.completedAt
      ? quiz.questions
      : quiz.questions.map(({ prompt, options }) => ({ prompt, options })),
  }
}
