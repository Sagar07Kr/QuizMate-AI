import { dayNumber } from './reviewCalendar.js'

export function performanceReport(list, days = 0, now = Date.now()) {
  const today = dayNumber(now)
  const rounds = list
    .filter((q) => {
      if (!q.completedAt) return false
      const age = today - dayNumber(q.completedAt)
      return age >= 0 && (!days || age < days)
    })
    .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt))
  const types = ['First attempts', 'Revision', 'Recall'].map((label) => ({
    label,
    total: 0,
    correct: 0,
  }))
  const topics = new Map()
  let correct = 0,
    total = 0
  for (const q of rounds) {
    const type = types[q.recall ? 2 : q.round ? 1 : 0]
    for (const [index, item] of q.outcomes.entries()) {
      const label = item.concept.trim().replace(/\s+/g, ' ')
      const key = label.toLowerCase()
      if (!topics.has(key)) topics.set(key, { label, correct: 0, total: 0, history: [] })
      const topic = topics.get(key)
      topic.history.push({
        id: q.id,
        number: index + 1,
        title: q.title,
        completedAt: q.completedAt,
        type: type.label,
        correct: item.correct,
      })
      for (const group of [type, topic]) {
        group.total++
        if (item.correct) group.correct++
      }
      total++
      if (item.correct) correct++
    }
  }
  const concepts = [...topics.values()].sort(
    (a, b) =>
      a.correct / a.total - b.correct / b.total || b.total - a.total || a.label.localeCompare(b.label)
  )
  return { count: rounds.length, correct, total, types, concepts }
}
