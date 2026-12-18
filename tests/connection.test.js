import test from 'node:test'
import assert from 'node:assert/strict'
import { connection } from '../server/connection.js'
test('hosted startup requires a URI while local development can spawn MongoDB', () => {
  assert.throws(() => connection({ NODE_ENV: 'production', MONGODB_URI: ' ' }), /MONGODB_URI/)
  assert.equal(connection({}).uri, undefined)
})
test('Atlas defaults to quizmate and respects explicit database selection', () => {
  const env = { MONGODB_URI: 'mongodb+srv://example.invalid/?retryWrites=true' }
  assert.equal(connection(env).database, 'quizmate')
  assert.equal(connection({ ...env, MONGODB_DB: 'custom' }).database, 'custom')
  assert.equal(connection({ MONGODB_URI: 'mongodb+srv://example.invalid/selected' }).database, undefined)
})
