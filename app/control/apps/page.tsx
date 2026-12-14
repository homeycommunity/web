import { redirect } from "next/navigation"
import { auth } from "@/auth"

import { prisma } from "@/lib/prisma"
import { newestFirst } from "@/lib/store-versions"
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { PageHeading } from "@/components/page-heading"
import { AppPlus } from "@/app/control/apps/app-plus"
import { AppRow } from "@/app/control/apps/app-row"

export const dynamic = "force-dynamic"

export default async function Page() {
  const session = await auth()
  if (!session?.user?.id) redirect("/")
  const apps = await prisma.app.findMany({
    where: { authorId: session.user.id },
    include: {
      versions: { orderBy: newestFirst, select: { version: true } },
    },
  })

  const totalVersions = apps.reduce((sum, app) => sum + app.versions.length, 0)

  return (
    <section className="container">
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <PageHeading
            title="My apps"
            description="Manage your apps and publish new versions."
          />
          <AppPlus />
        </div>
        <dl className="grid gap-3 sm:grid-cols-3">
          {[
            { label: "Apps", value: apps.length },
            { label: "Versions", value: totalVersions },
            {
              label: "Versions per app",
              value: apps.length
                ? (totalVersions / apps.length).toFixed(1)
                : "0",
            },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-2xl border bg-card p-5">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-3xl font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="min-w-0 rounded-2xl border bg-card p-3 sm:p-5">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="h-11 text-sm font-semibold">
                  Name
                </TableHead>
                <TableHead className="h-11 text-sm font-semibold">
                  Identifier
                </TableHead>
                <TableHead className="h-11 text-sm font-semibold">
                  Version
                </TableHead>
                <TableHead className="h-11 text-sm font-semibold">
                  Upload
                </TableHead>
                <TableHead className="h-11 text-sm font-semibold">
                  Delete
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {apps.length === 0 ? (
                <TableRow>
                  <TableHead colSpan={5} className="h-[300px] border-none">
                    <div className="flex flex-col items-center justify-center gap-6 text-center">
                      <div className="space-y-2">
                        <h3 className="text-2xl font-semibold">No apps yet</h3>
                        <p className="text-lg text-muted-foreground">
                          Create your first app to get started!
                        </p>
                      </div>
                    </div>
                  </TableHead>
                </TableRow>
              ) : (
                apps.map((app) => <AppRow key={app.id} app={app} />)
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </section>
  )
}
