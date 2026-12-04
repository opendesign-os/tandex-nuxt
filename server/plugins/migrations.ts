import { defineNitroPlugin } from '#imports'
import { migrated } from '../utils/drizzle'

export default defineNitroPlugin(() => {
  migrated().catch((error: Error) => console.error(`[database] ${error.message}`))
})
