import type { Homey, Prisma } from "@prisma/client"
import { connect } from "emitter-io"
import { z } from "zod"

import { fetchHomeys, ReconnectHomey, type HomeyGrant } from "./homey-cloud"
import {
  cloudRequest,
  cloudToken,
  encryptedGrant,
  withHomeyLock,
  type CloudToken,
} from "./homey-tokens"
import { prisma } from "./prisma"
import { managerClient, renewSession } from "./session-token"
import { storeApps } from "./store-apps"

type Homeys = Awaited<ReturnType<typeof fetchHomeys>>

async function reconcile(
  tx: Prisma.TransactionClient,
  userId: string,
  homeys: Homeys,
  reset: boolean
) {
  // Only a complete, validated /user/me response can remove access to a Homey.
  await tx.homey.deleteMany({
    where: { userId, homeyId: { notIn: homeys.map((item) => item.homeyId) } },
  })
  const saved: Homey[] = []
  for (const item of homeys) {
    const where = { homeyId_userId: { userId, homeyId: item.homeyId } }
    const previous = await tx.homey.findUnique({
      where,
      select: { remoteUrl: true },
    })
    const clearSession = reset || previous?.remoteUrl !== item.remoteUrl
    saved.push(
      await tx.homey.upsert({
        where,
        create: { ...item, userId },
        update: { ...item, ...(clearSession ? { sessionToken: null } : {}) },
      })
    )
  }
  return saved
}

export async function connectHomeys(userId: string, grant: HomeyGrant) {
  const homeys = await fetchHomeys(grant.accessToken)
  const data = encryptedGrant(grant)
  const saved = await withHomeyLock(userId, async (tx) => {
    await tx.homeyToken.upsert({
      where: { userId },
      create: { ...data, userId },
      update: data,
    })
    return reconcile(tx, userId, homeys, true)
  })
  return syncSessions(
    {
      userId,
      version: data.accessToken,
      accessToken: grant.accessToken,
      encryptionKey: data.encryptionKey,
      expires: grant.expires,
    },
    saved
  )
}

export async function refreshHomeys(userId: string, scheduledVersion?: string) {
  const { token, data } = await cloudRequest(
    await cloudToken(userId, scheduledVersion),
    fetchHomeys
  )
  const saved = await withHomeyLock(userId, async (tx) => {
    const current = await tx.homeyToken.findUnique({
      where: { userId },
      select: { accessToken: true },
    })
    if (current?.accessToken !== token.version) throw new ReconnectHomey()
    return reconcile(tx, userId, data, false)
  })
  return syncSessions(token, saved)
}

export async function disconnectHomeys(userId: string) {
  await withHomeyLock(userId, async (tx) => {
    await tx.homey.deleteMany({ where: { userId } })
    await tx.homeyAuthorization.deleteMany({ where: { userId } })
    await tx.homeyToken.deleteMany({ where: { userId } })
  })
}

const apps = z.record(
  z.string(),
  z.object({
    name: z.string(),
    version: z.string(),
    origin: z.string(),
    channel: z.string().nullish(),
    autoupdate: z.boolean().optional(),
  })
)

async function syncSessions(token: CloudToken, homeys: Homey[]) {
  const results = await Promise.allSettled(
    homeys.map(async (homey) => {
      if (!homey.remoteUrl) throw new Error("Remote access unavailable")
      const { sessionToken } = await renewSession(token, homey)
      const client = managerClient(homey.remoteUrl, homey.homeyId, sessionToken)
      const { data } = await client.get<unknown>("/apps/app")
      const installed = Object.entries(apps.parse(data)).map(([id, app]) => ({
        id,
        ...app,
      }))
      await storeApps(installed, homey.id)
      if (!homey.eventKey && process.env.EMITTER_KEYGEN) {
        const eventKey = await createEventKey(
          homey.homeyId,
          process.env.EMITTER_KEYGEN
        )
        await prisma.homey.updateMany({
          where: { id: homey.id, userId: token.userId, eventKey: null },
          data: { eventKey },
        })
      }
    })
  )
  return {
    total: homeys.length,
    failed: results.filter((result) => result.status === "rejected").length,
  }
}

function createEventKey(homeyId: string, key: string) {
  return new Promise<string>((resolve, reject) => {
    const emitter = connect({
      host: "wss://events.homeycommunity.space",
      port: 443,
      secure: true,
    })
    const timer = setTimeout(() => finish(), 5000)
    function finish(value?: string) {
      clearTimeout(timer)
      emitter.disconnect()
      if (value) resolve(value)
      else reject(new Error("Could not register Homey events"))
    }
    emitter
      .on("error", () => finish())
      .on("keygen", (data: unknown) => {
        finish(z.object({ key: z.string() }).safeParse(data).data?.key)
      })
      .keygen({ key, channel: "homey/" + homeyId + "/", type: "r", ttl: 0 })
  })
}
