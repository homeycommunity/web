import { z } from "zod"

const fieldName = z
  .string()
  .regex(/^[\w.-]{1,100}$/)
  .refine((name) => !["__proto__", "constructor", "prototype"].includes(name))
const common = { name: fieldName, title: z.string().nullish() }
const argument = z.discriminatedUnion("type", [
  z.object({
    ...common,
    type: z.enum(["number", "range"]),
    min: z.number().nullish(),
    max: z.number().nullish(),
    step: z.number().positive().nullish(),
    units: z.string().nullish(),
  }),
  z.object({ ...common, type: z.enum(["text", "time"]) }),
  z.object({
    ...common,
    type: z.literal("dropdown"),
    values: z.array(z.object({ id: z.string(), title: z.string() })).min(1),
  }),
])
const definition = z.object({
  title: z.string().min(1),
  ownerName: z.string().nullish(),
  ownerUri: z.string().nullish(),
  deprecated: z.boolean().nullish(),
  droptoken: z.array(z.unknown()).nullish(),
  args: z.array(argument).max(10).nullish(),
})
export function parseCards(data: unknown) {
  return Object.entries(z.record(z.string(), z.unknown()).parse(data))
    .flatMap(([id, raw]) => {
      const parsed = definition.safeParse(raw)
      if (
        !parsed.success ||
        parsed.data.deprecated ||
        parsed.data.droptoken?.length ||
        !id.startsWith("homey:")
      )
        return []
      const { title, ownerName, ownerUri, args } = parsed.data
      return [
        { id, title, source: ownerName || ownerUri || id, args: args ?? [] },
      ]
    })
    .sort(
      (a, b) =>
        a.source.localeCompare(b.source) || a.title.localeCompare(b.title)
    )
}
export type Card = ReturnType<typeof parseCards>[number]
export type Kind = "trigger" | "condition" | "action"
export type Catalog = Record<Kind, Card[]>
const selection = z.object({
  id: z.string().max(512),
  args: z.record(fieldName, z.string().max(500)),
})
export const draftSchema = z.object({
  name: z.string().max(80),
  trigger: selection,
  conditions: z.array(selection).max(8),
  actions: z.array(selection).max(12),
})
export type Selection = z.infer<typeof selection>
export type FlowDraft = z.infer<typeof draftSchema>
export function blankCard(): Selection {
  return { id: "", args: {} }
}
export function blankFlow(): FlowDraft {
  return {
    name: "",
    trigger: blankCard(),
    conditions: [],
    actions: [blankCard()],
  }
}

function parseValue(arg: Card["args"][number], raw: string | undefined) {
  if (!raw?.trim() || raw.includes("[[")) return
  switch (arg.type) {
    case "dropdown":
      return arg.values.some((item) => item.id === raw) ? raw : undefined
    case "time":
      return /^([01]\d|2[0-3]):[0-5]\d$/.test(raw) ? raw : undefined
    case "text":
      return raw
    default: {
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw)) return
      const value = Number(raw)
      if (
        !Number.isFinite(value) ||
        value < (arg.min ?? -Infinity) ||
        value > (arg.max ?? Infinity)
      )
        return
      if (arg.step) {
        const offset = (value - (arg.min ?? 0)) / arg.step
        if (Math.abs(offset - Math.round(offset)) > 1e-6) return
      }
      return value
    }
  }
}
function resolve(selection: Selection, options: Card[]) {
  const card = options.find((option) => option.id === selection.id)
  if (!card || card.args.length !== Object.keys(selection.args).length)
    return null
  const args: Record<string, string | number> = {}
  for (const arg of card.args) {
    const value = parseValue(arg, selection.args[arg.name])
    if (value === undefined) return null
    args[arg.name] = value
  }
  return { id: card.id, args }
}

export function compileFlow(input: unknown, catalog: Catalog) {
  const parsed = draftSchema.safeParse(input)
  if (!parsed.success) return null
  const draft = parsed.data
  const name = draft.name.trim()
  const trigger = resolve(draft.trigger, catalog.trigger)
  const conditions = draft.conditions.map((item) =>
    resolve(item, catalog.condition)
  )
  const actions = draft.actions.map((item) => resolve(item, catalog.action))
  if (
    !name ||
    !trigger ||
    !actions.length ||
    !actions.every((item) => item !== null) ||
    !conditions.every((item) => item !== null)
  )
    return null
  return { name, trigger, conditions, actions }
}
