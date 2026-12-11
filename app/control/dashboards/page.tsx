import { redirect } from "next/navigation"
import { auth } from "@/auth"

import { prisma } from "@/lib/prisma"
import { PageHeading } from "@/components/page-heading"

import { Dashboards } from "./dashboards"
import { dashboardSchema, defaultLayout } from "./schema"

export default async function DeviceDashboards() {
  const userId = (await auth())?.user?.id
  if (!userId) redirect("/")
  const [boards, homeys] = await Promise.all([
    prisma.dashboard.findMany({
      where: { userId },
      select: {
        id: true,
        name: true,
        homeyId: true,
        deviceIds: true,
        layout: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.homey.findMany({
      where: { userId },
      select: { id: true, homeyId: true, name: true },
      orderBy: { name: "asc" },
    }),
  ])
  return (
    <main className="container max-w-6xl px-5 py-10">
      <PageHeading
        title="Device dashboards"
        description="Start with a room, adjust devices, explore Homey Insights and run your favorite Flows."
      />
      <Dashboards
        key={userId}
        initial={boards.map((board) => ({
          ...dashboardSchema.parse({
            ...board,
            layout: board.layout ?? defaultLayout,
          }),
          id: board.id,
        }))}
        homeys={homeys}
      />
    </main>
  )
}
