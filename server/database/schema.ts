import { sql } from 'drizzle-orm'
import { check, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'

export const keys = pgTable(
  'keys',
  {
    id: uuid().primaryKey(),
    tenantId: text().notNull(),
    userId: text(),
    roles: text().array(),
    name: text().notNull(),
    secret: text().notNull(),
    issuedAt: timestamp({ withTimezone: true }).notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    revokedAt: timestamp({ withTimezone: true }),
  },
  (table) => [
    check('keys_subject', sql`${table.userId} is not null or ${table.roles} is not null`),
    uniqueIndex('keys_user_active').on(table.tenantId, table.userId).where(sql`${table.revokedAt} is null and ${table.userId} is not null`),
    uniqueIndex('keys_roles_active').on(table.tenantId, table.roles).where(sql`${table.revokedAt} is null and ${table.userId} is null`),
  ],
)
