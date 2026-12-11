import { flowAccess, triggerFlow } from "@/lib/flows"

export async function POST(request: Request) {
  const access = await flowAccess(request)
  if (access instanceof Response) return access
  try {
    await triggerFlow(access)
    return Response.json({ triggered: true })
  } catch {
    return Response.json(
      { error: "Could not confirm the trigger. Check Homey before retrying." },
      { status: 502 }
    )
  }
}
