import { z } from "zod"

import { prisma } from "./prisma"
import { newestFirst } from "./store-versions"

const count = z
  .array(z.unknown())
  .transform((items) => items.length)
  .catch(0)
const metadata = z.object({
  category: z
    .union([z.string(), z.array(z.string())])
    .transform((value) => (Array.isArray(value) ? value : [value]))
    .catch([]),
  drivers: count,
  flow: z
    .object({ triggers: count, conditions: count, actions: count })
    .catch({ triggers: 0, conditions: 0, actions: 0 }),
})
export function summarize(info: unknown) {
  const { category, drivers, flow } = metadata.parse(
    z.record(z.string(), z.unknown()).catch({}).parse(info)
  )
  const categories = Array.from(
    new Set(category.map((item) => item.trim().toLowerCase()).filter(Boolean))
  )
  return {
    categories: categories.length ? categories : ["other"],
    drivers,
    ...flow,
  }
}

const identity = {
  name: true,
  identifier: true,
  description: true,
  author: { select: { name: true } },
} as const
const release = {
  version: true,
  experimental: true,
  publishedAt: true,
  appinfo: true,
} as const
export async function catalog() {
  const apps = await prisma.app.findMany({
    where: { versions: { some: {} } },
    orderBy: { name: "asc" },
    select: {
      ...identity,
      versions: { orderBy: newestFirst, take: 1, select: release },
    },
  })
  return apps.flatMap(({ versions: [latest], ...app }) =>
    latest
      ? [
          {
            ...app,
            ...summarize(latest.appinfo),
            version: latest.version,
            experimental: latest.experimental,
            published: latest.publishedAt.getTime(),
          },
        ]
      : []
  )
}
export type StoreApp = Awaited<ReturnType<typeof catalog>>[number]
export async function recentApps(): Promise<StoreApp[]> {
  const versions = await prisma.appVersion.findMany({
    orderBy: newestFirst,
    take: 24,
    select: { ...release, app: { select: identity } },
  })
  const seen = new Set<string>()
  return versions
    .flatMap(({ app, appinfo, version, experimental, publishedAt }) => {
      if (seen.has(app.identifier)) return []
      seen.add(app.identifier)
      return [
        {
          ...app,
          ...summarize(appinfo),
          version,
          experimental,
          published: publishedAt.getTime(),
        },
      ]
    })
    .slice(0, 4)
}
