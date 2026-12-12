import { prisma } from "./prisma"

type InstalledApp = {
  id: string
  name: string
  version: string
  origin: string
  channel?: string | null
  autoupdate?: boolean
}

export async function storeApps(apps: InstalledApp[], homeyId: string) {
  await prisma.$transaction([
    prisma.homeyApp.deleteMany({
      where: { homeyId, appId: { notIn: apps.map((app) => app.id) } },
    }),
    ...apps.map(({ id: appId, autoupdate, ...app }) => {
      const data = { ...app, autoUpdate: autoupdate }
      return prisma.homeyApp.upsert({
        where: { homeyId_appId: { homeyId, appId } },
        create: { ...data, homeyId, appId },
        update: data,
      })
    }),
  ])
}
