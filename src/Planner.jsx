import { useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Download, Flame } from 'lucide-react'
import { Plan } from './Study'
import { calendarFile, dayNumber, reviewDays, streaks } from './reviewCalendar.js'

function format(day, options) {
  return new Date(day * 86400000).toLocaleDateString(undefined, { timeZone: 'UTC', ...options })
}

function download(plans) {
  const file = new Blob([calendarFile(plans)], { type: 'text/calendar;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = 'quizmate-reviews.ics'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}

export default function Planner({ plans, list, run, busy }) {
  const [selected, select] = useState(null)
  const [offset, setOffset] = useState(0)
  const now = Date.now()
  const today = dayNumber(now)
  const groups = reviewDays(plans, now)
  const first = today + offset
  const last = Math.max(today, ...groups.keys())
  const { current, best, studiedToday } = streaks(list, now)
  const active = selected !== null && selected >= today ? selected : null
  const shown = active === null ? plans : groups.get(active) || []
  const scheduled = plans.filter((p) => Date.parse(p.dueAt) > now)
  const due = plans.length - scheduled.length
  function move(step) {
    const next = offset + step
    setOffset(next)
    select(
      Array.from({ length: 7 }, (_, i) => today + next + i).find((day) => groups.has(day)) ??
        today + next
    )
  }
  return (
    <>
      <section className="panel planner mb-5">
        <div className="planner-line">
          <h2>
            <CalendarDays size={20} />
            Study calendar
          </h2>
          <span className="streak">
            <Flame size={17} />
            {current} day{current === 1 ? '' : 's'} in a row · Best {best}
          </span>
        </div>
        <p className="mt-2">
          {studiedToday
            ? 'You studied today. '
            : current
              ? 'Complete a round today to keep your streak. '
              : 'Complete a quiz to start a streak. '}
          {due > 0 ? due + ' due now, including overdue reviews.' : 'No reviews due right now.'}
        </p>
        <div className="planner-line mt-5">
          <strong>
            {format(first, { month: 'short', day: 'numeric' })} –{' '}
            {format(first + 6, { month: 'short', day: 'numeric', year: 'numeric' })}
          </strong>
          <div className="flex items-center gap-3">
            <button aria-label="Previous week" disabled={!offset} onClick={() => move(-7)}>
              <ChevronLeft />
            </button>
            <button
              onClick={() => {
                setOffset(0)
                select(today)
              }}
            >
              Today
            </button>
            <button aria-label="Next week" disabled={first + 6 >= last} onClick={() => move(7)}>
              <ChevronRight />
            </button>
          </div>
        </div>
        <div className="review-week">
          {Array.from({ length: 7 }, (_, i) => {
            const day = first + i
            const count = groups.get(day)?.length || 0
            return (
              <button
                key={day}
                aria-current={day === today ? 'date' : undefined}
                aria-pressed={active === day}
                aria-label={format(day, { dateStyle: 'full' }) + ', ' + count + ' reviews'}
                onClick={() => select(active === day ? null : day)}
              >
                <span>{format(day, { weekday: 'short' })}</span>
                <b>{format(day, { day: 'numeric' })}</b>
                <span>{count || '–'}</span>
              </button>
            )
          })}
        </div>
        <div className="planner-line">
          <small>Reviews per day · Local time</small>
          <button
            className="study-label"
            disabled={!scheduled.length}
            onClick={() => download(scheduled)}
          >
            <Download size={16} />
            Export reminders ({scheduled.length})
          </button>
        </div>
        {!!scheduled.length && (
          <p className="mt-2 text-xs">
            Import the .ics file into your calendar for future reviews. It excludes quiz titles and won’t
            update automatically.
          </p>
        )}
      </section>
      <div className="planner-line mb-4" aria-live="polite">
        <h3>
          {active === null
            ? 'All reviews'
            : format(active, { weekday: 'short', day: 'numeric', month: 'short' })}{' '}
          · {shown.length}
        </h3>
        {active !== null && (
          <button
            className="study-label"
            onClick={() => {
              select(null)
              setOffset(0)
            }}
          >
            Show all reviews
          </button>
        )}
      </div>
      {!shown.length && (
        <p className="mb-4">
          {active === null ? 'No pending reviews.' : 'No reviews scheduled for this day.'}
        </p>
      )}
      {shown.map((plan) => (
        <Plan key={plan.id} plan={plan} run={run} busy={busy} />
      ))}
    </>
  )
}
