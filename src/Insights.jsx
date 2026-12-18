import { useState } from 'react'
import { ArrowLeft, ArrowUpRight, ChartNoAxesColumn, ChevronDown } from 'lucide-react'
import { performanceReport } from './performance'

const percent = ({ correct, total }) => (total ? Math.round((100 * correct) / total) + '%' : '—')

export default function Insights({ list }) {
  const [days, setDays] = useState(0)
  const [query, setQuery] = useState('')
  const report = performanceReport(list, days)
  const matches = report.concepts.filter((c) =>
    c.label.toLowerCase().includes(query.trim().toLowerCase())
  )
  return (
    <div className="narrow insights">
      <a className="back" href="#quizzes">
        <ArrowLeft size={16} />
        My quizzes
      </a>
      <div className="planner-line mb-5">
        <h1>Learning insights</h1>
        <div className="period" role="group" aria-label="Report period">
          {[
            [7, '7 days'],
            [30, '30 days'],
            [0, 'All time'],
          ].map(([value, text]) => (
            <button key={value} aria-pressed={days === value} onClick={() => setDays(value)}>
              {text}
            </button>
          ))}
        </div>
      </div>
      {!report.total ? (
        <section className="panel empty">
          <ChartNoAxesColumn />
          <h2>No completed rounds in this period</h2>
          <a className="secondary mt-4" href="#home">
            Start a quiz
          </a>
        </section>
      ) : (
        <>
          <section className="panel mb-5">
            <div className="insight-summary">
              <div>
                <b>{percent(report)}</b>
                <small>Accuracy</small>
              </div>
              <div>
                <b>
                  {report.correct}/{report.total}
                </b>
                <small>Correct answers</small>
              </div>
              <div>
                <b>{report.count}</b>
                <small>Rounds</small>
              </div>
            </div>
            <h2 className="mt-6 mb-4">Accuracy by round type</h2>
            {report.types.map((t) => (
              <div className="insight-bar" key={t.label}>
                <span>{t.label}</span>
                <div className="track">
                  <div style={{ width: t.total ? percent(t) : '0%' }} />
                </div>
                <span>
                  {t.correct}/{t.total}
                </span>
                <b>{percent(t)}</b>
              </div>
            ))}
            <p className="mt-4 text-xs">
              Each answer counts once. Revision targets mistakes, while recall covers the original set.
              The rounds can differ in difficulty.
            </p>
          </section>
          <section className="panel">
            <h2>Concept breakdown</h2>
            <p className="mt-2">
              Lowest accuracy first. Expand a concept to revisit individual answers.
            </p>
            <input
              className="my-4"
              type="search"
              placeholder="Search concepts"
              aria-label="Search concepts"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {!matches.length && <p>No matching concepts.</p>}
            {matches.map((c) => (
              <details key={c.label}>
                <summary>
                  <span>{c.label}</span>
                  <small>
                    {c.correct}/{c.total}
                  </small>
                  <b>{percent(c)}</b>
                  <ChevronDown size={17} />
                </summary>
                {c.history.map((h) => (
                  <a
                    className="insight-answer"
                    key={h.id + '-' + h.number}
                    href={'#quiz/' + h.id + '/' + h.number}
                  >
                    <div>
                      <strong>
                        {h.title} · Q{h.number}
                      </strong>
                      <small>
                        {new Date(h.completedAt).toLocaleDateString()} · {h.type}
                      </small>
                    </div>
                    <span className={h.correct ? 'correct' : 'incorrect'}>
                      {h.correct ? 'Correct' : 'Missed'}
                    </span>
                    <ArrowUpRight size={16} />
                  </a>
                ))}
              </details>
            ))}
          </section>
        </>
      )}
    </div>
  )
}
