import Bookmark from './Bookmark'
import { lazy, Suspense, useState } from 'react'
import { ArrowRight, BookOpen, Brain, Sparkles } from 'lucide-react'
import { Revise } from './Quiz'
const Trend = lazy(() => import('./Trend'))

export default function Library({ revision, list, saved, ...props }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState(saved ? 'Bookmarked' : 'All quizzes')
  const parents = new Set(list.map((q) => q.parent))
  const items = revision
    ? list.filter((q) => !parents.has(q.id) && (q.missed.length || (q.round && !q.completedAt)))
    : list.filter(
        (q) =>
          (q.title + ' ' + (q.document?.name || '') + ' ' + q.missed.join(' '))
            .toLowerCase()
            .includes(query.trim().toLowerCase()) &&
          (status === 'All quizzes' ||
            (status === 'In progress' && !q.completedAt) ||
            (status === 'Bookmarked' && q.bookmarked) ||
            (status === 'PDF' && q.document) ||
            (status === 'Completed' && q.completedAt) ||
            (status === 'Revisions' && q.round > 0))
      )
  return (
    <div className="narrow">
      <h1>{revision ? 'Smart Revision' : 'My quizzes'}</h1>
      <p className="mt-2 mb-7">
        {revision
          ? 'Practice missed concepts with a new question for each mistake.'
          : 'Resume a quiz or review your previous answers.'}
      </p>
      {!revision && (
        <Suspense fallback={null}>
          <Trend list={list} />
        </Suspense>
      )}
      {!revision && list.length > 0 && (
        <div className="filters mb-5">
          <input
            aria-label="Search quizzes"
            type="search"
            placeholder="Search titles or missed concepts"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select aria-label="Filter quizzes" value={status} onChange={(e) => setStatus(e.target.value)}>
            {['All quizzes', 'In progress', 'Completed', 'Bookmarked', 'PDF', 'Revisions'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      )}
      {!items.length && !revision && list.length > 0 && (
        <div className="panel empty">
          <h2>No matches</h2>
          <button
            className="secondary mt-4"
            onClick={() => {
              setStatus('All quizzes')
              setQuery('')
            }}
          >
            Clear filters
          </button>
        </div>
      )}
      {!items.length && (revision || !list.length) && (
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
            <div className="flex items-center gap-2">
              <h3>{q.title}</h3>
              <Bookmark quiz={q} toggle={props.toggle} />
            </div>
            {q.document && (
              <small>
                {q.document.name} · pp. {q.document.start}–{q.document.end}
              </small>
            )}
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
