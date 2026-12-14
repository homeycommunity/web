import { z } from "zod"

const localized = z
  .union([
    z.string(),
    z.object({ en: z.string() }).transform((value) => value.en),
  ])
  .catch("")
const driver = z.object({ id: z.string(), name: localized })
const card = z.object({
  id: z.string(),
  title: localized,
  hint: localized,
  args: z
    .array(
      z.object({
        name: z.string(),
        type: z.string(),
        filter: z.string().optional().catch(undefined),
      })
    )
    .catch([]),
})
const cards = z.array(card).catch([])
const release = z.object({
  drivers: z.array(driver).catch([]),
  flow: z
    .object({ triggers: cards, conditions: cards, actions: cards })
    .catch({ triggers: [], conditions: [], actions: [] }),
})
export function releaseDetails(info: unknown) {
  return release
    .catch({ drivers: [], flow: { triggers: [], conditions: [], actions: [] } })
    .parse(info)
}
export type ReleaseDetails = ReturnType<typeof releaseDetails>
