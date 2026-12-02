import { getDb, getDbName } from './_db.js'

export default async function handler(req, res) {
  try {
    const db = await getDb()
    await db.command({ ping: 1 })
    res.status(200).json({
      ok: true,
      database: getDbName(),
    })
  } catch (err) {
    console.error('MongoDB health check failed:', err)
    res.status(500).json({
      ok: false,
      database: getDbName(),
      error: err.message,
    })
  }
}
