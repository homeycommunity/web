import { disconnectHomeys } from "@/lib/homey-sync"

import { requireAuth } from "../../middleware"

export const POST = requireAuth(async (req) => {
  await disconnectHomeys(req.auth.user.id)
  return Response.json({ success: true })
})
