import { z } from "zod"

import { API_SCOPES } from "@/config/api-scopes"
import { generateApiKey, hashApiKey } from "@/lib/api-key"
import { flowBinding, listFlows } from "@/lib/flows"
import { prisma } from "@/lib/prisma"

import { requireAuth, type AuthenticatedRequest } from "../middleware"

export const dynamic = "force-dynamic"

// List API keys
export const GET = requireAuth(async (req: AuthenticatedRequest) => {
  const apiKeys = await prisma.apiKey.findMany({
    where: { userId: req.auth.user.id },
    select: {
      id: true,
      name: true,
      createdAt: true,
      lastUsedAt: true,
      flowId: true,
      flowHomeyId: true,
      expiresAt: true,
      scopes: true,
    },
    orderBy: { createdAt: "desc" },
  })

  const responseData = apiKeys.map((apiKey) => ({
    ...apiKey,
    scopes: apiKey.scopes ? apiKey.scopes.split(",") : [],
  }))

  return Response.json(responseData)
})

// Create new API key
export const POST = requireAuth(async (req: AuthenticatedRequest) => {
  const parsed = z
    .object({
      name: z.string().trim().min(1).max(191),
      scopes: z
        .array(
          z
            .string()
            .refine((value) =>
              API_SCOPES.some((scope) => scope.value === value)
            )
        )
        .min(1),
      noExpiry: z.boolean().optional(),
      expiresAt: z.string().datetime().nullable().optional(),
      flowHomeyId: z.string().optional(),
      flowId: z.string().optional(),
    })
    .safeParse(await req.json().catch(() => null))
  if (!parsed.success)
    return new Response("Check the key name, permissions and expiry.", {
      status: 400,
    })
  const { name, scopes, noExpiry, expiresAt } = parsed.data
  if (!noExpiry && (!expiresAt || Date.parse(expiresAt) <= Date.now()))
    return new Response(
      "Choose a future expiry or explicitly select no expiry.",
      { status: 400 }
    )
  let binding: z.infer<typeof flowBinding> | undefined
  if (scopes.includes("homey:flows")) {
    const selected = flowBinding.safeParse(parsed.data)
    if (!selected.success || scopes.length !== 1)
      return new Response("Choose one Flow and no other scopes.", {
        status: 400,
      })
    binding = selected.data
    const available = await listFlows(
      req.auth.user.id,
      binding.flowHomeyId
    ).catch(() => null)
    if (!available)
      return new Response("Could not verify access to this Homey.", {
        status: 502,
      })
    if (!available.some((flow) => flow.id === selected.data.flowId))
      return new Response("Select an enabled Flow.", { status: 400 })
  }

  const key = generateApiKey()
  const hashedKey = hashApiKey(key)

  // Store the hashed key
  const apiKey = await prisma.apiKey.create({
    data: {
      name,
      ...binding,
      key: hashedKey,
      userId: req.auth.user.id,
      scopes: scopes.join(","),
      expiresAt: noExpiry ? null : expiresAt,
    },
    select: {
      id: true,
      name: true,
      createdAt: true,
      lastUsedAt: true,
      expiresAt: true,
      flowId: true,
      flowHomeyId: true,
      scopes: true,
    },
  })

  // Parse scopes back to array for response
  const responseData = {
    ...apiKey,
    scopes: apiKey.scopes ? apiKey.scopes.split(",") : [],
    key,
  }

  // Return the API key - this is the only time the raw key will be shown
  return Response.json(responseData, {
    headers: { "Cache-Control": "no-store" },
  })
})

// Delete API key
export const DELETE = requireAuth(async (req: AuthenticatedRequest) => {
  const searchParams = new URL(req.url).searchParams
  const id = searchParams.get("id")

  if (!id) {
    return new Response("API key ID is required", { status: 400 })
  }

  // Verify ownership and delete
  const apiKey = await prisma.apiKey.findFirst({
    where: {
      id,
      userId: req.auth.user.id,
    },
  })

  if (!apiKey) {
    return new Response("API key not found", { status: 404 })
  }

  await prisma.apiKey.delete({
    where: { id },
  })

  return new Response(null, { status: 204 })
})
