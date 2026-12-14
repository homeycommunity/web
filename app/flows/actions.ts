"use server"

import { auth } from "@/auth"

import { homeyClient } from "@/lib/session-token"

import { publishFlow, readStudio } from "./homey"
import { draftSchema, type FlowDraft } from "./model"

async function connection(id: string) {
  const userId = (await auth())?.user?.id
  if (!userId || typeof id !== "string" || !id || id.length > 191) return null
  return homeyClient(userId, { id })
}

export async function getStudio(id: string) {
  try {
    const client = await connection(id)
    return client ? await readStudio(client) : null
  } catch {
    return null
  }
}

export async function createFlow(id: string, draft: FlowDraft) {
  const parsed = draftSchema.safeParse(draft)
  if (!parsed.success) return { error: "Check the Flow settings." } as const
  try {
    const client = await connection(id)
    if (client) return await publishFlow(client, parsed.data)
  } catch {
    return {
      error:
        "Could not check the current cards. Reconnect Homey and try again.",
    } as const
  }
  return { error: "Connect this Homey to your account first." } as const
}
