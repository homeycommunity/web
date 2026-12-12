import type { HomeyToken, Prisma } from "@prisma/client"
import axios from "axios"

import { exchangeGrant, ReconnectHomey, type HomeyGrant } from "./homey-cloud"
import { prisma } from "./prisma"
import {
  decryptToken,
  encryptToken,
  generateEncryptionKey,
} from "./token-encryption"

// Serialize single-use refresh grants, new connections and disconnects across server instances.
export function withHomeyLock<T>(
  userId: string,
  operation: (tx: Prisma.TransactionClient) => Promise<T>
) {
  return prisma.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`
      return operation(tx)
    },
    { timeout: 20000 }
  )
}

export function encryptedGrant(
  grant: HomeyGrant,
  encryptionKey = generateEncryptionKey()
) {
  return {
    accessToken: encryptToken(grant.accessToken, encryptionKey),
    refreshToken: grant.refreshToken
      ? encryptToken(grant.refreshToken, encryptionKey)
      : null,
    expires: grant.expires,
    encryptionKey,
  }
}

function readToken(value: string, key: string) {
  try {
    return decryptToken(value, key)
  } catch {
    throw new ReconnectHomey()
  }
}

function openToken(row: HomeyToken) {
  if (!row.encryptionKey) throw new ReconnectHomey()
  return {
    userId: row.userId,
    version: row.accessToken,
    encryptionKey: row.encryptionKey,
    expires: row.expires,
    accessToken: readToken(row.accessToken, row.encryptionKey),
  }
}

export type CloudToken = ReturnType<typeof openToken>

async function rotate(
  userId: string,
  version: string,
  encryptionKey: string | null
) {
  return withHomeyLock(userId, async (tx) => {
    const row = await tx.homeyToken.findUnique({ where: { userId } })
    if (!row || row.encryptionKey !== encryptionKey) throw new ReconnectHomey()
    if (row.accessToken !== version) return openToken(row)
    if (!row.refreshToken || !row.encryptionKey) throw new ReconnectHomey()
    const grant = await exchangeGrant({
      grant_type: "refresh_token",
      refresh_token: readToken(row.refreshToken, row.encryptionKey),
    })
    // Persist the rotated grant before contacting any potentially offline Homey.
    const updated = await tx.homeyToken.update({
      where: { userId },
      data: encryptedGrant(grant, row.encryptionKey),
    })
    return openToken(updated)
  })
}

export async function cloudToken(userId: string, scheduledVersion?: string) {
  const row = await prisma.homeyToken.findUnique({ where: { userId } })
  if (!row) throw new ReconnectHomey()
  if (
    row.accessToken === scheduledVersion ||
    row.expires.getTime() <= Date.now() + 60000
  ) {
    if (row.refreshToken)
      return rotate(userId, row.accessToken, row.encryptionKey)
    if (row.expires.getTime() <= Date.now()) throw new ReconnectHomey()
  }
  return openToken(row)
}

export async function cloudRequest<T>(
  token: CloudToken,
  request: (accessToken: string) => Promise<T>
) {
  try {
    return { token, data: await request(token.accessToken) }
  } catch (error) {
    if (!axios.isAxiosError(error) || error.response?.status !== 401)
      throw error
    const next = await rotate(token.userId, token.version, token.encryptionKey)
    return { token: next, data: await request(next.accessToken) }
  }
}
