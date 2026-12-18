import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dayNumber, reviewDays, streaks, calendarFile } from '../src/reviewCalendar.js'

const now = new Date('2026-03-09T09:00:00')
const entry = (completedAt) => ({ completedAt })
test('multiple attempts count once and yesterday keeps a streak alive', () => {
  const list = ['2026-03-07T22:00', '2026-03-08T01:00', '2026-03-08T23:00'].map(entry)
  assert.deepEqual(streaks([...list, {}], now), { current: 2, best: 2, studiedToday: false })
  assert.deepEqual(streaks([...list, entry(now)], now), { current: 3, best: 3, studiedToday: true })
  assert.deepEqual(streaks(list, new Date('2026-03-10T07:00')), {
    current: 0,
    best: 2,
    studiedToday: false,
  })
  assert.equal(dayNumber('2026-11-02T00:01') - dayNumber('2026-10-31T23:59'), 2)
})
test('calendar puts overdue plans today and separates local midnight', () => {
  const plans = ['2026-02-01T12:00', '2026-03-09T23:59', '2026-03-10T00:00'].map((dueAt) => ({ dueAt }))
  const groups = reviewDays(plans, now)
  assert.deepEqual(groups.get(dayNumber(now)), plans.slice(0, 2))
  assert.deepEqual(groups.get(dayNumber(now) + 1), plans.slice(2))
})
test('export uses UTC, includes an alarm, omits private text and past reviews', () => {
  const plan = {
    id: 'e1aba04c-d712-4695-b1ea-58f148e686c4',
    title: 'Private\r\nEND:VEVENT',
    count: 5,
    dueAt: '2026-03-11T00:10:00+05:30',
  }
  const file = calendarFile([plan, { ...plan, dueAt: '2026-01-01T00:00:00Z' }], +now)
  assert.equal(file.match(/BEGIN:VEVENT/g).length, 1)
  assert.ok(file.includes('DTSTART:20260310T184000Z\r\n'))
  assert.ok(file.includes('BEGIN:VALARM\r\nTRIGGER:PT0S'))
  assert.ok(file.endsWith('END:VCALENDAR\r\n'))
  assert.ok(!file.includes('Private'))
  assert.ok(file.split('\r\n').every((line) => line.length <= 75))
})
