import { lazy, Suspense } from 'react'
import { ArrowRight, BookOpen, Brain, Sparkles } from 'lucide-react'
import { Revise } from './Quiz'
const Trend = lazy(() => import('./Trend'))

export default function Library({ revision, list, ...props }) {
  const parents = new Set(list.map((q) => q.parent))
  const items = revision
    ? list.filter((q) => !parents.has(q.id) && (q.missed.length || (q.round && !q.completedAt)))
    : list
  return (
    <div className="narrow">
      <h1>{revision ? 'Smart Revision' : 'My quizzes'}</h1>
      <p className="mt-2 mb-7">
        {revision
          ? 'Practice missed concepts with a new question for each mistake.'
          : 'Resume a quiz or review your previous answers on this browser.'}
      </p>
      {!revision && (
        <Suspense fallback={null}>
          <Trend list={list} />
        </Suspense>
      )}
      {!items.length && (
        <div className="panel empty">
          {revision ? <Brain /> : <BookOpen />}
          <h2>{revision ? 'No mistakes to revisit' : 'No quizzes yet'}</h2>
          <p>
            {revision
              ? 'After a quiz, any topics you missed will appear here.'
              : 'Create a quiz or try a five-question practice round.'}
          </p>
          <a href="#home" className="primary">
            <Sparkles />
            Go to dashboard
          </a>
        </div>
      )}
      {items.map((q) => (
        <article className="panel entry mb-4" key={q.id}>
          <div className="min-w-0 flex-1">
            <small>
              {new Date(q.createdAt).toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}{' '}
              · {q.difficulty} · {q.round ? 'Revision ' + q.round : q.sample ? 'Practice' : 'AI quiz'}
            </small>
            <h3>{q.title}</h3>
            {revision && q.completedAt ? (
              <p>
                {q.missed.length} missed · {[...new Set(q.missed)].join(', ')}
              </p>
            ) : (
              <p>
                {q.completedAt
                  ? q.score + '/' + q.count + ' correct · ' + Math.round((100 * q.score) / q.count) + '%'
                  : q.count + ' questions · In progress'}
              </p>
            )}
          </div>
          {revision && q.completedAt ? (
            <Revise quiz={q} list={list} {...props} />
          ) : (
            <a className="secondary" href={'#quiz/' + q.id}>
              {q.completedAt ? 'Review' : 'Resume'}
              <ArrowRight />
            </a>
          )}
        </article>
      ))}
    </div>
  )
}
