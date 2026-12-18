import express from 'express'
import { createServer } from 'node:http'
import { openDatabase } from './database.js'
import { createApp } from './app.js'

const hosted = process.env.NODE_ENV === 'production'
const db = await openDatabase().catch(() => {
  console.error('Database unavailable. Check MONGODB_URI, database permissions and network access.')
  process.exit(1)
})
const app = createApp(db)
if (process.env.TRUST_PROXY_HOPS === '1') app.set('trust proxy', 1)
app.get('/healthz', async (req, res) => {
  res.set('Cache-Control', 'no-store')
  try {
    await db.ping()
    res.json({ ok: true })
  } catch {
    res.status(503).json({ ok: false })
  }
})
const server = createServer(app)
let vite
if (hosted || process.argv.includes('--production')) {
  app.use(express.static('dist'))
} else {
  const { createServer: createVite } = await import('vite')
  vite = await createVite({ server: { middlewareMode: true, ws: { server } } })
  app.use(vite.middlewares)
}
const port = Number(process.env.PORT || 5173)
const host = hosted ? '0.0.0.0' : '127.0.0.1'
server.listen(port, host, () => console.log('QuizMate AI • http://' + host + ':' + port))
async function shutdown() {
  server.close()
  await vite?.close()
  await db.close()
  process.exit()
}
process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
