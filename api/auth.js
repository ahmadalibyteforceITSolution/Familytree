import {
  getAdminCredentials,
  createAdminToken,
  verifyAdminRequest,
} from './_auth.js'

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const admin = verifyAdminRequest(req)
    return res.status(200).json({
      ok: true,
      authenticated: Boolean(admin),
      username: admin?.sub || null,
    })
  }

  if (req.method === 'POST') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}
    const username = String(body.username || '').trim()
    const password = String(body.password || '')

    const expected = getAdminCredentials()
    if (username === expected.username && password === expected.password) {
      const token = createAdminToken(username)
      return res.status(200).json({
        ok: true,
        token,
        username,
        role: 'admin',
      })
    }

    return res.status(401).json({
      ok: false,
      error: 'Invalid admin username or password.',
    })
  }

  res.setHeader('Allow', 'GET, POST')
  return res.status(405).json({ ok: false, error: 'Method not allowed' })
}
