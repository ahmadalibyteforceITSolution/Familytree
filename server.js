import 'dotenv/config'
import express from 'express'
import healthHandler from './api/health.js'
import stateHandler from './api/state.js'
import authHandler from './api/auth.js'

const app = express()
const port = Number(process.env.PORT) || 3001

app.use(express.json({ limit: '15mb' }))

app.get('/api/health', (req, res) => healthHandler(req, res))
app.all('/api/auth', (req, res) => authHandler(req, res))
app.all('/api/state', (req, res) => stateHandler(req, res))

app.listen(port, () => {
  console.log(`Family Tree API running on http://localhost:${port} (MongoDB database: ${process.env.MONGODB_DB_NAME || 'family'})`)
})
