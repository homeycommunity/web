import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js"
import { z } from "zod"

import { flowAccess, triggerFlow } from "@/lib/flows"

export async function POST(request: Request) {
  const access = await flowAccess(request)
  if (access instanceof Response) return access
  const server = new McpServer({ name: "homey-community", version: "1.0.0" })
  server.registerTool(
    "trigger_flow",
    {
      description:
        "Run the single Homey Flow bound to this key. Ask the user before triggering. Never retry automatically.",
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: false,
      },
      inputSchema: { confirm: z.literal(true) },
    },
    async () => {
      try {
        await triggerFlow(access)
        return {
          content: [{ type: "text", text: "Homey accepted the trigger." }],
        }
      } catch {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: "Trigger not confirmed. Check Homey before retrying.",
            },
          ],
        }
      }
    }
  )
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  })
  await server.connect(transport)
  try {
    return await transport.handleRequest(request)
  } finally {
    await server.close()
  }
}
