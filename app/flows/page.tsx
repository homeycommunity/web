import Link from "next/link"
import { auth } from "@/auth"
import { PanelsTopLeft, Workflow } from "lucide-react"

import { prisma } from "@/lib/prisma"
import { Button } from "@/components/ui/button"
import SignIn from "@/components/sign-in"

import { Studio } from "./studio"

export const metadata = { title: "Flow Studio" }

export default async function FlowStudio() {
  const userId = (await auth())?.user?.id
  const homeys = userId
    ? await prisma.homey.findMany({
        where: { userId },
        select: { id: true, name: true, homeyId: true },
        orderBy: { name: "asc" },
      })
    : []
  return (
    <main className="container space-y-7 py-9 md:py-12">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <header>
          <p className="eyebrow mb-3 flex items-center gap-2">
            <Workflow className="size-4" />
            Automations
          </p>
          <h1 className="text-4xl font-extrabold tracking-tighter md:text-5xl">
            Flow Studio
          </h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Choose what starts a Flow, which conditions must be true and what
            happens next.
          </p>
        </header>
        {!userId ? (
          <SignIn label="Sign in to use Homey" redirectTo="/flows" />
        ) : homeys.length ? (
          <Button asChild variant="outline">
            <Link href="/control/dashboards">
              <PanelsTopLeft />
              My dashboards
            </Link>
          </Button>
        ) : (
          <Button asChild>
            <Link href="/control/settings/profile">Connect Homey</Link>
          </Button>
        )}
      </div>
      <Studio homeys={homeys} />
    </main>
  )
}
