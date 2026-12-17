// Optional smoke test. Uses two Gemini requests and no personal notes.
import { generate } from '../server/gemini.js'
try {
  const quiz = await generate({
    mode: 'notes',
    input:
      'Triangles have three sides and three vertices. Interior angles total 180 degrees in Euclidean geometry. An equilateral triangle has three equal sides. An isosceles triangle has at least two equal sides. A right triangle has one angle of 90 degrees.',
    difficulty: 'Easy',
    count: 5,
  })
  console.log('Generated:', quiz.title, quiz.questions.length)
  const q = quiz.questions.find((item) => item.source)
  if (!q) throw new Error('No matching excerpts')
  console.log('Verified excerpt:', q.source)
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
