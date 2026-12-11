import { notFound } from "next/navigation"
import { auth } from "@/auth"
import { Homey, HomeyApp } from "@prisma/client"

import { prisma } from "@/lib/prisma"
import { newestFirst } from "@/lib/store-versions"
import { StoreIdentifierView } from "@/app/store/[identifier]/view"

export const dynamic = "force-dynamic"

export default async function StorePage({
  params: paramsPromise,
}: {
  params: Promise<{ identifier: string }>
}) {
  const params = await paramsPromise

  const session = await auth()
  let homeys: (Homey & { HomeyApp: HomeyApp[] })[] = []
  if (session?.user?.id) {
    homeys = await prisma.homey.findMany({
      where: {
        userId: session.user.id,
      },
      include: {
        HomeyApp: true,
      },
    })
  }

  const app = await prisma.app.findFirst({
    where: {
      identifier: params.identifier,
    },
    include: {
      versions: {
        orderBy: newestFirst,
      },
      author: true,
    },
  })

  if (!app?.versions.length) notFound()

  return <StoreIdentifierView app={app} homeys={homeys} />
}
