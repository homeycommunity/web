import { createHash } from "node:crypto"

import { prisma } from "./prisma"
import {
  decryptToken,
  encryptToken,
  generateEncryptionKey,
} from "./token-encryption"

export const confirmationLifetime = 300

function browserHash(key: string) {
  return createHash("sha256").update(key).digest("hex")
}

export async function saveAuthorization(userId: string, providerCode: string) {
  const key = generateEncryptionKey()
  const data = {
    browserHash: browserHash(key),
    encryptedCode: encryptToken(providerCode, key),
    expires: new Date(Date.now() + confirmationLifetime * 1000),
  }
  await prisma.homeyAuthorization.deleteMany({
    where: { expires: { lte: new Date() } },
  })
  await prisma.homeyAuthorization.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  })
  return key
}

function pending(userId: string, key: string) {
  return { userId, browserHash: browserHash(key), expires: { gt: new Date() } }
}

function confirmation(hash: string) {
  return hash.slice(0, 12).toUpperCase()
}

export async function pendingConfirmation(userId: string, key: string) {
  const row = await prisma.homeyAuthorization.findUnique({
    where: pending(userId, key),
    select: { browserHash: true },
  })
  return row ? confirmation(row.browserHash) : null
}

export async function clearAuthorization(userId: string, key: string) {
  const { count } = await prisma.homeyAuthorization.deleteMany({
    where: pending(userId, key),
  })
  return count === 1
}

export async function takeAuthorization(
  userId: string,
  key: string,
  code: string
) {
  const row = await prisma.homeyAuthorization.findUnique({
    where: pending(userId, key),
  })
  if (!row || confirmation(row.browserHash) !== code.trim().toUpperCase())
    return null
  // On MySQL, Prisma delete() can return the same pre-delete row to both callers.
  return (await clearAuthorization(userId, key))
    ? decryptToken(row.encryptedCode, key)
    : null
}
