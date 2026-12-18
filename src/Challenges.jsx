import { useEffect, useState } from 'react'
import { Trophy, Users, Copy, RefreshCw, ArrowRight } from 'lucide-react'

export default function Challenges({ api, list, busy, run }) {
  const [rooms, setRooms] = useState(null)
  const [status, setStatus] = useState('')
  const [pending, setPending] = useState(false)
  const [code, setCode] = useState('')
  const [confirm, setConfirm] = useState(null)
  async function refresh(action, body) {
    setPending(true)
    setStatus('')
    try {
      if (body) await api('/challenges' + action, body)
      setRooms(await api('/challenges'))
      setConfirm(null)
    } catch (e) {
      setStatus(e.message)
    } finally {
      setPending(false)
    }
  }
  useEffect(() => {
    refresh()
  }, [])
  const choices = list.filter(
    (q) => q.completedAt && !q.round && !q.challenge && !rooms?.some((r) => r.id === q.id)
  )
  return (
    <div className="challenges">
      <h1>Challenges</h1>
      <p className="mt-2 mb-6">
        Take the same quiz with friends. Compare first attempts on a shared leaderboard.
      </p>
      <div className="grid gap-5 md:grid-cols-2">
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault()
            refresh('', { id: e.currentTarget.elements.quiz.value })
          }}
        >
          <h2>
            <Trophy />
            Host a challenge
          </h2>
          <p>
            Anyone with the code can see the title, questions, choices and explanations. Check for
            personal details before sharing.
          </p>
          <select required name="quiz" aria-label="Completed quiz" disabled={!choices.length}>
            {!choices.length && <option value="">No unshared quizzes available</option>}
            {choices.map((q) => (
              <option key={q.id} value={q.id}>
                {q.title} · {q.count} questions · {new Date(q.createdAt).toLocaleDateString()}
              </option>
            ))}
          </select>
          {choices.length ? (
            <button className="primary" disabled={pending || !rooms}>
              Create invite code
            </button>
          ) : (
            <a href="#home" className="secondary">
              Create a quiz
            </a>
          )}
        </form>
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault()
            run('join', '/challenges/join', { code })
          }}
        >
          <h2>
            <Users />
            Join a challenge
          </h2>
          <p>
            Enter your host’s code. Your score appears under a player number. Rejoining resumes your
            original attempt.
          </p>
          <input
            aria-label="Invite code"
            placeholder="12-character invite code"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.trim().toUpperCase())}
            maxLength={12}
            pattern="[A-F0-9]{12}"
          />
          <button className="primary" disabled={!!busy || code.length !== 12}>
            {busy === 'join' ? 'Joining…' : 'Join quiz'}
            <ArrowRight size={18} />
          </button>
        </form>
      </div>
      <div className="flex items-center justify-between my-6">
        <h2>My challenges</h2>
        <button className="secondary" disabled={pending} onClick={() => refresh()}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>
      <p role="status">{status}</p>
      {!rooms?.length && (
        <p className="panel">
          {rooms
            ? 'Host or join a challenge to see scores here.'
            : pending
              ? 'Loading challenges…'
              : 'Refresh to try again.'}
        </p>
      )}
      {rooms?.map((room) => (
        <article key={room.id} className="panel mb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <small>
                {room.host ? 'Hosting' : 'Playing'} · {room.results.length} of {room.joined} submitted
              </small>
              <h3 className="mt-1">{room.title}</h3>
            </div>
            {room.host ? (
              room.code ? (
                <div className="flex gap-3 items-center flex-wrap">
                  <button
                    className="secondary font-mono"
                    aria-label={'Copy code ' + room.code}
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(room.code)
                        setStatus('Invite code copied.')
                      } catch {
                        setStatus('Copy this code manually — ' + room.code)
                      }
                    }}
                  >
                    {room.code}
                    <Copy size={16} />
                  </button>
                  {confirm === room.id ? (
                    <>
                      <button disabled={pending} onClick={() => refresh('/close', { id: room.id })}>
                        Close permanently
                      </button>
                      <button onClick={() => setConfirm(null)}>Cancel</button>
                    </>
                  ) : (
                    <button onClick={() => setConfirm(room.id)}>Close invites</button>
                  )}
                </div>
              ) : (
                <small>Invites closed</small>
              )
            ) : (
              <a className="secondary" href={'#quiz/' + room.id}>
                {room.completed ? 'Review answers' : 'Resume quiz'}
              </a>
            )}
          </div>
          {!room.results.length ? (
            <p className="mt-4">Waiting for the first score.</p>
          ) : (
            <table>
              <caption className="sr-only">Leaderboard for {room.title}</caption>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Player</th>
                  <th>Score</th>
                </tr>
              </thead>
              <tbody>
                {room.results.map((row) => (
                  <tr key={row.number} className={row.me ? 'mine' : ''}>
                    <td>#{row.rank}</td>
                    <td>
                      Player {row.number}
                      {row.me ? ' (you)' : ''}
                    </td>
                    <td>
                      {row.score} / {room.count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </article>
      ))}
    </div>
  )
}
