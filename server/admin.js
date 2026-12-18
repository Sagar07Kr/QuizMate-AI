import { connection } from './connection.js'
import { MongoClient } from 'mongodb'
const email = process.argv[2]?.trim().toLowerCase()
if (!email) throw new Error('Usage: npm run make-admin -- your-email')
const { uri, database } = connection()
const client = new MongoClient(uri || 'mongodb://127.0.0.1:27188/quizmate', {
  serverSelectionTimeoutMS: 3000,
})
try {
  const db = client.db(database)
  const account = await db
    .collection('users_v2')
    .findOneAndUpdate({ email, role: 'consumer' }, { $set: { role: 'admin' } })
  if (!account) throw new Error('No matching consumer account. Register first and check the address.')
  await db.collection('sessions_v2').deleteMany({ owner: account._id })
  console.log('Admin enabled. Refresh QuizMate and sign in as Admin.')
} finally {
  await client.close()
}
