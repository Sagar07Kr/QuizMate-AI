export function connection(env = process.env) {
  const uri = env.MONGODB_URI?.trim()
  if (!uri && env.NODE_ENV === 'production')
    throw new Error('Set MONGODB_URI before starting the hosted app.')
  const database =
    env.MONGODB_DB?.trim() ||
    (uri?.startsWith('mongodb+srv://') && !uri.split('?')[0].split('/')[3] ? 'quizmate' : undefined)
  return { uri, database }
}
