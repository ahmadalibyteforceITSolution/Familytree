import { getDb, getDbName } from './_db.js'
import { verifyAdminRequest } from './_auth.js'

function stripMongoId(doc) {
  if (!doc) return doc
  const { _id, ...rest } = doc
  return rest
}

async function syncCollection(collection, docs, keyField) {
  const safeDocs = Array.isArray(docs) ? docs : []
  const keys = safeDocs.map((d) => d[keyField]).filter(Boolean)

  if (keys.length === 0) {
    await collection.deleteMany({})
    return
  }

  // Upsert all current documents
  const ops = safeDocs
    .filter((d) => d[keyField])
    .map((doc) => ({
      replaceOne: {
        filter: { [keyField]: doc[keyField] },
        replacement: stripMongoId(doc),
        upsert: true,
      },
    }))

  if (ops.length > 0) {
    await collection.bulkWrite(ops, { ordered: false })
  }

  // Remove any documents that were deleted in the client
  await collection.deleteMany({ [keyField]: { $nin: keys } })
}

export default async function handler(req, res) {
  try {
    const db = await getDb()
    const treesCol = db.collection('family_trees')
    const peopleCol = db.collection('people')
    const relsCol = db.collection('relationships')
    const viewStatesCol = db.collection('tree_view_states')

    if (req.method === 'GET') {
      const [trees, people, relationships, viewStateDocs] = await Promise.all([
        treesCol.find({}).sort({ updated_at: -1 }).toArray(),
        peopleCol.find({}).toArray(),
        relsCol.find({}).toArray(),
        viewStatesCol.find({}).toArray(),
      ])

      const viewStates = {}
      for (const vs of viewStateDocs) {
        const clean = stripMongoId(vs)
        if (clean.tree_id) viewStates[clean.tree_id] = clean
      }

      return res.status(200).json({
        ok: true,
        database: getDbName(),
        trees: trees.map(stripMongoId),
        people: people.map(stripMongoId),
        relationships: relationships.map(stripMongoId),
        viewStates,
      })
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const admin = verifyAdminRequest(req)
      if (!admin) {
        return res.status(401).json({
          ok: false,
          error: 'Admin authentication required to modify data.',
        })
      }

      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}
      const trees = Array.isArray(body.trees) ? body.trees : []
      const people = Array.isArray(body.people) ? body.people : []
      const relationships = Array.isArray(body.relationships) ? body.relationships : []
      const viewStatesObj = body.viewStates && typeof body.viewStates === 'object' ? body.viewStates : {}
      const viewStateDocs = Object.values(viewStatesObj).filter((v) => v && v.tree_id)

      await Promise.all([
        syncCollection(treesCol, trees, 'id'),
        syncCollection(peopleCol, people, 'id'),
        syncCollection(relsCol, relationships, 'id'),
        syncCollection(viewStatesCol, viewStateDocs, 'tree_id'),
      ])

      return res.status(200).json({
        ok: true,
        database: getDbName(),
        counts: {
          trees: trees.length,
          people: people.length,
          relationships: relationships.length,
        },
      })
    }

    res.setHeader('Allow', 'GET, PUT, POST')
    return res.status(405).json({ ok: false, error: 'Method not allowed' })
  } catch (err) {
    console.error('MongoDB /api/state error:', err)
    return res.status(500).json({
      ok: false,
      database: getDbName(),
      error: err.message,
    })
  }
}
