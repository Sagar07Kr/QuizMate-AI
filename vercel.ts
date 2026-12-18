const backend = process.env.RENDER_API_ORIGIN?.trim().replace(/\/$/, '')
if (!backend || !/^https:\/\/[a-z0-9-]+\.onrender\.com$/i.test(backend)) {
  throw new Error('Set RENDER_API_ORIGIN to the HTTPS origin of the QuizMate Render service.')
}

export const config = {
  framework: 'vite',
  buildCommand: 'npm run build',
  outputDirectory: 'dist',
  rewrites: [{ source: '/api/:path*', destination: backend + '/api/:path*' }],
  headers: [
    {
      source: '/(.*)',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
      ],
    },
  ],
}
