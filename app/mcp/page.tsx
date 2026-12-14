import Link from "next/link"
import { auth } from "@/auth"
import { ArrowRight, KeyRound, ShieldCheck, Workflow } from "lucide-react"

import { prisma } from "@/lib/prisma"
import { Button } from "@/components/ui/button"
import { McpMark } from "@/components/portal-art"
import SignIn from "@/components/sign-in"

import { Setup } from "./setup"

export const metadata = { title: "MCP server" }
export default async function McpPage() {
  const id = (await auth())?.user?.id
  const connected = id && (await prisma.homey.count({ where: { userId: id } }))
  const create = "/control/settings/api-keys?create=flow"
  return (
    <main className="container py-10 md:py-14">
      <div className="grid items-start gap-8 lg:grid-cols-[.9fr_1.1fr] lg:gap-16">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <span className="rounded-2xl bg-teal-400/15 p-3 text-teal-700 dark:text-teal-300">
              <McpMark className="size-8" />
            </span>
            <span className="eyebrow">MCP server</span>
          </div>
          <h1 className="text-4xl font-extrabold leading-tight tracking-[-.05em] md:text-5xl">
            Connect an assistant to{" "}
            <span className="text-spectrum">Homey Flows.</span>
          </h1>
          <p className="text-lg leading-relaxed text-muted-foreground">
            Use the Model Context Protocol to run one specific Flow from an AI
            client. You choose the Flow and when access expires.
          </p>
          <ol className="space-y-6">
            {[
              {
                title: "Connect your Homey",
                text: "Sign in, open Profile and approve Homey access.",
                Icon: Workflow,
              },
              {
                title: "Create a Flow key",
                text: "Choose an enabled standard Flow with a manual trigger. Copy the key once and store it privately.",
                Icon: KeyRound,
              },
              {
                title: "Require approval in your client",
                text: "Review every trigger_flow call before allowing it. A timeout can still mean the Flow ran. Check Homey before retrying.",
                Icon: ShieldCheck,
              },
            ].map(({ title, text, Icon }) => (
              <li key={title} className="flex gap-4">
                <Icon className="mt-1 size-5 shrink-0 text-primary" />
                <div>
                  <h2 className="text-lg font-bold">{title}</h2>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-3">
            {!id ? (
              <SignIn label="Sign in to get started" redirectTo="/mcp" />
            ) : (
              <Button asChild>
                <Link href={connected ? create : "/control/settings/profile"}>
                  {connected ? "Create Flow key" : "Connect Homey"}
                  <ArrowRight />
                </Link>
              </Button>
            )}
            <Button variant="outline" asChild>
              <Link href="/docs/api">API reference</Link>
            </Button>
          </div>
        </div>
        <Setup />
      </div>
    </main>
  )
}
