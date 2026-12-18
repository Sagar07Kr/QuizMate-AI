import { useState } from 'react'
import { Brain, CalendarDays, MessageCircle, Send, LoaderCircle } from 'lucide-react'

export function Plan({ plan, run, busy, compact = false }) {
  if (!plan) return null
  const retry = plan.kind === 'retry'
  const date = new Date(plan.dueAt).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
  const label = retry ? 'Review mistakes' : plan.due ? 'Start recall' : 'Practice early'
  return (
    <section className="study-plan panel">
      <div className="min-w-0 flex-1">
        <div className="study-label">
          {retry ? <Brain size={17} /> : <CalendarDays size={17} />}
          {retry ? 'Recommended revision' : plan.due ? 'Recall due' : 'Next recall · ' + date}
        </div>
        <h3>{plan.title}</h3>
        <p>
          {plan.score}/{plan.total} correct · {plan.count} {plan.count === 1 ? 'question' : 'questions'}{' '}
          ·{' '}
          {plan.previous === plan.difficulty ? plan.difficulty : plan.previous + ' → ' + plan.difficulty}
        </p>
        <p className="topics">
          {plan.concepts.slice(0, 3).join(' · ')}
          {plan.concepts.length > 3 ? ' +' + (plan.concepts.length - 3) : ''}
        </p>
        {!compact && !retry && (
          <small>
            Review interval · {plan.days} {plan.days === 1 ? 'day' : 'days'}.{' '}
            {plan.days === 30
              ? 'A perfect round keeps the 30-day interval.'
              : plan.due
                ? 'A perfect round extends the interval.'
                : 'Early practice keeps the current interval.'}
          </small>
        )}
      </div>
      <button
        className={plan.due ? 'primary' : 'secondary'}
        disabled={!!busy}
        onClick={() => run(plan.id, '/quizzes/' + plan.id + (retry ? '/revise' : '/recall'), {})}
      >
        {busy === plan.id ? (
          <>
            <LoaderCircle className="animate-spin" />
            Preparing…
          </>
        ) : (
          label
        )}
      </button>
    </section>
  )
}

export function Tutor({ quiz, index, api }) {
  const [open, setOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  async function submit(e) {
    e.preventDefault()
    setPending(true)
    setError('')
    setAnswer(null)
    try {
      setAnswer(await api('/quizzes/' + quiz.id + '/tutor', { index, question }))
    } catch (e) {
      setError(e.message)
    } finally {
      setPending(false)
    }
  }
  return (
    <div className="tutor">
      <button aria-expanded={open} onClick={() => setOpen(!open)}>
        <MessageCircle size={17} /> {open ? 'Close tutor' : 'Ask AI tutor'}
      </button>
      {open && (
        <form onSubmit={submit}>
          <label htmlFor={'tutor-' + index}>Ask about question {index + 1}</label>
          <div className="ask-line">
            <input
              id={'tutor-' + index}
              placeholder="Why is this answer correct?"
              value={question}
              required
              maxLength={500}
              onChange={(e) => setQuestion(e.target.value)}
            />
            <button disabled={pending || !question.trim()} className="primary" aria-label="Ask tutor">
              {pending ? <LoaderCircle className="animate-spin" /> : <Send />}
            </button>
          </div>
          <small>
            Gemini receives your question and up to three relevant items from this quiz, including
            excerpts.
          </small>
          {error && <p role="alert">{error}</p>}
          {answer && (
            <div className="tutor-answer" aria-live="polite">
              <p>{answer.answer}</p>
              {!answer.sources.length && <small>No quiz source cited.</small>}
              {answer.sources.map((s) => (
                <details key={s.number}>
                  <summary>
                    Q{s.number} · {s.concept}
                    {s.page ? ' · Page ' + s.page : ''}
                  </summary>
                  <p>{s.text}</p>
                </details>
              ))}
            </div>
          )}
        </form>
      )}
    </div>
  )
}
