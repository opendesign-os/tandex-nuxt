import type { Bucket } from '~/models/api'

export const bounds = (bucket: Pick<Bucket, 'from' | 'to'>) => {
  if (bucket.to === null) return `${bucket.from}+`
  return bucket.from === bucket.to ? `${bucket.from}` : `${bucket.from}–${bucket.to}`
}
