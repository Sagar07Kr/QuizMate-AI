import express from 'express'
import { createServer } from 'node:http'
import { openDatabase } from './database.js'
import { createApp } from './app.js'

const db = await openDatabase()
const app = createApp(db.quizzes)
const server = createServer(app)
let vite
if (process.argv.includes('--production')) {
  app.use(express.static('dist'))
} else {
  const { createServer: createVite } = await import('vite')
  vite = await createVite({ server: { middlewareMode: true, ws: { server } } })
  app.use(vite.middlewares)
}
const port = Number(process.env.PORT || 5173)
server.listen(port, '127.0.0.1', () => console.log('QuizMate AI • http://127.0.0.1:' + port))
async function shutdown() {
  server.close()
  await vite?.close()
  await db.close()
  process.exit()
}
process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
