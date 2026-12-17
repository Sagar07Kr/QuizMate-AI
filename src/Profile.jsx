import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'

let googleScript
function loadGoogle() {
  if (!googleScript)
    googleScript = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.onload = resolve
      script.onerror = () => {
        googleScript = null
        reject(new Error('Could not load Google sign-in. Please reopen your profile to retry.'))
      }
      document.head.append(script)
    })
  return googleScript
}

export default function Profile({ profile, setProfile, close, api }) {
  const dialog = useRef(null)
  const googleButton = useRef(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  async function authenticate(action, values) {
    setPending(true)
    try {
      await api('/auth/' + action, values)
      if (action === 'logout') window.google?.accounts.id.disableAutoSelect()
      location.hash = 'home'
      location.reload()
    } catch (e) {
      setError(e.message)
      setPending(false)
    }
  }
  useEffect(() => {
    dialog.current.showModal()
    let active = true
    if (profile.clientId && !profile.signedIn)
      loadGoogle()
        .then(() => {
          if (!active) return
          const identity = window.google.accounts.id
          identity.initialize({
            client_id: profile.clientId,
            callback: ({ credential }) => {
              if (active) authenticate('google', { credential })
            },
          })
          identity.renderButton(googleButton.current, {
            theme: 'outline',
            size: 'large',
            shape: 'pill',
            width: 250,
          })
        })
        .catch((e) => setError(e.message))
    return () => {
      active = false
    }
  }, [])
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
        {profile.signedIn ? (
          <>
            <p>Google account connected. Your quiz library, bookmarks and goals sync across devices.</p>
            <button disabled={pending} className="secondary" onClick={() => authenticate('logout', {})}>
              Sign out
            </button>
          </>
        ) : (
          <>
            <p>Guest progress stays in this browser. Signing in opens a separate Google profile.</p>
            {profile.clientId ? (
              <div ref={googleButton} />
            ) : (
              <p>Google sign-in is disabled until a web client ID is configured.</p>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </dialog>
  )
}
