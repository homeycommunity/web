import Link from "next/link"
import { redirect } from "next/navigation"
import { auth } from "@/auth"
import {
  ArrowRight,
  ArrowUpRight,
  Blocks,
  House,
  KeyRound,
  LayoutDashboard,
  Plus,
} from "lucide-react"

import { prisma } from "@/lib/prisma"
import { Button } from "@/components/ui/button"
import { PageHeading } from "@/components/page-heading"
import { McpMark } from "@/components/portal-art"

import { layoutSchema } from "./dashboards/schema"

export default async function Dashboard() {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) redirect("/")
  const [homeys, apps, keys, boards] = await Promise.all([
    prisma.homey.findMany({
      where: { userId },
      select: { homeyId: true, name: true },
    }),
    prisma.app.count({ where: { authorId: userId } }),
    prisma.apiKey.count({
      where: {
        userId,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
    }),
    prisma.dashboard.findMany({
      where: { userId },
      select: {
        id: true,
        name: true,
        homeyId: true,
        layout: true,
        deviceIds: true,
      },
      orderBy: { name: "asc" },
    }),
  ])
  const name = session.user?.name?.trim().split(/\s+/)[0]
  const cards = [
    {
      title: "My Homeys",
      Icon: House,
      value: homeys.length,
      href: "/control/homeys",
      action: homeys.length ? "Manage connections" : "Connect Homey",
    },
    {
      title: "My apps",
      Icon: Blocks,
      value: apps,
      href: "/control/apps",
      action: apps ? "Manage releases" : "Publish an app",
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
    <main className="container">
      <PageHeading
        title={name ? "Welcome back, " + name : "Your workspace"}
        description="Open a dashboard, manage your apps or connect a new service."
      />
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="section-title">Your dashboards</h2>
          {boards.length > 0 && (
            <Button asChild size="sm" variant="outline">
              <Link href="/control/dashboards">
                Manage dashboards <ArrowRight />
              </Link>
            </Button>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {boards.map((board) => {
            const homey = homeys.find((item) => item.homeyId === board.homeyId)
            const layout = layoutSchema.safeParse(board.layout).data
            return (
              <Link
                key={board.id}
                data-scene={layout?.scene}
                className={
                  "board-canvas min-w-0 transition hover:ring-2 hover:ring-primary " +
                  (boards.length === 1 ? "sm:col-span-2" : "")
                }
                data-palette={layout?.palette ?? "Aurora"}
                href={{
                  pathname: "/control/dashboards",
                  query: { board: board.id },
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="tile-symbol">
                    <LayoutDashboard className="size-5" />
                  </span>
                  <ArrowUpRight aria-hidden />
                </div>
                <h3 className="mb-1 mt-6 text-2xl font-extrabold">
                  {board.name}
                </h3>
                <p className="truncate text-sm text-muted-foreground">
                  {homey ? homey.name || homey.homeyId : "Reconnect Homey"} ·{" "}
                  {Array.isArray(board.deviceIds) ? board.deviceIds.length : 0}{" "}
                  devices · {layout?.flowIds?.length ?? 0} Flows
                </p>
              </Link>
            )
          })}
          {!boards.length && (
            <div className="board-canvas sm:col-span-2" data-palette="Aurora">
              <h3 className="mb-2 text-2xl font-extrabold">
                Start with one room
              </h3>
              <p className="text-muted-foreground">
                Bring lights, temperature and favorite Flows together on one
                screen.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild>
                  <Link
                    href={
                      homeys.length
                        ? "/control/dashboards"
                        : "/control/settings/profile"
                    }
                  >
                    <Plus />
                    {homeys.length ? "Create a dashboard" : "Connect Homey"}
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/dashboards">Try sample devices</Link>
                </Button>
              </div>
            </div>
          )}
        </div>
      </section>
      <div className="my-6 grid gap-4 sm:grid-cols-3">
        {cards.map(({ href, title, Icon, value, action }) => (
          <Link className="surface-link flex flex-col" href={href} key={href}>
            <h2 className="flex flex-wrap items-center gap-2 font-semibold">
              <Icon aria-hidden className="size-5 text-primary" />
              {title}
            </h2>
            <p className="my-4 text-4xl font-extrabold">{value}</p>
            <span className="mt-auto flex items-center justify-between gap-2 text-sm text-muted-foreground">
              {action}
              <ArrowRight aria-hidden className="size-4 shrink-0" />
            </span>
          </Link>
        ))}
      </div>
      <Link
        href="/mcp"
        className="surface-link flex flex-wrap items-center gap-4 bg-gradient-to-r from-teal-400/10 to-card"
      >
        <McpMark className="size-9 text-teal-700 dark:text-teal-300" />
        <div className="min-w-40 flex-1">
          <h2 className="text-xl font-bold">Set up MCP</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Give an assistant access to one Homey Flow with a dedicated key.
          </p>
        </div>
        <ArrowRight />
      </Link>
    </main>
  )
}
