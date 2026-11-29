import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

export default async function AppleIcon() {
  const logo = await readFile(join(process.cwd(), 'public/logo-white.svg'), 'base64')

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#212120',
        }}
      >
        <img src={`data:image/svg+xml;base64,${logo}`} width={130} height={130} alt="" />
      </div>
    ),
    size
  )
}
