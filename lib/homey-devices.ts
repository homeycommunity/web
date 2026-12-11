import axios from "axios"
import { z } from "zod"

import type { Control } from "@/app/control/dashboards/schema"

import { prisma } from "./prisma"
import { decryptToken } from "./token-encryption"

export async function homeyClient(userId: string, homeyId: string) {
  const homey = await prisma.homey.findUnique({
    where: { homeyId_userId: { homeyId, userId } },
    select: {
      remoteUrl: true,
      sessionToken: true,
      User: { select: { homeyToken: { select: { encryptionKey: true } } } },
    },
  })
  const encryptionKey = homey?.User?.homeyToken?.encryptionKey
  if (
    !homey?.sessionToken ||
    !encryptionKey ||
    !homey.remoteUrl?.startsWith("https://")
  )
    return null
  const token = decryptToken(homey.sessionToken, encryptionKey)
  return axios.create({
    baseURL: homey.remoteUrl + "/api/manager",
    headers: { Authorization: "Bearer " + token },
    timeout: 10000,
    maxRedirects: 0,
  })
}
export async function readDevices(userId: string, homeyId: string) {
  const client = await homeyClient(userId, homeyId)
  if (!client) return null
  return (await client.get<unknown>("/devices/device")).data
}

const capability = z.object({
  title: z.string().optional().catch(undefined),
  units: z.string().optional().catch(undefined),
  value: z.union([z.number(), z.string(), z.boolean()]),
})
const writable = z.object({
  setable: z.literal(true),
  value: z.union([z.boolean(), z.number().finite()]),
  min: z.number().finite().nullish(),
  max: z.number().finite().nullish(),
  step: z.number().positive().finite().nullish(),
  units: z.string().nullish(),
})
export function controlsFor(raw: unknown): Control[] {
  const parsed = device.parse(raw)
  if (parsed.available !== true) return []
  return Object.entries(parsed.capabilitiesObj ?? {}).flatMap<Control>(
    ([key, raw]) => {
      const result = writable.safeParse(raw)
      if (!result.success) return []
      const { value, min, max, step, units } = result.data
      if (key === "onoff" && typeof value === "boolean") return [{ key, value }]
      if (typeof value !== "number") return []
      if (key === "dim")
        return [
          {
            key,
            value,
            min: Math.max(0, min ?? 0),
            max: Math.min(1, max ?? 1),
            step: step ?? 0.01,
          },
        ]
      if (
        key === "target_temperature" &&
        min != null &&
        max != null &&
        min < max &&
        step
      )
        return [{ key, value, min, max, step, units: units ?? undefined }]
      return []
    }
  )
}
const device = z.object({
  zone: z.string().nullish(),
  name: z.string(),
  available: z.boolean().optional(),
  capabilitiesObj: z.record(z.string(), z.unknown()).nullish(),
})
export function deviceTiles(data: unknown) {
  return Object.entries(z.record(z.string(), device).parse(data))
    .map(([id, item]) => ({
      id,
      name: item.name,
      zone: item.zone ?? undefined,
      controls: controlsFor(item),
      available: item.available,
      readings: Object.entries(item.capabilitiesObj ?? {}).flatMap(
        ([key, raw]) => {
          const parsed = capability.safeParse(raw)
          if (!parsed.success) return []
          const { title, value, units } = parsed.data
          return [
            {
              key,
              label: title || key.replaceAll("_", " "),
              value:
                typeof value === "boolean"
                  ? value
                    ? "Yes"
                    : "No"
                  : String(value) + (units ? " " + units : ""),
            },
          ]
        }
      ),
    }))
    .sort((left, right) => left.name.localeCompare(right.name))
}
