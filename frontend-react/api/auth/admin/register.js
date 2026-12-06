import { neon } from '@neondatabase/serverless'
import crypto from 'node:crypto'

function getSql() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured')
  return neon(process.env.DATABASE_URL)
}

async function initialize(sql) {
  await sql`CREATE TABLE IF NOT EXISTS officials (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    mobile TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    department TEXT NOT NULL,
    government_id_name TEXT NOT NULL,
    verification_status TEXT NOT NULL DEFAULT 'Pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const digest = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${digest}`
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  try {
    const sql = getSql()
    await initialize(sql)
    const body = req.body || {}

    if (!body.name?.trim()) return res.status(400).json({ message: 'Official name is required' })
    if (!/^\d{10}$/.test(body.mobile || '')) return res.status(400).json({ message: 'Mobile number must contain exactly 10 digits' })
    if (!body.department?.trim()) return res.status(400).json({ message: 'Department is required' })
    if (!body.password || body.password.length < 8) return res.status(400).json({ message: 'Password must contain at least 8 characters' })

    const existing = await sql`SELECT id FROM officials WHERE mobile = ${body.mobile}`
    if (existing.length) return res.status(409).json({ message: 'An official account already exists for this mobile number' })

    const id = `SVA-${crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, 6)}`
    const passwordHash = hashPassword(body.password)
    const rows = await sql`INSERT INTO officials
      (id,name,mobile,password_hash,department,government_id_name,verification_status)
      VALUES (${id},${body.name.trim()},${body.mobile},${passwordHash},${body.department.trim()},${body.governmentId || 'Government ID'},'Pending')
      RETURNING id,name,department,verification_status`

    return res.status(201).json({
      officialId: rows[0].id,
      verificationStatus: rows[0].verification_status,
    })
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}
