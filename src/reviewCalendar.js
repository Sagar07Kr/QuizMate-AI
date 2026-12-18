// Local calendar days stay consecutive across daylight-saving transitions.
export function dayNumber(value) {
  const date = new Date(value)
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
}

export function streaks(list, now = Date.now()) {
  const today = dayNumber(now)
  const days = new Set(
    list
      .filter((q) => q.completedAt)
      .map((q) => dayNumber(q.completedAt))
      .filter((day) => day <= today)
  )
  let best = 0
  for (const day of days) {
    if (days.has(day - 1)) continue
    let length = 1
    while (days.has(day + length)) length++
    best = Math.max(best, length)
  }
  let end = days.has(today) ? today : today - 1
  let current = 0
  while (days.has(end - current)) current++
  return { current, best, studiedToday: days.has(today) }
}

export function reviewDays(plans, now = Date.now()) {
  const today = dayNumber(now)
  const groups = new Map()
  for (const plan of plans) {
    const day = Math.max(today, dayNumber(plan.dueAt))
    if (!groups.has(day)) groups.set(day, [])
    groups.get(day).push(plan)
  }
  return groups
}

const stamp = (time) =>
  new Date(time)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z')

// Keep calendar entries generic. Quiz titles and study content can be private.
export function calendarFile(plans, now = Date.now()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//QuizMate AI//Study Planner//EN']
  for (const plan of plans) {
    const start = Date.parse(plan.dueAt)
    if (!(start > now) || !/^[a-f0-9-]{36}$/i.test(plan.id)) continue
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + plan.id + '@quizmate.local',
      'DTSTAMP:' + stamp(now),
      'DTSTART:' + stamp(start),
      'DURATION:PT15M',
      'SUMMARY:QuizMate review (' + Number(plan.count) + ' questions)',
      'DESCRIPTION:Open Smart Revision in QuizMate AI.',
      'BEGIN:VALARM',
      'TRIGGER:PT0S',
      'ACTION:DISPLAY',
      'DESCRIPTION:QuizMate review due',
      'END:VALARM',
      'END:VEVENT'
    )
  }
  return [...lines, 'END:VCALENDAR', ''].join('\r\n')
}
