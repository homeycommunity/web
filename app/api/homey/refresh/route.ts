import { ReconnectHomey } from "@/lib/homey-cloud"
import { refreshHomeys } from "@/lib/homey-sync"

import { requireAuth } from "../../middleware"

export const POST = requireAuth(async (req) => {
  try {
    return Response.json(await refreshHomeys(req.auth.user.id))
  } catch (error) {
    if (error instanceof ReconnectHomey)
      return Response.json(
        { error: "Reconnect your Homey account in Profile." },
        { status: 401 }
      )
    return Response.json(
      { error: "Could not refresh Homeys. Try again later." },
      { status: 502 }
    )
  }
})
