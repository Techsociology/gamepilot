import 'dotenv/config' // Must load first; db.ts reads DATABASE_URL.
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../../shared/constants'
import { db } from './db'
import { hashPassword } from './auth'

// Reset the owner password.
async function main() {
  const password = process.argv[2]
  if (!password || password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
    console.error(`Usage: npm run reset-owner -- "<new password, ${PASSWORD_MIN_LENGTH}-${PASSWORD_MAX_LENGTH} characters>"`)
    process.exit(1)
  }
  const owner = db.prepare(`SELECT id, email, phone FROM users WHERE role = 'shop_owner' AND deletedAt IS NULL LIMIT 1`).get() as
    | { id: string; email: string | null; phone: string | null } | undefined
  if (!owner) { console.error('No owner account exists yet - open the app and finish the first-run setup instead.'); process.exit(1) }
  db.prepare('UPDATE users SET password = ?, tokenVersion = tokenVersion + 1 WHERE id = ?').run(await hashPassword(password), owner.id)
  console.log(`Password reset for the owner (${owner.email ?? owner.phone}). Log in with the new password.`)
}
main()
