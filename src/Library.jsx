import Planner from './Planner'
import Bookmark from './Bookmark'
import { lazy, Suspense, useState } from 'react'
import { ChartNoAxesColumn, ArrowRight, BookOpen, Brain, Sparkles } from 'lucide-react'

const Trend = lazy(() => import('./Trend'))

export default function Library({ revision, list, saved, ...props }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState(saved ? 'Bookmarked' : 'All quizzes')

  const items = revision
    ? list.filter((q) => q.round && !q.completedAt)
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
      <div className="planner-line">
        <h1>{revision ? 'Smart Revision' : 'My quizzes'}</h1>
        {!revision && (
          <a href="#insights" className="secondary">
            <ChartNoAxesColumn size={17} />
            Learning insights
          </a>
        )}
      </div>
      <p className="mt-2 mb-7">
        {revision
          ? 'Review mistakes first. Successful recall rounds extend the time between reviews.'
          : 'Resume a quiz or review your previous answers.'}
      </p>
      {revision && (!!props.plans.length || !!items.length) && <Planner list={list} {...props} />}
      {revision && !!items.length && <h3 className="mb-4">In progress</h3>}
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
      {!items.length && ((revision && !props.plans.length) || !list.length) && (
        <div className="panel empty">
          {revision ? <Brain /> : <BookOpen />}
          <h2>{revision ? 'No scheduled reviews' : 'No quizzes yet'}</h2>
          <p>
            {revision
              ? 'Complete a quiz to start your study schedule.'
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
              · {q.difficulty} ·{' '}
              {q.recall ? 'Recall' : q.round ? 'Revision ' + q.round : q.sample ? 'Practice' : 'AI quiz'}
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
            <p>
              {q.completedAt
                ? q.score + '/' + q.count + ' correct · ' + Math.round((100 * q.score) / q.count) + '%'
                : q.count + ' questions · In progress'}
            </p>
          </div>
          <a className="secondary" href={'#quiz/' + q.id}>
            {q.completedAt ? 'Review' : 'Resume'}
            <ArrowRight />
          </a>
        </article>
      ))}
    </div>
  )
}
