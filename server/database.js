import { MongoClient } from 'mongodb'
import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'

// An isolated local database for students who already have mongod installed.
export async function openDatabase() {
  let child
  const uri = process.env.MONGODB_URI?.trim()
  if (!uri) {
    await mkdir('.local/db', { recursive: true })
    child = spawn(
      'mongod',
      [
        '--dbpath',
        '.local/db',
        '--bind_ip',
        '127.0.0.1',
        '--port',
        '27188',
        '--logpath',
        '.local/mongo.log',
        '--logappend',
      ],
      { stdio: 'inherit' }
    )
    process.once('exit', () => {
      if (child.pid && child.exitCode === null) child.kill('SIGTERM')
    })
    child.on('error', () =>
      console.error('Install MongoDB Community Server or supply MONGODB_URI in .env.')
    )
  }
  const client = new MongoClient(uri || 'mongodb://127.0.0.1:27188/quizmate', {
    serverSelectionTimeoutMS: 9000,
  })
  const close = async () => {
    await client.close()
    if (child?.pid && child.exitCode === null) {
      await new Promise((resolve) => {
        child.once('exit', resolve)
        child.kill('SIGTERM')
      })
    }
  }
  try {
    await client.connect()
    if (child && child.exitCode !== null) throw new Error('Check .local/mongo.log')
    const quizzes = client.db().collection('quizzes')
    await quizzes.createIndex({ owner: 1, createdAt: -1 })
    // Two tabs starting the same revision should share one round.
    await quizzes.createIndex(
      { owner: 1, parent: 1 },
      { unique: true, partialFilterExpression: { parent: { $type: 'string' } } }
    )
    return { quizzes, close }
  } catch (error) {
    await close()
    throw error
  }
}
