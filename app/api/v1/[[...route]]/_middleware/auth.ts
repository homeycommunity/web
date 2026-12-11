import { bearerAuth } from "hono/bearer-auth"

import type { ApiScope } from "@/config/api-scopes"
import { validateApiKey } from "@/lib/api-key"

export const auth = (...required: ApiScope[]) =>
  bearerAuth<{
    Variables: {
      apiKey: NonNullable<Awaited<ReturnType<typeof validateApiKey>>>
    }
  }>({
    verifyToken: async (token, c) => {
      const apiKey = await validateApiKey(token)
      if (
        !apiKey ||
        !required.every((scope) => apiKey.scopes.includes(scope))
      ) {
        return false
      }
      c.set("apiKey", apiKey)
      return true
    },
  })
