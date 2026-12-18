import Insights from './Insights'
import Challenges from './Challenges'
import { SignIn, Admin } from './SignIn'
import { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, Brain, Trophy, ChevronDown, LayoutDashboard, Moon, Sun, X } from 'lucide-react'
import Profile from './Profile'
import Dashboard from './Dashboard'
import Library from './Library'
import Quiz from './Quiz'
import '@fontsource-variable/plus-jakarta-sans'
import './styles.css'

const pages = [
  ['home', 'Dashboard', LayoutDashboard],
  ['quizzes', 'My quizzes', BookOpen],
  ['revision', 'Smart Revision', Brain],
  ['challenges', 'Challenges', Trophy],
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
  if (response.status === 401 && !path.startsWith('/auth/')) location.reload()
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Request failed. Please try again.')
  return result
}

function Header({ page, profile, setProfile, editing, setEditing }) {
  const [dark, setDark] = useState(localStorage.getItem('theme') === 'dark')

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
          <button aria-label="Edit profile" onClick={() => setEditing(true)}>
            <b>{profile.name[0].toUpperCase()}</b>
            <span className="text-sm font-semibold">
              {profile.role === 'admin' ? 'Admin' : 'Profile'}
            </span>
            <ChevronDown size={16} />
          </button>
        </div>
        {editing && (
          <Profile profile={profile} setProfile={setProfile} close={() => setEditing(false)} api={api} />
        )}
      </div>
    </header>
  )
}

function App() {
  const [page, setPage] = useState(route)
  const [schedule, setPlans] = useState([])
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const timer = setInterval(tick, 30000)
    window.addEventListener('focus', tick)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', tick)
    }
  }, [])
  const plans = schedule.map((plan) => ({ ...plan, due: plan.due || Date.parse(plan.dueAt) <= now }))
  const [list, setList] = useState([])
  const [quiz, setQuiz] = useState(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [profile, setProfile] = useState(null)
  const [editing, setEditing] = useState(false)
  useEffect(() => {
    api('/profile')
      .then(setProfile)
      .catch((e) => setError(e.message))
  }, [])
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
    if (!profile?.signedIn) return
    let mounted = true
    document.title = (pages.find(([key]) => key === page)?.[1] || 'Quiz') + ' · QuizMate AI'
    function refreshPlan() {
      api('/study')
        .then((data) => {
          if (mounted) setPlans(data)
        })
        .catch((e) => {
          if (mounted) setError(e.message)
        })
    }
    refreshPlan()
    window.addEventListener('focus', refreshPlan)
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
      window.removeEventListener('focus', refreshPlan)
    }
  }, [page, quiz?.completedAt, profile])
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
  async function toggle(q) {
    try {
      const saved = await api('/quizzes/' + q.id + '/bookmark', { bookmarked: !q.bookmarked })
      setList((prev) => prev.map((item) => (item.id === q.id ? saved : item)))
      setQuiz((prev) => (prev?.id === q.id ? { ...prev, bookmarked: saved.bookmarked } : prev))
    } catch (e) {
      setError(e.message)
    }
  }
  if (!profile)
    return (
      <main className="wrap">
        {error || 'Opening your study space…'}
        {error && (
          <button className="secondary mt-4" onClick={() => location.reload()}>
            Retry
          </button>
        )}
      </main>
    )
  if (!profile.signedIn) return <SignIn api={api} />
  const props = { list, run, busy, toggle, plans, api }
  return (
    <>
      <Header
        page={id || page === 'saved' || page === 'insights' ? 'quizzes' : page}
        profile={profile}
        setProfile={setProfile}
        editing={editing}
        setEditing={setEditing}
      />
      <main className="wrap">
        {error && (
          <div className="alert" role="alert">
            {error}
            <button aria-label="Dismiss" onClick={() => setError('')}>
              <X size={18} />
            </button>
          </div>
        )}
        {page === 'admin' && profile.role === 'admin' ? (
          <Admin api={api} />
        ) : page === 'insights' ? (
          <Insights list={list} />
        ) : page === 'challenges' ? (
          <Challenges {...props} />
        ) : id ? (
          quiz?.id === id ? (
            <Quiz focusNumber={Number(page.split('/')[2])} quiz={quiz} key={page} {...props} />
          ) : (
            !error && <p>Loading quiz…</p>
          )
        ) : ['revision', 'quizzes', 'saved'].includes(page) ? (
          <Library saved={page === 'saved'} key={page} revision={page === 'revision'} {...props} />
        ) : (
          <Dashboard name={profile.name} goal={profile.goal} edit={() => setEditing(true)} {...props} />
        )}
      </main>
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
