import dns from 'node:dns'
import { MongoClient } from 'mongodb'

const DB_NAME = process.env.MONGODB_DB_NAME || 'family'

// Ensure reliable SRV DNS resolution for mongodb+srv:// on Windows / local routers
try {
  dns.setServers(['8.8.8.8', '1.1.1.1'])
} catch {
  // Ignore in restricted serverless environments where default DNS already supports SRV
}

let cachedClient = globalThis.__mongoClient || null
let cachedPromise = globalThis.__mongoClientPromise || null

export async function getDb() {
  const uri = process.env.MONGODB_URI
  if (!uri) {
    throw new Error('Missing MONGODB_URI environment variable.')
  }

  if (cachedClient) {
    return cachedClient.db(DB_NAME)
  }

  if (!cachedPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    })
    cachedPromise = client
      .connect()
      .then((connected) => {
        cachedClient = connected
        globalThis.__mongoClient = connected
        return connected
      })
      .catch((err) => {
        cachedPromise = null
        globalThis.__mongoClientPromise = null
        throw err
      })
    globalThis.__mongoClientPromise = cachedPromise
  }

  const client = await cachedPromise
  return client.db(DB_NAME)
}

export function getDbName() {
  return DB_NAME
}
