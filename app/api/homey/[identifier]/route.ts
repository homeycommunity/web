import { prisma } from "@/lib/prisma"

import { requireAuth, type AuthenticatedRequest } from "../../middleware"

export const dynamic = "force-dynamic"

export const GET = requireAuth(
  async (
    request: AuthenticatedRequest,
    { params }: { params: Promise<{ identifier: string }> }
  ) => {
    const { identifier } = await params

    const homey = await prisma.homey.findFirst({
      where: { homeyId: identifier, userId: request.auth.user.id },
      include: { HomeyApp: true },
    })
    if (!homey) {
      return Response.json({ error: "Homey not found" }, { status: 404 })
    }

    const { sessionToken, eventKey, ...homeyWithoutSensitiveData } = homey

    return Response.json({ homey: homeyWithoutSensitiveData })
  }
)
