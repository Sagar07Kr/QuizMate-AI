import { connection } from './connection.js'
import { openDatabase } from './database.js'

const { uri } = connection()
if (!uri?.startsWith('mongodb+srv://') || !uri.split('?')[0].split('/')[2]?.endsWith('.mongodb.net')) {
  console.error('Atlas SRV connection string missing. Set MONGODB_URI in .env.')
  process.exitCode = 1
} else {
  let db
  try {
    db = await openDatabase()
    await db.ping()
    console.log('Atlas connected. QuizMate collections and indexes are ready.')
  } catch (error) {
    console.error(
      error.code === 18 || error.code === 8000
        ? 'Atlas rejected the database credentials. Check the database user and password.'
        : 'Could not initialize Atlas. Check the cluster address, access list and database permissions.'
    )
    process.exitCode = 1
  } finally {
    await db?.close()
  }
}
