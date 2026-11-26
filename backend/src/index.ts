import 'dotenv/config' // Must load first; other modules read environment variables.
import { JWT_SECRET, PORT } from './config'

if (!JWT_SECRET) {
  console.error('[FATAL] JWT_SECRET environment variable is not set. Set it in your .env file and restart.')
  process.exit(1)
}

import { initDb } from './db'
import { createApp } from './app'
import { startBackupScheduler } from './backups'

try { initDb() } catch (e: any) {
  console.error('[FATAL] ' + e.message)
  process.exit(1)
}
if (!process.env.ALLOWED_ORIGIN) {
  console.warn('[warn] ALLOWED_ORIGIN is not set: the API accepts requests from any website origin. Set it to your frontend address in backend/.env.')
}
createApp().listen(PORT, () => {
  console.log(`GamePilot backend running on http://localhost:${PORT}`)
  startBackupScheduler()
})
