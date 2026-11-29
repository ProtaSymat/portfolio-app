import { NextRequest, NextResponse } from 'next/server'
import { unauthorized, verifyAdmin } from '@/lib/auth'
import { CLOUDINARY_FOLDER, getCloudinaryConfig, signUploadParams } from '@/lib/cloudinary'

// Returns a short-lived signature so the admin page can upload straight to Cloudinary.
// The API secret never leaves the server.
export async function POST(request: NextRequest) {
  if (!verifyAdmin(request)) return unauthorized()

  const config = getCloudinaryConfig()
  if (!config) {
    return NextResponse.json(
      { error: 'Cloudinary n’est pas configuré (CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET)' },
      { status: 500 }
    )
  }

  const timestamp = Math.round(Date.now() / 1000)
  const params = { folder: CLOUDINARY_FOLDER, timestamp }

  return NextResponse.json(
    {
      cloudName: config.cloudName,
      apiKey: config.apiKey,
      folder: CLOUDINARY_FOLDER,
      timestamp,
      signature: signUploadParams(params, config.apiSecret),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}
