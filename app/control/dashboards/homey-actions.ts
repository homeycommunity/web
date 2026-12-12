"use server"

import { auth } from "@/auth"
import { z } from "zod"

import { triggerFlow } from "@/lib/flows"
import { controlsFor } from "@/lib/homey-devices"
import { prisma } from "@/lib/prisma"
import { homeyClient } from "@/lib/session-token"

import { flowIdSchema, layoutSchema, type Control } from "./schema"

async function savedDashboard(id: string) {
  const userId = (await auth())?.user?.id
  if (!userId || typeof id !== "string" || !id)
    throw new Error("Sign in to use a dashboard")
  const board = await prisma.dashboard.findFirst({
    where: { id, userId },
    select: { homeyId: true, deviceIds: true, layout: true },
  })
  if (!board) throw new Error("Dashboard unavailable")
  return { ...board, userId }
}
async function deviceClient(boardId: string, deviceId: string) {
  const board = await savedDashboard(boardId)
  if (
    !z
      .string()
      .regex(/^[a-zA-Z0-9_-]{1,191}$/)
      .safeParse(deviceId).success ||
    !Array.isArray(board.deviceIds) ||
    !board.deviceIds.includes(deviceId)
  )
    throw new Error("Device not on dashboard")
  const client = await homeyClient(board.userId, { homeyId: board.homeyId })
  if (!client) throw new Error("Reconnect this Homey")
  return client
}
export async function getZones(homeyId: string) {
  const userId = (await auth())?.user?.id
  if (!userId || typeof homeyId !== "string") return null
  try {
    const client = await homeyClient(userId, { homeyId })
    if (!client) return null
    const { data } = await client.get<unknown>("/zones/zone")
    return Object.entries(
      z.record(z.string(), z.object({ name: z.string() })).parse(data)
    )
      .map(([id, zone]) => ({ id, name: zone.name }))
      .sort((left, right) => left.name.localeCompare(right.name))
  } catch {
    return null
  }
}
export async function setDevice(
  boardId: string,
  deviceId: string,
  key: Control["key"],
  value: number | boolean
) {
  try {
    const client = await deviceClient(boardId, deviceId)
    const path = "/devices/device/" + deviceId
    const current = await client.get<unknown>(path)
    const control = controlsFor(current.data).find((item) => item.key === key)
    if (!control) return "This control is no longer available."
    if (control.key === "onoff") {
      if (typeof value !== "boolean") return "Expected an on or off value."
    } else {
      if (
        typeof value !== "number" ||
        !Number.isFinite(value) ||
        value < control.min ||
        value > control.max
      )
        return "Value outside device limits."
      const steps = (value - control.min) / control.step
      if (Math.abs(steps - Math.round(steps)) > 0.000001)
        return "Choose a supported increment."
    }
    await client.put(path + "/capability/" + control.key, { value })
    return null
  } catch {
    return "Change not confirmed. Refresh before trying again."
  }
}
export async function runShortcut(boardId: string, flowId: string) {
  try {
    const board = await savedDashboard(boardId)
    if (
      !flowIdSchema.safeParse(flowId).success ||
      !layoutSchema.parse(board.layout).flowIds?.includes(flowId)
    )
      return "Shortcut not on this dashboard."
    const homey = await prisma.homey.findUnique({
      where: {
        homeyId_userId: { homeyId: board.homeyId, userId: board.userId },
      },
      select: { id: true },
    })
    if (!homey) return "Reconnect your Homey."
    await triggerFlow({ userId: board.userId, flowHomeyId: homey.id, flowId })
    return null
  } catch {
    return "Flow not confirmed. Check Homey before retrying."
  }
}

const logSchema = z.object({
  ownerUri: z.string(),
  type: z.string(),
  title: z.string(),
  units: z.string().nullish(),
})
const point = z.object({ t: z.string().or(z.number()), v: z.number().finite() })
export async function getHistory(
  boardId: string,
  deviceId: string,
  selected: string,
  range: "last24Hours" | "last7Days"
) {
  try {
    const client = await deviceClient(boardId, deviceId)
    const uri = "homey:device:" + deviceId
    const logs = await client.get<unknown>("/insights/log")
    const options = Object.entries(
      z.record(z.string(), z.unknown()).parse(logs.data)
    ).flatMap(([id, raw]) => {
      const log = logSchema.safeParse(raw)
      if (
        !log.success ||
        log.data.type !== "number" ||
        log.data.ownerUri !== uri ||
        !id.startsWith(uri + ":")
      )
        return []
      return [{ id, title: log.data.title, units: log.data.units ?? "" }]
    })
    const active =
      options.find((option) => option.id === selected) ?? options[0]
    if (!active) return { options, points: [], active: null }
    const entries = await client.get<unknown>(
      "/insights/log/" +
        encodeURIComponent(uri) +
        "/" +
        encodeURIComponent(active.id) +
        "/entry",
      {
        params: {
          resolution: z.enum(["last24Hours", "last7Days"]).parse(range),
        },
      }
    )
    const { values } = z
      .object({ values: z.array(z.unknown()) })
      .parse(entries.data)
    const points = values
      .flatMap((raw) => {
        const result = point.safeParse(raw)
        if (!result.success) return []
        const time = new Date(result.data.t).getTime()
        return Number.isFinite(time) ? [{ time, value: result.data.v }] : []
      })
      .sort((left, right) => left.time - right.time)
    return { options, active, points }
  } catch {
    return null
  }
}
