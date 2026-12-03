import { neon } from '@neondatabase/serverless'

function getSql() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured')
  return neon(process.env.DATABASE_URL)
}

async function initialize(sql) {
  await sql`CREATE TABLE IF NOT EXISTS complaints (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    mobile TEXT NOT NULL,
    village TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    department TEXT,
    photo TEXT,
    lat DOUBLE PRECISION,
    lng DOUBLE PRECISION,
    status TEXT NOT NULL DEFAULT 'Submitted',
    assignee TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`
}

export default async function handler(req, res) {
  try {
    const sql = getSql()
    await initialize(sql)

    if (req.method === 'GET') {
      const rows = await sql`SELECT * FROM complaints ORDER BY created_at DESC`
      return res.status(200).json(rows)
    }

    if (req.method === 'POST') {
      const body = req.body || {}
      if (!/^\d{10}$/.test(body.mobile || '')) {
        return res.status(400).json({ error: 'Mobile number must contain exactly 10 digits' })
      }
      for (const field of ['name', 'village', 'category', 'description']) {
        if (!body[field]?.trim()) return res.status(400).json({ error: `${field} is required` })
      }
      const id = `SVC-${String(Date.now()).slice(-6)}`
      const rows = await sql`INSERT INTO complaints
        (id,name,mobile,village,category,description,department,photo,lat,lng,status,assignee)
        VALUES (${id},${body.name.trim()},${body.mobile},${body.village.trim()},${body.category},${body.description.trim()},${body.department || ''},${body.photo || ''},${body.lat ?? null},${body.lng ?? null},'Submitted','')
        RETURNING *`
      return res.status(201).json(rows[0])
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}
