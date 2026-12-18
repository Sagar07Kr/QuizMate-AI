import { Plan, Tutor } from './Study'
import Bookmark from './Bookmark'
import { useState, useEffect } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleCheck,
  CircleX,
  Clock3,
  LoaderCircle,
  RotateCcw,
  Sparkles,
} from 'lucide-react'

const clock = (seconds) =>
  [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':')

export function Revise({ quiz, list, run, busy }) {
  const next = list.find((q) => q.parent === quiz.id)
  if (next)
    return (
      <a className="primary" href={'#quiz/' + next.id}>
        {next.completedAt ? 'View revision results' : 'Resume revision'}
        <ArrowRight />
      </a>
    )
  return (
    <button
      className="primary"
      disabled={!!busy}
      onClick={() => run(quiz.id, '/quizzes/' + quiz.id + '/revise', {})}
    >
      {busy === quiz.id ? (
        <>
          <LoaderCircle className="animate-spin" />
          Preparing…
        </>
      ) : (
        <>
          <RotateCcw size={18} />
          Start Smart Revision
        </>
      )}
    </button>
  )
}

function Recovery({ quiz, list }) {
  const parent = list.find((item) => item.id === quiz.parent)
  if (!parent || quiz.recall) return null
  const pending = new Set(quiz.missed)
  const recovered = [...new Set(parent.missed)].filter((name) => !pending.has(name))
  return (
    <div className="recovery">
      <h3>Revision progress</h3>
      <p>
        {parent.missed.length} missed before · {quiz.missed.length} remaining
      </p>
      <div className="track">
        <div style={{ width: (100 * quiz.score) / quiz.count + '%' }} />
      </div>
      {recovered.length > 0 && (
        <div className="flex items-center gap-2">
          <CircleCheck size={18} className="correct" />
          Correct this round — {recovered.join(', ')}
        </div>
      )}
      <a className="back" href={'#quiz/' + parent.id}>
        <ArrowLeft size={16} />
        Compare with previous answers
      </a>
    </div>
  )
}

function Results({ quiz, ...props }) {
  const plan = props.plans.find((p) => p.id === quiz.id)
  useEffect(() => {
    if (props.focusNumber) document.getElementById('answer-' + props.focusNumber)?.focus()
  }, [props.focusNumber])
  const [onlyMissed, setOnlyMissed] = useState(false)
  const { questions, answers, score, count, seconds, missed } = quiz
  return (
    <>
      <section className="panel results">
        <div className="score" style={{ '--score': (score / count) * 100 + '%' }}>
          <b>{Math.round((score / count) * 100)}%</b>
        </div>
        <h1>{score === count ? 'Perfect score!' : 'Quiz complete'}</h1>
        <p>
          {score} of {count} correct · {clock(seconds)} elapsed
        </p>
        {quiz.challenge && (
          <a className="secondary mt-4" href="#challenges">
            View leaderboard
          </a>
        )}
        {quiz.parent && <Recovery quiz={quiz} list={props.list} />}
        {missed.length > 0 && (
          <div className="focus-box">
            <h3>Focus for your next round</h3>
            <p>{[...new Set(missed)].join(' · ')}</p>
            {plan && <p>Next difficulty · {plan.difficulty}</p>}
            <Revise quiz={quiz} {...props} />
          </div>
        )}
        {!missed.length && (
          <a className="primary mt-5" href="#home">
            <Sparkles />
            Create another quiz
          </a>
        )}
      </section>
      {plan?.kind === 'recall' && (
        <div className="mt-4">
          <Plan plan={plan} {...props} />
        </div>
      )}
      <div className="mt-8 mb-4 flex flex-wrap justify-between items-center gap-2">
        <h2>Answer review</h2>
        <a className="study-label" href="#insights">
          Learning insights <ArrowRight size={16} />
        </a>
        {missed.length > 0 && (
          <button
            className="secondary"
            aria-pressed={onlyMissed}
            onClick={() => setOnlyMissed(!onlyMissed)}
          >
            {onlyMissed ? 'Show all answers' : 'Missed only (' + missed.length + ')'}
          </button>
        )}
      </div>
      {questions.map((q, i) => {
        const right = answers[i] === q.answer
        if (onlyMissed && right) return null
        return (
          <article id={'answer-' + (i + 1)} tabIndex={-1} className="panel review mb-4" key={i}>
            <div className={right ? 'correct' : 'incorrect'}>
              {right ? <CircleCheck /> : <CircleX />}
              {q.concept}
            </div>
            <h3>
              {i + 1}. {q.prompt}
            </h3>
            {!right && <p>Your answer — {q.options[answers[i]]}</p>}
            <p className="font-bold">Correct answer — {q.options[q.answer]}</p>
            <p>{q.explanation}</p>
            {q.source && (
              <blockquote>
                <strong>
                  {quiz.document
                    ? quiz.document.name + (q.page ? ' · Page ' + q.page : '')
                    : 'From your notes'}
                </strong>
                “{q.source}”
              </blockquote>
            )}
            <Tutor quiz={quiz} index={i} api={props.api} />
          </article>
        )
      })}
    </>
  )
}

function Play({ quiz, run, busy }) {
  const key = 'attempt-' + quiz.id
  const [{ answers, index, seconds }, setState] = useState(
    () =>
      JSON.parse(localStorage.getItem(key)) || {
        index: 0,
        answers: Array(quiz.count).fill(null),
        seconds: 0,
      }
  )
  const question = quiz.questions[index]
  const answered = answers.filter((a) => a !== null).length
  const final = index === quiz.count - 1
  useEffect(() => {
    const timer = setInterval(() => setState((prev) => ({ ...prev, seconds: prev.seconds + 1 })), 1000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify({ answers, index, seconds }))
  }, [key, answers, index, seconds])
  function move(to) {
    setState((prev) => ({ ...prev, index: to }))
  }
  function select(option) {
    setState((prev) => ({ ...prev, answers: answers.map((a, i) => (i === index ? option : a)) }))
  }
  function next() {
    if (!final) move(index + 1)
    else if (answered < quiz.count) move(answers.indexOf(null))
    else run('submit', '/quizzes/' + quiz.id + '/submit', { answers, seconds })
  }
  return (
    <section className="panel play">
      <div className="flex items-center justify-between">
        <b className="accent">
          Question {index + 1} of {quiz.count}
        </b>
        <span className="flex items-center gap-2 tabular-nums">
          <Clock3 size={17} />
          {clock(seconds)}
        </span>
      </div>
      <div className="track">
        <div style={{ width: (answered / quiz.count) * 100 + '%' }} />
      </div>
      <h2>{question.prompt}</h2>
      <div className="answers">
        {question.options.map((option, i) => (
          <button
            key={i}
            disabled={!!busy}
            aria-pressed={answers[index] === i}
            onClick={() => select(i)}
          >
            <span>{'ABCD'[i]}</span>
            {option}
            {answers[index] === i && <Check className="ml-auto" size={18} />}
          </button>
        ))}
      </div>
      <div className="flex gap-2 flex-wrap mb-6">
        {answers.map((a, i) => (
          <button
            key={i}
            className={'jump ' + (a !== null ? 'done' : '')}
            aria-current={index === i ? 'step' : undefined}
            aria-label={'Question ' + (i + 1) + (a !== null ? ', answered' : '')}
            onClick={() => move(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <button className="secondary" onClick={() => move(index - 1)} disabled={index === 0}>
          <ArrowLeft />
          Back
        </button>
        <button className="primary" disabled={answers[index] === null || !!busy} onClick={next}>
          {final
            ? answered === quiz.count || (answered === quiz.count - 1 && answers[index] === null)
              ? 'Submit quiz'
              : 'Next unanswered'
            : 'Next'}
          <ArrowRight />
        </button>
      </div>
    </section>
  )
}

export default function Quiz({ quiz, ...props }) {
  return (
    <div className="narrow">
      <a className="back" href={quiz.completedAt ? '#quizzes' : '#home'}>
        <ArrowLeft size={16} />
        {quiz.completedAt ? 'My quizzes' : 'Save and exit'}
      </a>
      <div className="quiz-heading">
        <h2>
          {quiz.title}
          <Bookmark quiz={quiz} toggle={props.toggle} />
        </h2>
        <span>{quiz.recall ? 'Recall' : quiz.round ? 'Revision ' + quiz.round : quiz.difficulty}</span>
      </div>
      {quiz.completedAt ? <Results quiz={quiz} {...props} /> : <Play quiz={quiz} {...props} />}
    </div>
  )
}
