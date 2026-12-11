import Link from "next/link"
import { redirect } from "next/navigation"
import { auth } from "@/auth"
import {
  ArrowRight,
  Blocks,
  House,
  KeyRound,
  PanelsTopLeft,
} from "lucide-react"

import { prisma } from "@/lib/prisma"
import { PageHeading } from "@/components/page-heading"

export default async function Dashboard() {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) redirect("/")
  const [homeys, apps, keys] = await Promise.all([
    prisma.homey.count({ where: { userId } }),
    prisma.app.count({ where: { authorId: userId } }),
    prisma.apiKey.count({
      where: {
        userId,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
    }),
  ])
  const cards = [
    {
      title: "My Homeys",
      Icon: House,
      value: homeys,
      href: "/control/homeys",
      action: homeys ? "Manage Homeys" : "Connect a Homey",
    },
    {
      title: "My apps",
      Icon: Blocks,
      value: apps,
      href: "/control/apps",
      action: apps ? "Manage releases" : "Add an app",
    },
    {
      title: "Unexpired keys",
      Icon: KeyRound,
      value: keys,
      href: "/control/settings/api-keys",
      action: "Manage API keys",
    },
  ]
  return (
    <main className="container max-w-6xl px-5 py-10">
      <PageHeading
        title="Dashboard"
        description="Manage your Homeys, community apps and external connections."
      />
      <Link
        className="mb-6 flex items-center gap-4 rounded-2xl bg-[#0b2936] p-6 text-white hover:bg-[#103b48] md:p-8"
        href="/control/dashboards"
      >
        <PanelsTopLeft
          aria-hidden
          className="hidden size-12 shrink-0 rounded-xl bg-white/10 p-3 text-[#7de5c5] sm:block"
        />
        <div className="flex-1">
          <h2 className="text-xl font-bold">Device dashboards</h2>
          <p className="mt-1 text-slate-200">
            Choose devices and arrange live readings by room or routine.
          </p>
        </div>
        <ArrowRight aria-hidden className="shrink-0" />
      </Link>
      <div className="grid gap-5 md:grid-cols-3">
        {cards.map((card) => (
          <Link
            className="surface-link flex flex-col"
            href={card.href}
            key={card.href}
          >
            <h2 className="flex flex-wrap items-center gap-2 font-medium">
              <card.Icon aria-hidden className="size-5 text-primary" />
              {card.title}
            </h2>
            <p className="my-4 text-4xl font-bold">{card.value}</p>
            <span className="flex items-center gap-2 text-sm">
              {card.action}
              <ArrowRight aria-hidden className="size-4" />
            </span>
          </Link>
        ))}
      </div>
      <section className="my-6 rounded-2xl border bg-card p-6">
        <h2 className="text-xl font-bold">Homey Flows</h2>
        <p className="my-3 text-muted-foreground">
          Give an external service or MCP client access to one Flow at a time.
        </p>
        <Link
          className="underline"
          href={homeys ? "/control/settings/api-keys" : "/control/homeys"}
        >
          {homeys ? "Set up Flow access" : "Connect your Homey first"}
        </Link>
      </section>
      <Link href="/docs/api" className="underline">
        API reference
      </Link>
    </main>
  )
}
