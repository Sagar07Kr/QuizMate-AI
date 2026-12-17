import { useEffect, useRef, useState } from 'react'
import { FileUp, X } from 'lucide-react'

export default function PdfInput({ onChange }) {
  const [doc, setDoc] = useState(null)
  const [range, setRange] = useState({ start: 1, end: 1 })
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState('')
  const task = useRef(null)
  const version = useRef(0)
  function clear() {
    version.current++
    task.current?.destroy()
    task.current = null
    setDoc(null)
    setPreview('')
    setMessage('')
    onChange(null)
  }
  useEffect(
    () => () => {
      version.current++
      task.current?.destroy()
    },
    []
  )
  async function open(file) {
    if (!file) return
    clear()
    const current = version.current
    if (
      file.size > 20 * 1024 * 1024 ||
      !file.name.toLowerCase().endsWith('.pdf') ||
      file.name.length > 200
    )
      return setMessage('Choose a PDF up to 20 MB with a filename under 200 characters.')
    setMessage('Opening PDF…')
    try {
      const [{ getDocument, GlobalWorkerOptions }, worker, data] = await Promise.all([
        import('pdfjs-dist'),
        import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
        file.arrayBuffer(),
      ])
      if (current !== version.current) return
      GlobalWorkerOptions.workerSrc = worker.default
      const loading = getDocument({ data, isEvalSupported: false })
      task.current = loading
      const pdf = await loading.promise
      if (current !== version.current) return
      setRange({ start: 1, end: Math.min(pdf.numPages, 3) })
      setDoc({ pdf, name: file.name })
    } catch (e) {
      if (current === version.current)
        setMessage(
          e.name === 'PasswordException'
            ? 'Choose an unlocked PDF.'
            : 'Could not open this PDF. Try another file.'
        )
    }
  }
  useEffect(() => {
    if (!doc) return
    let active = true
    const start = Number(range.start),
      end = Number(range.end)
    setPreview('')
    onChange(null)
    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < 1 ||
      end < start ||
      end > doc.pdf.numPages ||
      end - start >= 30
    ) {
      setMessage('Select up to 30 consecutive pages within the document.')
      return
    }
    setMessage('Reading selected pages…')
    async function read() {
      const pages = []
      for (let i = start; i <= end; i++) {
        if (!active) return
        const page = await doc.pdf.getPage(i)
        const content = await page.getTextContent()
        pages.push(
          content.items
            .map((item) => item.str)
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim()
        )
        page.cleanup()
        if (pages.join('\n').length > 12000)
          throw new Error('Choose fewer pages. The selection exceeds 12,000 characters.')
      }
      if (!active) return
      const input = pages.join('\n').trim()
      if (input.length < 40)
        throw new Error('Too little selectable text. Try more pages or a text PDF. Scans need OCR.')
      setPreview(input)
      setMessage('')
      onChange({ input, pages, startPage: start, fileName: doc.name })
    }
    read().catch((e) => {
      if (active) setMessage(e.message)
    })
    return () => {
      active = false
    }
  }, [doc, range, onChange])
  return (
    <div className="pdf-input">
      {!doc ? (
        <label
          className="upload"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            open(e.dataTransfer.files[0])
          }}
        >
          <FileUp /> Choose a PDF or drop it here <small>Selectable text · Up to 20 MB</small>
          <input
            type="file"
            accept=".pdf,application/pdf"
            className="sr-only"
            onChange={(e) => {
              open(e.target.files[0])
              e.target.value = ''
            }}
          />
        </label>
      ) : (
        <>
          <div className="file-title">
            <b className="truncate">{doc.name}</b>
            <small>{doc.pdf.numPages} pages</small>
            <button type="button" aria-label="Remove PDF" onClick={clear}>
              <X size={18} />
            </button>
          </div>
          <div className="flex gap-4 mt-3">
            {['start', 'end'].map((k) => (
              <label className="flex-1" key={k}>
                {k === 'start' ? 'First' : 'Last'} page
                <input
                  type="number"
                  min="1"
                  max={doc.pdf.numPages}
                  required
                  value={range[k]}
                  onChange={(e) => {
                    onChange(null)
                    setRange({ ...range, [k]: e.target.value })
                  }}
                />
              </label>
            ))}
          </div>
          {preview && (
            <details>
              <summary>Preview selection · {preview.length.toLocaleString()} characters</summary>
              <p>{preview}</p>
            </details>
          )}
        </>
      )}
      {message && <p role="status">{message}</p>}
      <p className="note">
        The file stays on this device. Only selected text goes to Gemini. QuizMate saves the filename and
        matching excerpts.
      </p>
    </div>
  )
}
