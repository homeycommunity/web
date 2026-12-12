import { NextRequest, NextResponse } from "next/server"

import { installerGrant } from "@/lib/homey-cloud"
import { connectHomeys } from "@/lib/homey-sync"

import { AuthenticatedRequest, requireAuth } from "../../middleware"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
}

export async function OPTIONS(req: NextRequest) {
  return NextResponse.json({}, { headers: corsHeaders })
}

export const dynamic = "force-dynamic"

export const POST = requireAuth(async (req: AuthenticatedRequest) => {
  const input = await req.json().catch(() => null)
  const grant = installerGrant.safeParse(input?.token)
  if (!grant.success)
    return NextResponse.json(
      { error: "Invalid Homey grant" },
      { status: 400, headers: corsHeaders }
    )
  try {
    const result = await connectHomeys(req.auth.user.id, grant.data)
    return NextResponse.json(result, { headers: corsHeaders })
  } catch {
    return NextResponse.json(
      { error: "Could not verify the Homey account" },
      { status: 502, headers: corsHeaders }
    )
  }
})
