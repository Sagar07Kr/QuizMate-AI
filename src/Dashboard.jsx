import { Plan } from './Study'
import PdfInput from './PdfInput'
import { useState } from 'react'
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ChevronRight,
  CircleCheck,
  FileText,
  FileUp,
  Bookmark,
  Brain,
  Layers,
  Lightbulb,
  LoaderCircle,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react'

const presets = [
  ['javascript', 'JavaScript basics', 'JS'],
  ['space', 'Solar system', '🪐'],
  ['geography', 'World geography', '🌍'],
]
const suggestions = ['Photosynthesis', 'Python', 'World history']
const levels = ['Easy', 'Medium', 'Hard']

function CreateQuiz({ run, busy }) {
  const [pdf, setPdf] = useState(null)
  const [mode, setMode] = useState('topic')
  const [topic, setTopic] = useState('')
  const [notes, setNotes] = useState('')
  const [count, setCount] = useState(5)
  const [difficulty, setDifficulty] = useState('Medium')
  const isTopic = mode === 'topic'
  const input = isTopic ? topic : notes
  const props = {
    id: 'material',
    required: true,
    value: input,
    onChange: (e) => (isTopic ? setTopic : setNotes)(e.target.value),
  }
  return (
    <form
      className="panel generator"
      onSubmit={(e) => {
        e.preventDefault()
        if (mode === 'pdf' && !pdf) return
        run(
          'create',
          '/quizzes',
          mode === 'pdf'
            ? { mode: 'notes', count, difficulty, ...pdf }
            : { mode, input, count, difficulty }
        )
      }}
    >
      <h2>
        <Sparkles className="accent" size={23} />
        Create a quiz
      </h2>
      <div className="segmented">
        <button type="button" aria-pressed={isTopic} onClick={() => setMode('topic')}>
          <Lightbulb />
          By topic
        </button>
        <button type="button" aria-pressed={mode === 'notes'} onClick={() => setMode('notes')}>
          <FileText />
          From notes
        </button>
        <button
          type="button"
          aria-pressed={mode === 'pdf'}
          onClick={() => {
            if (mode !== 'pdf') setPdf(null)
            setMode('pdf')
          }}
        >
          <FileUp />
          PDF
        </button>
      </div>
      {mode === 'pdf' ? (
        <PdfInput onChange={setPdf} />
      ) : (
        <div className="material">
          <label htmlFor="material">{isTopic ? 'Quiz topic' : 'Study notes'}</label>
          {isTopic ? (
            <input {...props} minLength={2} maxLength={120} placeholder="e.g. The French Revolution" />
          ) : (
            <textarea
              {...props}
              minLength={40}
              maxLength={12000}
              rows={4}
              placeholder="Paste your notes here (at least 40 characters)…"
            />
          )}
          {isTopic ? (
            <div className="suggestions">
              <span>Try</span>
              {suggestions.map((s) => (
                <button type="button" key={s} onClick={() => setTopic(s)}>
                  {s}
                </button>
              ))}
            </div>
          ) : (
            <p className="note">
              Sent to Gemini for this quiz. Leave out private details. {notes.length.toLocaleString()} /
              12,000
            </p>
          )}
        </div>
      )}
      <fieldset>
        <legend>Difficulty</legend>
        <div className="options">
          {levels.map((level, i) => (
            <button
              type="button"
              key={level}
              aria-pressed={level === difficulty}
              onClick={() => setDifficulty(level)}
            >
              <span className={'bars level' + i} aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              {level}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Number of questions</legend>
        <div className="options">
          {[5, 10, 15, 20].map((n) => (
            <button type="button" key={n} aria-pressed={count === n} onClick={() => setCount(n)}>
              {n}
            </button>
          ))}
        </div>
      </fieldset>
      <button className="primary w-full" disabled={!!busy || (mode === 'pdf' && !pdf)}>
        {busy === 'create' ? (
          <>
            <LoaderCircle className="animate-spin" />
            Generating quiz…
          </>
        ) : (
          <>
            <Sparkles size={19} />
            Generate quiz
          </>
        )}
      </button>
    </form>
  )
}

export function Progress({ list }) {
  const completed = list.filter((q) => q.completedAt)
  const total = completed.reduce((n, q) => n + q.count, 0)
  const score = completed.reduce((n, q) => n + q.score, 0)
  const metrics = [
    [Layers, completed.length, 'Quizzes', 'purple'],
    [Target, total ? Math.round((100 * score) / total) + '%' : '0%', 'Accuracy', 'teal'],
    [CircleCheck, score, 'Correct', 'orange'],
  ]
  return (
    <section className="panel progress">
      <h2>
        <BarChart3 className="accent" />
        Your progress
      </h2>
      <div className="metrics">
        {metrics.map(([Icon, n, label, color]) => (
          <div key={label}>
            <span className={'tile ' + color}>
              <Icon size={21} />
            </span>
            <b>{n}</b>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <a className="progress-link" href="#quizzes">
        View quiz history
        <ArrowRight size={16} />
      </a>
    </section>
  )
}

function Practice({ run, busy }) {
  return (
    <section className="panel practice">
      <h2>
        <Zap className="accent" />
        Quick practice
      </h2>
      {presets.map(([sample, title, icon]) => (
        <button
          key={sample}
          className="row"
          disabled={!!busy}
          onClick={() => run(sample, '/quizzes', { sample })}
        >
          <span className={'sample ' + sample}>{icon}</span>
          <span className="flex-1">
            {title}
            <small>5 questions · Easy</small>
          </span>
          {busy === sample ? <LoaderCircle className="animate-spin" /> : <ChevronRight size={18} />}
        </button>
      ))}
    </section>
  )
}

function Week({ list, goal, edit, plans }) {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  const week = list.filter((q) => q.completedAt && new Date(q.completedAt) >= start)
  const due =
    plans.filter((p) => p.due).reduce((n, p) => n + p.count, 0) +
    list.filter((q) => q.round && !q.completedAt).reduce((n, q) => n + q.count, 0)
  const saved = list.filter((q) => q.bookmarked).length
  return (
    <section className="week panel">
      <button className="weekly" onClick={edit} title="Edit weekly goal">
        <Target size={20} />
        <span>Weekly goal</span>
        <strong>
          {week.length} / {goal}
        </strong>
        <span className="meter">
          <i style={{ width: Math.min(100, (week.length / goal) * 100) + '%' }} />
        </span>
      </button>
      <a href="#revision">
        <Brain size={19} />
        {due} to revise
      </a>
      <a href="#saved">
        <Bookmark size={18} />
        {saved} saved
      </a>
    </section>
  )
}

export default function Dashboard({ list, name, run, busy, goal, edit, plans }) {
  const unfinished = list.find((q) => !q.completedAt)
  return (
    <>
      <section className="hero">
        <div>
          <h1>
            Ready to learn
            {name === 'Learner' ? (
              '?'
            ) : (
              <>
                , <span>{name}?</span>
              </>
            )}
          </h1>
          <p>Turn a topic, notes or a PDF into a personalized quiz.</p>
        </div>
        <img src="/study.svg" alt="" />
      </section>
      <Week plans={plans} list={list} goal={goal} edit={edit} />
      {unfinished && (
        <a className="resume" href={'#quiz/' + unfinished.id}>
          <BookOpen size={19} />
          <span className="truncate">Continue {unfinished.title}</span>
          <ArrowRight size={18} />
        </a>
      )}
      <Plan plan={plans[0]} run={run} busy={busy} compact />
      <div className="dashboard">
        <CreateQuiz run={run} busy={busy} />
        <aside>
          <Progress list={list} />
          <Practice run={run} busy={busy} />
        </aside>
      </div>
    </>
  )
}
