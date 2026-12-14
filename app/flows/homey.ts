import type { AxiosInstance } from "axios"
import { z } from "zod"

import { compileFlow, parseCards } from "./model"

const flowInfo = z.object({
  name: z.string(),
  enabled: z.boolean(),
  triggerable: z.boolean().optional(),
})
export async function readStudio(client: Pick<AxiosInstance, "get">) {
  const [triggers, conditions, actions, flows] = await Promise.all([
    client.get<unknown>("/flow/flowcardtrigger"),
    client.get<unknown>("/flow/flowcardcondition"),
    client.get<unknown>("/flow/flowcardaction"),
    client.get<unknown>("/flow/flow"),
  ])
  return {
    catalog: {
      trigger: parseCards(triggers.data),
      condition: parseCards(conditions.data),
      action: parseCards(actions.data),
    },
    flows: Object.entries(z.record(z.string(), flowInfo).parse(flows.data))
      .map(([id, f]) => ({ id, ...f }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  }
}

export async function publishFlow(
  client: Pick<AxiosInstance, "get" | "post">,
  input: unknown
) {
  const { catalog, flows } = await readStudio(client)
  const flow = compileFlow(input, catalog)
  if (!flow)
    return {
      error:
        "A card or setting is no longer available. Reload to check your Homey.",
    } as const
  if (
    flows.some((f) => f.name.trim().toLowerCase() === flow.name.toLowerCase())
  )
    return {
      error:
        "This name already exists on Homey. Check the existing Flow or choose another name.",
    } as const
  try {
    const result = await client.post<unknown>("/flow/flow", {
      ...flow,
      enabled: false,
    })
    const created = z
      .object({ id: z.string().min(1), enabled: z.literal(false) })
      .safeParse(result.data)
    if (created.success) return { created: created.data.id } as const
  } catch {
    // A write may have reached Homey even if the response did not arrive.
  }
  return {
    error: "Creation unconfirmed. Check your Homey before trying again.",
  } as const
}
