import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { closeDb, useDb } from './client'

await migrate(useDb(), { migrationsFolder: './server/db/migrations' })
console.log('Migraciones aplicadas')
await closeDb()
