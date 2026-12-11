import { auth } from "@/auth"

import { listFlows } from "@/lib/flows"

export async function GET(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return new Response(null, { status: 401 })
  const id = new URL(request.url).searchParams.get("homey")
  if (!id) return new Response(null, { status: 400 })
  try {
    return Response.json(await listFlows(session.user.id, id), {
      headers: { "Cache-Control": "no-store" },
    })
  } catch {
    return new Response("Unable to load Flows", { status: 502 })
  }
}
