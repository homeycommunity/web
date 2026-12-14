import Link from "next/link"
import { redirect } from "next/navigation"
import { auth } from "@/auth"
import { ArrowUpRight, Workflow } from "lucide-react"

import { prisma } from "@/lib/prisma"
import { PageHeading } from "@/components/page-heading"
import { McpMark } from "@/components/portal-art"

import { ApiKeysForm } from "./api-keys-form"

export default async function ApiKeysPage({
  searchParams,
}: {
  searchParams: Promise<{ create?: string }>
}) {
  const session = await auth()
  if (!session?.user?.id) redirect("/")
  const homeys = await prisma.homey.findMany({
    where: { userId: session.user.id },
    select: { id: true, name: true, homeyId: true },
  })
  return (
    <main className="container space-y-6">
      <PageHeading
        eyebrow="Developer tools"
        title="API keys"
        description="Give each integration its own permissions and expiry. Revoke a key here to stop its access."
      />
      <ApiKeysForm
        homeys={homeys}
        startFlow={(await searchParams).create === "flow"}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Link href="/mcp" className="surface-link">
          <McpMark className="mb-4 size-8 text-teal-600 dark:text-teal-300" />
          <h2 className="flex items-center gap-2 text-xl font-bold">
            Set up MCP <ArrowUpRight className="size-4" />
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Configure your assistant and check tool access without running a
            Flow.
          </p>
        </Link>
        <section className="sheet text-sm leading-6">
          <Workflow className="mb-4 size-8 text-primary" />
          <h2 className="mb-2 text-xl font-bold">External Flows</h2>
          <code className="break-all text-primary">
            POST /api/v1/flows/trigger
          </code>
          <p className="mt-2 text-muted-foreground">
            Send an empty body with{" "}
            <code>Authorization: Bearer &lt;key&gt;</code> over HTTPS. Every
            request runs the assigned Flow. Check Homey before retrying.
          </p>
        </section>
      </div>
    </main>
  )
}
