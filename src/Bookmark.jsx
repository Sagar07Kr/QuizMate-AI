import { Bookmark as Icon } from 'lucide-react'

export default function Bookmark({ quiz, toggle }) {
  const label = quiz.bookmarked ? 'Remove bookmark' : 'Bookmark quiz'
  return (
    <button
      className="save-quiz"
      title={label}
      aria-label={label + ' — ' + quiz.title}
      aria-pressed={!!quiz.bookmarked}
      onClick={() => toggle(quiz)}
    >
      <Icon size={19} fill={quiz.bookmarked ? 'currentColor' : 'none'} />
    </button>
  )
}
