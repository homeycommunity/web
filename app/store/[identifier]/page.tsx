import { notFound } from "next/navigation"
import { auth } from "@/auth"

import { summarize } from "@/lib/catalog"
import { prisma } from "@/lib/prisma"
import { newestFirst } from "@/lib/store-versions"
import { StoreIdentifierView } from "@/app/store/[identifier]/view"

import { releaseDetails } from "./release"

export const dynamic = "force-dynamic"

export default async function StorePage({
  params: paramsPromise,
}: {
  params: Promise<{ identifier: string }>
}) {
  const params = await paramsPromise

  const session = await auth()
  const homeys = session?.user?.id
    ? await prisma.homey.findMany({
        where: { userId: session.user.id },
        select: {
          id: true,
          name: true,
          homeyId: true,
          localUrl: true,
          remoteForwardedUrl: true,
          HomeyApp: { select: { appId: true } },
        },
      })
    : []
  const app = await prisma.app.findFirst({
    where: {
      identifier: params.identifier,
    },
    select: {
      name: true,
      description: true,
      identifier: true,
      versions: {
        orderBy: newestFirst,
        select: {
          version: true,
          publishedAt: true,
          experimental: true,
          changelog: true,
          appinfo: true,
          env: true,
        },
      },
      author: { select: { name: true } },
    },
  })

  if (!app?.versions.length) notFound()

  const { versions, ...identity } = app
  return (
    <StoreIdentifierView
      app={identity}
      homeys={homeys}
      signedIn={!!session?.user?.id}
      versions={versions.map(({ appinfo, env, publishedAt, ...version }) => ({
        ...version,
        ...releaseDetails(appinfo),
        category: summarize(appinfo).categories[0],
        env: homeys.length ? env : null,
        date: publishedAt.toLocaleDateString("en-GB", {
          dateStyle: "medium",
          timeZone: "UTC",
        }),
      }))}
    />
  )
}
