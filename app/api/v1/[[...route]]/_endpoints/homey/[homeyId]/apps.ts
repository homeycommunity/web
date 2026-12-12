import { Context } from "hono"
import { describeRoute } from "hono-openapi"

import { homeyClient } from "@/lib/session-token"

export const homeyApps = {
  url: "/homey/:homeyId/apps",
  method: "GET",
  description: describeRoute({
    tags: ["homey"],
    summary: "Get apps for a homey",
    security: [{ bearerAuth: ["homey:apps"] }],
  }),
  handler: async (c: Context) => {
    const apiKey = c.get("apiKey") as { userId: string }
    const homeyId = c.req.param("homeyId")
    if (!homeyId) return c.json({ error: "Homey not found" }, 404)
    try {
      const client = await homeyClient(apiKey.userId, { homeyId })
      if (!client) return c.json({ error: "Homey not connected" }, 404)
      return c.json((await client.get("/apps/app")).data)
    } catch {
      return c.json({ error: "Could not load Homey apps" }, 502)
    }
  },
}
