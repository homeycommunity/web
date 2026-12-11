import { z } from "zod"

import { ApiScope } from "@/config/api-scopes"

export type HomeyOption = { id: string; name: string | null; homeyId: string }
export interface ApiKey {
  flowId: string | null
  flowHomeyId: string | null
  id: string
  name: string
  createdAt: string
  lastUsedAt: string | null
  expiresAt: string | null
  scopes?: ApiScope[] | null
}

const apiScopeSchema = z.enum([
  "read:apps",
  "write:apps",
  "read:versions",
  "write:versions",
  "homey:apps",
  "homey:devices",
  "homey:flows",
]) satisfies z.ZodType<ApiScope>

export const formSchema = z
  .object({
    flowHomeyId: z.string().optional(),
    flowId: z.string().optional(),
    name: z.string().trim().max(191).min(1, "Name is required"),
    scopes: z.array(apiScopeSchema).min(1, "At least one scope is required"),
    noExpiry: z.boolean(),
    expiresAt: z.date().nullable(),
    expiryPreset: z.string(),
  })
  .refine(
    (values) =>
      values.noExpiry || (values.expiresAt && values.expiresAt > new Date()),
    { path: ["expiresAt"], message: "Choose a future date." }
  )
  .refine(
    (values) =>
      !values.scopes.includes("homey:flows") ||
      (values.scopes.length === 1 && values.flowId && values.flowHomeyId),
    {
      path: ["scopes"],
      message: "Choose a Homey and Flow without any other scopes.",
    }
  )

export type FormValues = z.infer<typeof formSchema>
