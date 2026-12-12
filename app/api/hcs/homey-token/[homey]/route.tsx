import { installSession } from "@/lib/session-token"
import { requireAuth, type AuthenticatedRequest } from "@/app/api/middleware"

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Cache-Control": "private, no-store",
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers })
}

export const GET = requireAuth(
  async (
    req: AuthenticatedRequest,
    { params }: { params: Promise<{ homey: string }> }
  ) => {
    try {
      const session = await installSession(req.auth.user.id, {
        homeyId: (await params).homey,
      })
      if (!session) return Response.json({}, { status: 404, headers })
      const { homey, sessionToken, expires } = session
      return Response.json(
        {
          sessionToken,
          localUrl: homey.localUrl,
          remoteUrl: homey.remoteUrl,
          remoteForwardedUrl: homey.remoteForwardedUrl,
          eventKey: homey.eventKey,
          expiresAt: expires.getTime(),
        },
        { headers }
      )
    } catch {
      return Response.json(
        { error: "Refresh the Homey connection" },
        { status: 502, headers }
      )
    }
  }
)
