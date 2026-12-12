import { auth } from "@/auth"

import { homeyClient } from "@/lib/session-token"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ identifier: string }> }
) {
  const userId = (await auth())?.user?.id
  if (!userId) return new Response(null, { status: 401 })
  try {
    const client = await homeyClient(userId, {
      homeyId: (await params).identifier,
    })
    if (!client) return new Response(null, { status: 404 })
    return Response.json((await client.get("/apps/app")).data)
  } catch {
    return Response.json(
      { error: "Could not load Homey apps" },
      { status: 502 }
    )
  }
}
