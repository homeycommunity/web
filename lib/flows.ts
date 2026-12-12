import { z } from "zod"

import { parseApiKey, validateApiKey } from "./api-key"
import { homeyClient } from "./session-token"

export const flowBinding = z.object({
  flowHomeyId: z.string().min(1).max(191),
  flowId: z.string().regex(/^[a-zA-Z0-9_-]{1,191}$/),
})
type Binding = z.infer<typeof flowBinding>
const flowSchema = z.object({
  name: z.string(),
  enabled: z.boolean(),
  triggerable: z.boolean(),
})
function canTrigger(flow: z.infer<typeof flowSchema>) {
  return flow.enabled && flow.triggerable
}

async function manager(userId: string, flowHomeyId: string) {
  const client = await homeyClient(userId, { id: flowHomeyId })
  if (!client) throw new Error("Reconnect this Homey")
  return client
}
export async function listFlows(userId: string, homeyId: string) {
  const client = await manager(userId, homeyId)
  const response = await client.get("/flow/flow")
  return Object.entries(z.record(z.string(), flowSchema).parse(response.data))
    .filter(([, flow]) => canTrigger(flow))
    .map(([id, flow]) => ({ id, name: flow.name }))
}
export async function flowAccess(request: Request) {
  const origin = request.headers.get("origin")
  if (origin && origin !== new URL(request.url).origin)
    return new Response("Forbidden", { status: 403 })
  const token = parseApiKey(request.headers.get("authorization"))
  const key = token && (await validateApiKey(token))
  if (!key)
    return new Response("Invalid or expired key", {
      status: 401,
      headers: { "WWW-Authenticate": "Bearer" },
    })
  const binding = flowBinding.safeParse(key)
  if (!key.scopes.includes("homey:flows") || !binding.success)
    return new Response("A key bound to one Flow is required", { status: 403 })
  return { userId: key.userId, ...binding.data }
}
export async function triggerFlow({
  userId,
  flowHomeyId,
  flowId,
}: Binding & { userId: string }) {
  const client = await manager(userId, flowHomeyId)
  const path = "/flow/flow/" + flowId
  const current = await client.get(path)
  if (!canTrigger(flowSchema.parse(current.data)))
    throw new Error("Flow cannot be triggered")
  await client.post(path + "/trigger", {})
}
