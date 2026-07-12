import { cookies } from 'next/headers'

export async function POST() {
  const cookieStore = cookies()
  cookieStore.delete('transitops_token')
  return Response.json({ ok: true })
}
