import crypto from 'node:crypto'

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

export function getAdminCredentials() {
  return {
    username: process.env.ADMIN_USERNAME || 'admin',
    password: process.env.ADMIN_PASSWORD || 'admin123',
  }
}

function getSecret() {
  return (
    process.env.AUTH_SECRET ||
    process.env.MONGODB_URI ||
    'family-tree-default-secret-change-me'
  )
}

function sign(data) {
  return crypto.createHmac('sha256', getSecret()).update(data).digest('base64url')
}

export function createAdminToken(username) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      role: 'admin',
      exp: Date.now() + TOKEN_TTL_MS,
    })
  ).toString('base64url')
  const signature = sign(payload)
  return `${payload}.${signature}`
}

export function verifyAdminToken(token) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 2) return null

  const [payload, providedSig] = parts
  const expectedSig = sign(payload)

  const a = Buffer.from(providedSig)
  const b = Buffer.from(expectedSig)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (decoded.role !== 'admin' || !decoded.exp || decoded.exp < Date.now()) {
      return null
    }
    return decoded
  } catch {
    return null
  }
}

export function getBearerToken(req) {
  const header = req.headers?.authorization || req.headers?.Authorization || ''
  if (typeof header !== 'string') return null
  const match = header.match(/^Bearer\s+(.+)$/i)
  return match ? match[1].trim() : null
}

export function verifyAdminRequest(req) {
  const token = getBearerToken(req)
  return verifyAdminToken(token)
}
