import type { Homey } from "@prisma/client"
import axios from "axios"

import {
  delegate,
  fetchHomeys,
  loginToHomey,
  ReconnectHomey,
} from "./homey-cloud"
import { cloudRequest, cloudToken, type CloudToken } from "./homey-tokens"
import { prisma } from "./prisma"
import { decryptToken, encryptToken } from "./token-encryption"

export async function renewSession(token: CloudToken, homey: Homey) {
  const { homeyId, remoteUrl } = homey
  if (!remoteUrl?.startsWith("https://"))
    throw new Error("Remote access unavailable")
  const delegated = await cloudRequest(token, (access) =>
    delegate(access, homeyId)
  )
  const session = await loginToHomey(delegated.data, homeyId, remoteUrl)
  const stored = await prisma.homey.updateMany({
    where: {
      id: homey.id,
      userId: token.userId,
      remoteUrl,
      User: { homeyToken: { accessToken: delegated.token.version } },
    },
    data: {
      sessionToken: encryptToken(session, delegated.token.encryptionKey),
    },
  })
  if (!stored.count) throw new ReconnectHomey()
  return { sessionToken: session, expires: delegated.token.expires }
}

type HomeyKey = { homeyId: string } | { id: string }

export async function getHomeySession(
  userId: string,
  key: HomeyKey,
  renew = false
) {
  const homey = await prisma.homey.findFirst({ where: { userId, ...key } })
  if (!homey?.remoteUrl?.startsWith("https://")) return null
  const token = await cloudToken(userId)
  const info = { homey, remoteUrl: homey.remoteUrl }
  if (!renew && homey.sessionToken) {
    try {
      return {
        ...info,
        sessionToken: decryptToken(homey.sessionToken, token.encryptionKey),
        expires: token.expires,
      }
    } catch {
      // Older manual syncs stored plaintext sessions. Replace them through delegation.
    }
  }
  const profile = await cloudRequest(token, fetchHomeys)
  const current = profile.data.find((item) => item.homeyId === homey.homeyId)
  if (!current?.remoteUrl || current.remoteUrl !== homey.remoteUrl)
    throw new ReconnectHomey()
  return { ...info, ...(await renewSession(profile.token, homey)) }
}

// Check the session before handing it to a direct installer that cannot retry a write.
export async function installSession(userId: string, key: HomeyKey) {
  const session = await getHomeySession(userId, key)
  if (!session) return null
  const client = managerClient(
    session.remoteUrl,
    session.homey.homeyId,
    session.sessionToken
  )
  try {
    await client.get("/sessions/session/me")
    return session
  } catch (error) {
    if (!axios.isAxiosError(error) || error.response?.status !== 401)
      throw error
    return getHomeySession(userId, { id: session.homey.id }, true)
  }
}

export function managerClient(
  remoteUrl: string,
  homeyId: string,
  sessionToken: string
) {
  return axios.create({
    baseURL: remoteUrl + "/api/manager",
    headers: {
      common: {
        Authorization: "Bearer " + sessionToken,
        "X-Homey-ID": homeyId,
      },
    },
    timeout: 10000,
    maxRedirects: 0,
  })
}

export async function homeyClient(userId: string, key: HomeyKey) {
  const session = await getHomeySession(userId, key)
  if (!session) return null
  const client = managerClient(
    session.remoteUrl,
    session.homey.homeyId,
    session.sessionToken
  )
  client.interceptors.response.use(undefined, async (error: unknown) => {
    if (
      !axios.isAxiosError(error) ||
      error.response?.status !== 401 ||
      !error.config
    )
      throw error
    const fresh = await getHomeySession(userId, { id: session.homey.id }, true)
    if (!fresh) throw new ReconnectHomey()
    const auth = "Bearer " + fresh.sessionToken
    client.defaults.headers.common.Authorization = auth
    // A write might already have run. Only retry reads, once.
    if (error.config.method !== "get") throw error
    error.config.headers.set("Authorization", auth)
    return axios.request({
      ...error.config,
      baseURL: fresh.remoteUrl + "/api/manager",
    })
  })
  return client
}
