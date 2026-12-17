// Optional smoke test. Uses two Gemini requests and no personal notes.
import { generate } from '../server/gemini.js'
try {
  const quiz = await generate({
    mode: 'topic',
    input: 'Basic properties of triangles',
    difficulty: 'Easy',
    count: 5,
  })
  console.log('Generated:', quiz.title, quiz.questions.length)
  const q = quiz.questions[0]
  const revision = await generate({
    title: quiz.title,
    difficulty: 'Easy',
    count: 1,
    missed: [{ ...q, chosen: q.options[(q.answer + 1) % 4] }],
  })
  console.log('Revision:', q.concept, q.prompt, '→', revision.questions[0].prompt)
} catch (err) {
  console.error(err.status || 'Error', err.status ? err.message : 'Live test failed')
  process.exitCode = 1
}
