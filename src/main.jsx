import { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, Brain, ChevronDown, LayoutDashboard, Moon, Sun, X } from 'lucide-react'
import Dashboard from './Dashboard'
import Library from './Library'
import Quiz from './Quiz'
import '@fontsource-variable/plus-jakarta-sans'
import './styles.css'

const pages = [
  ['home', 'Dashboard', LayoutDashboard],
  ['quizzes', 'My quizzes', BookOpen],
  ['revision', 'Smart Revision', Brain],
]
const route = () => location.hash.slice(1) || 'home'

async function api(path, body) {
  const response = await fetch(
    '/api' + path,
    body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {}
  )
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Request failed. Please try again.')
  return result
}

function Header({ page, name, rename }) {
  const [dark, setDark] = useState(localStorage.getItem('theme') === 'dark')
  const dialog = useRef(null)
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  }, [dark])
  return (
    <header>
      <div className="wrap topbar">
        <a className="logo" href="#home">
          <img width="40" height="40" src="/logo.svg" alt="" />
          QuizMate<span>AI</span>
        </a>
        <nav>
          {pages.map(([id, label, Icon]) => (
            <a key={id} aria-current={page === id ? 'page' : undefined} href={'#' + id}>
              <Icon size={19} />
              {label}
            </a>
          ))}
        </nav>
        <div className="user">
          <button
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button aria-label="Edit profile" onClick={() => dialog.current.showModal()}>
            <b>{name[0].toUpperCase()}</b>
            <ChevronDown size={16} />
          </button>
        </div>
        <dialog ref={dialog} className="panel">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const value = e.target.displayName.value.trim()
              if (!value) return
              rename(value)
              localStorage.setItem('displayName', value)
              dialog.current.close()
            }}
          >
            <h2>
              Study profile
              <button
                type="button"
                aria-label="Close"
                className="ml-auto"
                onClick={() => dialog.current.close()}
              >
                <X />
              </button>
            </h2>
            <label className="block mt-6" htmlFor="name">
              Display name
            </label>
            <input
              id="name"
              name="displayName"
              maxLength={20}
              defaultValue={name}
              required
              pattern=".*\S.*"
            />
            <p className="note">Your profile and quiz history are linked to this browser.</p>
            <button className="primary w-full mt-6">Save changes</button>
          </form>
        </dialog>
      </div>
    </header>
  )
}

function App() {
  const [page, setPage] = useState(route)
  const [list, setList] = useState([])
  const [quiz, setQuiz] = useState(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [name, rename] = useState(localStorage.getItem('displayName') || 'Learner')
  const id = page.startsWith('quiz/') && page.split('/')[1]
  useEffect(() => {
    function change() {
      setPage(route())
      setError('')
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    let mounted = true
    document.title = (pages.find(([key]) => key === page)?.[1] || 'Quiz') + ' · QuizMate AI'
    api('/quizzes')
      .then((data) => {
        if (mounted) setList(data)
      })
      .catch((e) => setError(e.message))
    if (id && id !== quiz?.id)
      api('/quizzes/' + encodeURIComponent(id))
        .then((data) => {
          if (mounted) setQuiz(data)
        })
        .catch((e) => setError(e.message))
    return () => {
      mounted = false
    }
  }, [page, quiz?.completedAt])
  async function run(action, path, body) {
    if (busy) return
    setError('')
    setBusy(action)
    try {
      const data = await api(path, body)
      if (data.completedAt) localStorage.removeItem('attempt-' + data.id)
      if (page === route()) {
        setQuiz(data)
        location.hash = 'quiz/' + data.id
        window.scrollTo(0, 0)
      } else setList(await api('/quizzes'))
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }
  const props = { list, run, busy }
  return (
    <>
      <Header page={id ? 'quizzes' : page} name={name} rename={rename} />
      <main className="wrap">
        {error && (
          <div className="alert" role="alert">
            {error}
            <button aria-label="Dismiss" onClick={() => setError('')}>
              <X size={18} />
            </button>
          </div>
        )}
        {id ? (
          quiz?.id === id ? (
            <Quiz quiz={quiz} key={id} {...props} />
          ) : (
            !error && <p>Loading quiz…</p>
          )
        ) : ['revision', 'quizzes'].includes(page) ? (
          <Library key={page} revision={page === 'revision'} {...props} />
        ) : (
          <Dashboard name={name} {...props} />
        )}
      </main>
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
