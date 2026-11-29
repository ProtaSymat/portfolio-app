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

/**
 * Cloudinary signed upload: SHA-1 of the alphabetically sorted params + API secret.
 * https://cloudinary.com/documentation/authentication_signatures
 */
export function signUploadParams(params: Record<string, string | number>, apiSecret: string) {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&')
  return createHash('sha1').update(toSign + apiSecret).digest('hex')
}
