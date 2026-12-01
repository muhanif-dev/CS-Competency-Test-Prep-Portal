import app from '../src/app.js'
import connectDB from '../src/config/db.js'

export default async function handler(req, res) {
  const connection = await connectDB()
  if (!connection) {
    return res.status(503).json({ error: 'Database is temporarily unavailable.' })
  }

  return app(req, res)
}
