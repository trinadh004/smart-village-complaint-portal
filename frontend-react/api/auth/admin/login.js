import { neon } from '@neondatabase/serverless'
import crypto from 'node:crypto'

function getSql() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured')
  return neon(process.env.DATABASE_URL)
}

function verifyPassword(password, storedHash) {
  const [salt, expected] = String(storedHash).split(':')
  if (!salt || !expected) return false
  const actual = crypto.scryptSync(password, salt, 64).toString('hex')
  return crypto.timingSafeEqual(Buffer.from(actual, 'hex'), Buffer.from(expected, 'hex'))
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  try {
    const sql = getSql()
    const body = req.body || {}
    const officialId = String(body.officialId || '').trim().toUpperCase()

    if (!/^SVA-[A-Z0-9]{6}$/.test(officialId)) {
      return res.status(400).json({ message: 'Enter a valid Official ID in SVA-XXXXXX format.' })
    }
    if (!body.password) return res.status(400).json({ message: 'Enter your account password.' })

    const rows = await sql`SELECT * FROM officials WHERE id = ${officialId}`
    if (!rows.length || !verifyPassword(body.password, rows[0].password_hash)) {
      return res.status(401).json({ message: 'Invalid Official ID or password' })
    }

    return res.status(200).json({
      token: `svc-${crypto.randomBytes(24).toString('hex')}`,
      officialId: rows[0].id,
      name: rows[0].name,
      department: rows[0].department,
      verificationStatus: rows[0].verification_status,
    })
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}
