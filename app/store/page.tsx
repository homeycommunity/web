import Link from "next/link"
import { ArrowUpRight, Search } from "lucide-react"
import { z } from "zod"

import { prisma } from "@/lib/prisma"
import { newestFirst } from "@/lib/store-versions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PageHeading } from "@/components/page-heading"

const count = z
  .array(z.unknown())
  .transform((items) => items.length)
  .catch(0)
const metadata = z.object({
  drivers: count,
  flow: z
    .object({ triggers: count, conditions: count, actions: count })
    .catch({ triggers: 0, conditions: 0, actions: 0 }),
})
const filters = z.object({
  q: z.string().trim().catch(""),
  release: z.enum(["all", "stable", "experimental"]).catch("all"),
  sort: z.enum(["name", "recent"]).catch("name"),
})
export default async function StorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { q, release, sort } = filters.parse(await searchParams)
  const apps = await prisma.app.findMany({
    where: {
      versions: { some: {} },
      OR: [
        { name: { contains: q } },
        { identifier: { contains: q } },
        { description: { contains: q } },
      ],
    },
    orderBy: { name: "asc" },
    select: {
      identifier: true,
      name: true,
      description: true,
      versions: {
        orderBy: newestFirst,
        take: 1,
        select: {
          version: true,
          experimental: true,
          appinfo: true,
          publishedAt: true,
        },
      },
    },
  })
  const results = apps.filter(
    ({ versions: [latest] }) =>
      latest &&
      (release === "all" ||
        latest.experimental === (release === "experimental"))
  )
  if (sort === "recent")
    results.sort(
      (left, right) =>
        right.versions[0].publishedAt.getTime() -
        left.versions[0].publishedAt.getTime()
    )
  return (
    <main className="container px-5 py-10">
      <PageHeading
        title="Community Store"
        description="Find apps for your devices and see which Flow cards they add."
      />
      <form
        key={JSON.stringify([q, release, sort])}
        action="/store"
        className="grid gap-3 rounded-2xl border bg-card p-4 shadow-sm md:grid-cols-[1fr_auto_auto_auto]"
      >
        <Input
          type="search"
          name="q"
          aria-label="Search apps"
          placeholder="Search apps"
          defaultValue={q}
        />
        <select
          name="release"
          className="rounded-md border bg-background p-2 text-sm"
          aria-label="Release type"
          defaultValue={release}
        >
          <option value="all">All releases</option>
          <option value="stable">Stable only</option>
          <option value="experimental">Experimental only</option>
        </select>
        <select
          name="sort"
          className="rounded-md border bg-background p-2 text-sm"
          aria-label="Sort apps"
          defaultValue={sort}
        >
          <option value="name">Name A–Z</option>
          <option value="recent">Recently updated</option>
        </select>
        <Button>
          <Search aria-hidden />
          Search
        </Button>
      </form>
      <p className="my-5 text-sm text-muted-foreground">
        {results.length} results
      </p>
      {!results.length && (
        <div className="rounded-xl border p-8 text-center">
          {q || release !== "all" ? (
            <>
              No matching apps.{" "}
              <Link className="underline" href="/store">
                Clear filters
              </Link>
            </>
          ) : (
            "No apps have been published yet."
          )}
        </div>
      )}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {results.map(({ versions: [latest], ...app }) => {
          const info = metadata
            .catch({
              drivers: 0,
              flow: { actions: 0, conditions: 0, triggers: 0 },
            })
            .parse(latest.appinfo)
          return (
            <Link
              key={app.identifier}
              href={"/store/" + encodeURIComponent(app.identifier)}
              className="surface-link flex min-w-0 flex-col gap-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  aria-hidden
                  className="mr-1 grid size-10 place-items-center rounded-xl bg-secondary text-xl font-bold text-secondary-foreground"
                >
                  {app.name.slice(0, 1).toUpperCase()}
                </span>
                <Badge variant="secondary">v{latest.version}</Badge>
                {latest.experimental && (
                  <Badge variant="outline">Experimental</Badge>
                )}
                <ArrowUpRight
                  aria-hidden
                  className="ml-auto size-5 text-muted-foreground"
                />
              </div>
              <h2 className="break-words text-xl font-bold">{app.name}</h2>
              <p className="line-clamp-3 break-words text-muted-foreground">
                {app.description}
              </p>
              <div className="mt-auto grid grid-cols-2 gap-2 border-t pt-4 text-sm tabular-nums text-muted-foreground">
                <span>{info.drivers} devices</span>
                <span>{info.flow.triggers} triggers</span>
                <span>{info.flow.conditions} conditions</span>
                <span>{info.flow.actions} actions</span>
              </div>
            </Link>
          )
        })}
      </div>
    </main>
  )
}
