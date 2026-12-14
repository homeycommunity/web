"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@/auth"

import { listFlows } from "@/lib/flows"
import { deviceTiles, readDevices } from "@/lib/homey-devices"
import { prisma } from "@/lib/prisma"

import { dashboardSchema, layoutSchema, type Board, type Draft } from "./schema"

export async function saveDashboard(
  input: Draft
): Promise<{ board: Board } | { error: string }> {
  const userId = (await auth())?.user?.id
  if (!userId) return { error: "Sign in again to save." }
  const parsed = dashboardSchema.safeParse(input)
  if (!parsed.success)
    return {
      error: "Check the dashboard name, device selection and tile settings.",
    }
  const { id, layout, ...fields } = parsed.data
  const data = {
    ...fields,
    layout: layout && {
      ...layout,
      tiles: layout.tiles.filter((tile) =>
        fields.deviceIds.includes(tile.deviceId)
      ),
    },
  }
  const previous = id
    ? await prisma.dashboard.findFirst({
        where: { id, userId, homeyId: data.homeyId },
        select: { deviceIds: true, layout: true },
      })
    : null
  if (id && !previous) return { error: "Dashboard not found." }
  const savedFlows =
    layoutSchema.safeParse(previous?.layout).data?.flowIds ?? []
  const addedFlows = layout?.flowIds?.filter((id) => !savedFlows.includes(id))
  if (addedFlows?.length) {
    const homey = await prisma.homey.findUnique({
      where: { homeyId_userId: { userId, homeyId: data.homeyId } },
      select: { id: true },
    })
    const choices = homey
      ? await listFlows(userId, homey.id).catch(() => [])
      : []
    if (addedFlows.some((id) => !choices.some((flow) => flow.id === id)))
      return {
        error:
          "Check that each new shortcut is an enabled, manually triggerable Flow.",
      }
  }
  const retained = new Set(
    Array.isArray(previous?.deviceIds) ? previous.deviceIds : []
  )
  const added = data.deviceIds.filter((deviceId) => !retained.has(deviceId))
  if (added.length) {
    try {
      const devices = deviceTiles(await readDevices(userId, data.homeyId))
      const available = new Set(devices.map((device) => device.id))
      if (added.some((deviceId) => !available.has(deviceId)))
        return {
          error:
            "A selected device is no longer available. Refresh and try again.",
        }
    } catch {
      return {
        error:
          "Could not check these devices. Reconnect your Homey and try again.",
      }
    }
  }
  let boardId: string
  if (id) {
    boardId = id
    const result = await prisma.dashboard.updateMany({
      where: { id, userId, homeyId: data.homeyId },
      data,
    })
    if (!result.count) return { error: "Dashboard not found." }
  } else {
    boardId = (
      await prisma.dashboard.create({
        data: { ...data, userId },
        select: { id: true },
      })
    ).id
  }
  revalidatePath("/control/dashboards")
  return { board: { ...data, id: boardId } }
}
export async function deleteDashboard(id: string) {
  const userId = (await auth())?.user?.id
  if (!userId || typeof id !== "string" || !id) return false
  const result = await prisma.dashboard.deleteMany({ where: { id, userId } })
  revalidatePath("/control/dashboards")
  return result.count === 1
}
