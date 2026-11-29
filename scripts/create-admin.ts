// Creates (or updates the password of) an admin account.
// Usage: ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-long-password' npm run create-admin
import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim()
  const password = process.env.ADMIN_PASSWORD
  const name = process.env.ADMIN_NAME ?? 'Admin'

  if (!email || !password) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set')
  }
  if (password.length < 12) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters long')
  }

  const hash = await bcrypt.hash(password, 12)
  const admin = await prisma.admin.upsert({
    where: { email },
    update: { password: hash, name },
    create: { email, password: hash, name },
  })

  console.log(`Admin ready: ${admin.email}`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
