import 'server-only'
import { createHash } from 'node:crypto'

export const CLOUDINARY_FOLDER = process.env.CLOUDINARY_FOLDER || 'portfolio'

export function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME
  const apiKey = process.env.CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET
  if (!cloudName || !apiKey || !apiSecret) return null
  return { cloudName, apiKey, apiSecret }
}

export function signUploadParams(params: Record<string, string | number>, apiSecret: string) {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&')
  return createHash('sha1').update(toSign + apiSecret).digest('hex')
}

export function adminPublicIdFromUrl(url: string, cloudName: string) {
  try {
    const { hostname, pathname } = new URL(url)
    if (hostname !== 'res.cloudinary.com') return null
    const match = pathname.match(new RegExp(`^/${cloudName}/image/upload/(?:v\\d+/)?(.+)\\.[a-z0-9]+$`, 'i'))
    if (!match) return null
    const publicId = decodeURIComponent(match[1])
    return publicId.startsWith(`${CLOUDINARY_FOLDER}/`) ? publicId : null
  } catch {
    return null
  }
}

export async function destroyAdminImages(urls: string[]) {
  const config = getCloudinaryConfig()
  if (!config || urls.length === 0) return
  const publicIds = [...new Set(urls.map((u) => adminPublicIdFromUrl(u, config.cloudName)).filter(Boolean))] as string[]

  await Promise.all(
    publicIds.map(async (publicId) => {
      const timestamp = Math.round(Date.now() / 1000)
      const body = new URLSearchParams({
        public_id: publicId,
        timestamp: String(timestamp),
        api_key: config.apiKey,
        invalidate: 'true', // also purge the CDN cache
        signature: signUploadParams({ invalidate: 'true', public_id: publicId, timestamp }, config.apiSecret),
      })
      try {
        const res = await fetch(`https://api.cloudinary.com/v1_1/${config.cloudName}/image/destroy`, {
          method: 'POST',
          body,
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok || (data.result !== 'ok' && data.result !== 'not found')) {
          console.error('Cloudinary destroy failed', publicId, data)
        }
      } catch (error) {
        console.error('Cloudinary destroy error', publicId, error)
      }
    })
  )
}
