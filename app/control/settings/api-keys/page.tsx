import { redirect } from "next/navigation"
import { auth } from "@/auth"

import { prisma } from "@/lib/prisma"
import { PageHeading } from "@/components/page-heading"

import { ApiKeysForm } from "./api-keys-form"

export default async function ApiKeysPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/")
  const homeys = await prisma.homey.findMany({
    where: { userId: session.user.id },
    select: { id: true, name: true, homeyId: true },
  })
  return (
    <main className="container max-w-6xl px-5 py-10">
      <PageHeading
        title="API keys"
        description="Create a separate key for each integration. Revoke a key here to stop its access."
      />
      <ApiKeysForm homeys={homeys} />
      <section className="mt-6 space-y-3 rounded-2xl border bg-card p-6 text-sm leading-6 [overflow-wrap:anywhere]">
        <h2 className="text-xl font-bold">External Flows and MCP</h2>
        <p>
          Select Homey Flows when creating a key, then choose one enabled,
          manually triggerable standard Flow. Anyone with this key can run that
          Flow, including any actions you add to it later.
        </p>
        <p>
          Send <code>Authorization: Bearer &lt;key&gt;</code> over HTTPS. Never
          put the key in a URL.
        </p>
        <p>
          External service: <code>POST /api/v1/flows/trigger</code> with an
          empty body.
        </p>
        <p>
          MCP: connect a Streamable HTTP client to <code>/api/mcp</code> on this
          site. Require approval for <code>trigger_flow</code> with{" "}
          <code>{'{"confirm":true}'}</code>.
        </p>
        <p>
          Each call runs the Flow again. If a request times out, check Homey
          before retrying.
        </p>
      </section>
    </main>
  )
}
