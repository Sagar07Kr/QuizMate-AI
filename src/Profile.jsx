import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
export default function Profile({ profile, setProfile, close, api }) {
  const dialog = useRef(null)

  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  useEffect(() => {
    dialog.current.showModal()
  }, [])
  async function logout() {
    setPending(true)
    try {
      await api('/auth/logout', {})
      location.hash = 'home'
      location.reload()
    } catch (e) {
      setError(e.message)
      setPending(false)
    }
  }
  async function save(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setPending(true)
    try {
      const data = await api('/profile', { name: form.get('name'), goal: Number(form.get('goal')) })
      setProfile({ ...profile, ...data })
      close()
    } catch (e) {
      setError(e.message)
      setPending(false)
    }
  }
  return (
    <dialog ref={dialog} className="panel" onClose={close} aria-label="Study profile">
      <form onSubmit={save}>
        <h2>
          Study profile
          <button type="button" aria-label="Close" className="ml-auto" onClick={close}>
            <X />
          </button>
        </h2>
        <label className="mt-6" htmlFor="name">
          Display name
        </label>
        <input id="name" name="name" maxLength={24} defaultValue={profile.name} required />
        <label className="mt-4" htmlFor="goal">
          Weekly goal in quizzes
        </label>
        <input
          type="number"
          name="goal"
          id="goal"
          min={1}
          max={50}
          defaultValue={profile.goal}
          required
        />
        <button disabled={pending} className="primary w-full mt-5">
          Save changes
        </button>
      </form>
      <div className="account">
        <p className="break-all">
          {profile.email} · {profile.role === 'admin' ? 'Admin' : 'Consumer'}
        </p>
        {profile.role === 'admin' && (
          <a href="#admin" onClick={close} className="accent font-bold">
            Admin overview
          </a>
        )}
        <button disabled={pending} className="secondary" onClick={logout}>
          Sign out
        </button>
        {error && <p role="alert">{error}</p>}
      </div>
    </dialog>
  )
}
