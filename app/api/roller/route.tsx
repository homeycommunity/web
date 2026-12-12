import { refreshHomeys } from "@/lib/homey-sync"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  if (
    !process.env.ROLLER_KEY ||
    process.env.ROLLER_KEY !== request.headers.get("x-roller-key")
  ) {
    return new Response(null, { status: 401 })
  }
  const force = request.headers.get("x-force-update") === "true"
  const tokens = await prisma.homeyToken.findMany({
    where: {
      refreshToken: { not: null },
      ...(!force && { expires: { lte: new Date(Date.now() + 900000) } }),
    },
    select: { userId: true, accessToken: true },
  })
  let failed = 0
  let offline = 0
  for (const { userId, accessToken } of tokens) {
    try {
      const result = await refreshHomeys(userId, accessToken)
      offline += result.failed
    } catch {
      failed++
    }
  }
  return Response.json(
    { accounts: tokens.length, failed, offline },
    { headers: { "Cache-Control": "no-store" } }
  )
}
