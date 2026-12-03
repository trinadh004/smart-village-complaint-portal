import { neon } from '@neondatabase/serverless'

function getSql() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured')
  return neon(process.env.DATABASE_URL)
}

export default async function handler(req, res) {
  try {
    const sql = getSql()
    const id = decodeURIComponent(req.query.id)

    if (req.method === 'GET') {
      const rows = await sql`SELECT * FROM complaints WHERE id = ${id}`
      if (!rows.length) return res.status(404).json({ error: 'Complaint not found' })
      return res.status(200).json(rows[0])
    }

    if (req.method === 'PATCH') {
      const body = req.body || {}
      if (body.status !== undefined) {
        await sql`UPDATE complaints SET status = ${body.status} WHERE id = ${id}`
      }
      if (body.assignee !== undefined) {
        await sql`UPDATE complaints SET assignee = ${body.assignee} WHERE id = ${id}`
      }
      const rows = await sql`SELECT * FROM complaints WHERE id = ${id}`
      if (!rows.length) return res.status(404).json({ error: 'Complaint not found' })
      return res.status(200).json(rows[0])
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}
