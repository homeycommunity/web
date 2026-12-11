import { NextResponse } from "next/server"

import { requireScopes } from "@/lib/api-key"
import { deviceTiles, readDevices } from "@/lib/homey-devices"
import { AuthenticatedRequest, requireAuth } from "@/app/api/middleware"

export const dynamic = "force-dynamic"

export const GET = requireAuth(
  requireScopes<{ params: Promise<{ identifier: string }> }>(["homey:devices"])(
    async (
      req: AuthenticatedRequest,
      { params }: { params: Promise<{ identifier: string }> }
    ) => {
      try {
        const devices = await readDevices(
          req.auth.user.id,
          (await params).identifier
        )
        if (devices === null)
          return NextResponse.json(
            { error: "Homey not connected" },
            { status: 404 }
          )
        return NextResponse.json(
          req.nextUrl.searchParams.get("view") === "dashboard"
            ? deviceTiles(devices)
            : devices,
          { headers: { "Cache-Control": "private, no-store" } }
        )
      } catch {
        return NextResponse.json(
          { error: "Could not load devices" },
          { status: 502 }
        )
      }
    }
  )
)
