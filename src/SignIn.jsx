import { useState, useEffect } from 'react'
import { ShieldCheck, GraduationCap, Eye, EyeOff } from 'lucide-react'

export function SignIn({ api }) {
  const [role, setRole] = useState('consumer')
  const [register, setRegister] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [show, setShow] = useState(false)
  const admin = role === 'admin'
  function change(next, create = false) {
    setRole(next)
    setRegister(create)
    setError('')
    setShow(false)
  }
  async function submit(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    setPending(true)
    setError('')
    try {
      const result = await api(register ? '/auth/register' : '/auth/login', { ...data, role })
      location.hash = result.role === 'admin' ? 'admin' : 'home'
      location.reload()
    } catch (e) {
      setError(e.message)
      setPending(false)
    }
  }
  return (
    <main className="auth-shell">
      <section className="auth-card panel">
        <div className="auth-intro">
          <div className="logo">
            <img src="/logo.svg" width="40" alt="" />
            QuizMate<span>AI</span>
          </div>
          <div>
            <img src="/study.svg" alt="" />
            <h1>Make every quiz count.</h1>
            <p>Turn your notes into quizzes, revisit missed concepts and track your progress.</p>
          </div>
        </div>
        <form onSubmit={submit}>
          <h1>{register ? 'Create an account' : admin ? 'Admin sign in' : 'Welcome back'}</h1>
          <p>
            {admin
              ? 'View activity across QuizMate.'
              : register
                ? 'Save your quizzes and progress in one place.'
                : 'Sign in to continue your learning.'}
          </p>
          <div className="segmented">
            <button
              type="button"
              disabled={pending}
              aria-pressed={!admin}
              onClick={() => change('consumer')}
            >
              <GraduationCap />
              Consumer
            </button>
            <button
              type="button"
              disabled={pending}
              aria-pressed={admin}
              onClick={() => change('admin')}
            >
              <ShieldCheck />
              Admin
            </button>
          </div>
          {register && (
            <label>
              Display name
              <input required name="name" autoComplete="name" maxLength={24} />
            </label>
          )}
          <label>
            Email address
            <input
              type="email"
              required
              name="email"
              autoComplete="username"
              placeholder="you@example.com"
              maxLength={254}
            />
          </label>
          <label htmlFor="password">Password</label>
          <div className="pass-field">
            <input
              id="password"
              type={show ? 'text' : 'password'}
              required
              name="password"
              minLength={12}
              maxLength={128}
              autoComplete={register ? 'new-password' : 'current-password'}
              placeholder={register ? 'At least 12 characters' : 'Enter your password'}
            />
            <button
              type="button"
              aria-label={show ? 'Hide password' : 'Show password'}
              onClick={() => setShow(!show)}
            >
              {show ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          <button className="primary w-full" disabled={pending}>
            {pending
              ? 'Please wait…'
              : register
                ? 'Create account'
                : admin
                  ? 'Sign in as admin'
                  : 'Sign in'}
          </button>
          {admin ? (
            <p className="text-center">For existing administrators only.</p>
          ) : (
            <p className="text-center">
              {register ? 'Already registered? ' : 'New to QuizMate? '}
              <button
                disabled={pending}
                className="accent font-bold"
                type="button"
                onClick={() => change('consumer', !register)}
              >
                {register ? 'Sign in' : 'Create account'}
              </button>
            </p>
          )}
        </form>
      </section>
    </main>
  )
}

export function Admin({ api }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api('/admin/overview')
      .then(setData)
      .catch((e) => setError(e.message))
  }, [])
  return (
    <div className="narrow">
      <h1>Admin overview</h1>
      <p className="mt-2 mb-6">QuizMate activity across all accounts</p>
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <p>Loading…</p>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {Object.entries({
            Consumers: data.consumers,
            'Completed quizzes': data.completed,
            'Saved quizzes': data.bookmarked,
            'Revision rounds': data.revisions,
          }).map(([title, n]) => (
            <div className="panel" key={title}>
              <p>{title}</p>
              <b className="accent text-3xl">{n}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
