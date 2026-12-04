const startedAt = new Date().toISOString()

export default defineEventHandler(() => ({
  version: process.env.BUILD_VERSION ?? 'unknown',
  gitSha: process.env.GIT_SHA ?? 'unknown',
  startedAt,
}))
