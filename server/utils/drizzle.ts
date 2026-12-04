import { resolve } from 'node:path'
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import * as schema from '../database/schema'

export const tables = schema

const address = () => {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set')
  return process.env.DATABASE_URL
}

let database: ReturnType<typeof drizzle<typeof schema>> | undefined
let migration: Promise<void> | undefined

export function useDrizzle() {
  database ??= drizzle(postgres(address(), { onnotice: () => undefined }), { schema, casing: 'snake_case' })
  return database
}

export function migrated() {
  migration ??= (async () => {
    const client = postgres(address(), { max: 1, onnotice: () => undefined })
    const locked = drizzle(client)
    await locked.execute(sql`select pg_advisory_lock(hashtext('tandem migrations'))`)
    try {
      await migrate(locked, { migrationsFolder: resolve('server/database/migrations') })
    } finally {
      await locked.execute(sql`select pg_advisory_unlock(hashtext('tandem migrations'))`)
      await client.end()
    }
  })()
  return migration
}
